import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type {
  Album,
  Artist,
  Playlist,
  RepeatMode,
  SearchResults,
  SpotifyDevice,
  SpotifyUserProfile,
  Track,
} from '../types/music';
import {
  DEMO_ALBUMS,
  DEMO_ARTISTS,
  DEMO_DEVICES,
  DEMO_PLAYLISTS,
  DEMO_TRACKS,
} from '../data/demoLibrary';
import {
  clearSpotifySession,
  getStoredTokens,
  handleAuthCallback,
  sanitizeSpotifyClientId,
  startSpotifyLogin,
} from '../services/spotifyAuth';
import {
  fetchAlbumById,
  fetchArtistById,
  fetchDevices,
  fetchPlaybackState,
  fetchPlaylistById,
  fetchQueue,
  fetchUserLibrary,
  fetchUserProfile,
  pausePlayback,
  playUriOrContext,
  resumePlayback,
  searchSpotify,
  seekPlayback,
  setPlaybackRepeat,
  setPlaybackShuffle,
  setPlaybackVolume,
  skipNext,
  skipPrevious,
  SpotifyApiError,
  toggleSavedTrackApi,
  transferPlayback,
} from '../services/spotifyApi';
import { getStorageItem, getSyncItem, setStorageItem, setSyncItem, STORAGE_KEYS } from '../services/storage';
import { extractPaletteFromImage } from '../utils/artworkGen';

interface MusicContextValue {
  mode: 'demo' | 'spotify';
  clientId: string;
  setClientId: (id: string) => void;
  user: SpotifyUserProfile | null;
  isConnecting: boolean;
  authError: string | null;
  clearAuthError: () => void;
  connectSpotify: (clientId: string) => Promise<void>;
  disconnectSpotify: () => Promise<void>;
  refreshLibrary: () => Promise<void>;

  playlists: Playlist[];
  albums: Album[];
  artists: Artist[];
  savedTracks: Track[];
  recentlyPlayed: Track[];
  topPicks: Playlist[];
  loadingLibrary: boolean;
  loadAlbumDetail: (id: string) => Promise<Album | undefined>;
  loadPlaylistDetail: (id: string) => Promise<Playlist | undefined>;
  loadArtistDetail: (id: string) => Promise<Artist | undefined>;
  performSearch: (query: string) => Promise<SearchResults>;
  recentSearches: string[];
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;

  // Playback
  currentTrack: Track | null;
  isPlaying: boolean;
  progressMs: number;
  durationMs: number;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  autoplay: boolean;
  queue: Track[];
  devices: SpotifyDevice[];
  activeDevice: SpotifyDevice | null;
  currentPalette: [string, string, string];

  playTrack: (track: Track, contextTracks?: Track[], contextUri?: string) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  nextTrack: () => Promise<void>;
  prevTrack: () => Promise<void>;
  seekTo: (ms: number) => Promise<void>;
  changeVolume: (percent: number) => Promise<void>;
  toggleShuffle: () => Promise<void>;
  cycleRepeat: () => Promise<void>;
  toggleAutoplay: () => void;
  toggleFavorite: (track: Track) => Promise<void>;
  selectDevice: (deviceId: string) => Promise<void>;
  refreshDevices: () => Promise<void>;

  // UI Overlays & Prefs
  isNowPlayingOpen: boolean;
  setIsNowPlayingOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isDevicePickerOpen: boolean;
  setIsDevicePickerOpen: (open: boolean) => void;
  scrollMinimized: boolean;
  setScrollMinimized: (min: boolean) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (v: boolean) => void;
  minimizeTabBarEnabled: boolean;
  setMinimizeTabBarEnabled: (v: boolean) => void;
  triggerHaptic: (strength?: 'light' | 'medium') => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'demo' | 'spotify'>('demo');
  const [clientId, setClientIdState] = useState<string>('');
  const [user, setUser] = useState<SpotifyUserProfile | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [playlists, setPlaylists] = useState<Playlist[]>(DEMO_PLAYLISTS);
  const [albums, setAlbums] = useState<Album[]>(DEMO_ALBUMS);
  const [artists, setArtists] = useState<Artist[]>(DEMO_ARTISTS);
  const [savedTracks, setSavedTracks] = useState<Track[]>(DEMO_TRACKS.filter((t) => t.isSaved));
  const [recentlyPlayed, setRecentlyPlayed] = useState<Track[]>(DEMO_TRACKS.slice(0, 10));
  const [loadingLibrary, setLoadingLibrary] = useState(false);

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = getSyncItem(STORAGE_KEYS.RECENT_SEARCHES);
      return raw ? (JSON.parse(raw) as string[]) : ['Midnight Glass', 'Sora Kato', 'Chill Mix'];
    } catch {
      return [];
    }
  });

  // Playback state
  const [currentTrack, setCurrentTrack] = useState<Track | null>(DEMO_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressMs, setProgressMs] = useState(42000);
  const [volume, setVolume] = useState(72);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [autoplay, setAutoplay] = useState(true);
  const [queue, setQueue] = useState<Track[]>(DEMO_TRACKS.slice(1, 10));
  const [devices, setDevices] = useState<SpotifyDevice[]>(DEMO_DEVICES);
  const [currentPalette, setCurrentPalette] = useState<[string, string, string]>(
    DEMO_TRACKS[0].palette
  );

  // Overlays & settings
  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDevicePickerOpen, setIsDevicePickerOpen] = useState(false);
  const [scrollMinimized, setScrollMinimized] = useState(false);
  const [hapticsEnabled, setHapticsEnabledState] = useState<boolean>(
    () => getSyncItem(STORAGE_KEYS.HAPTICS) !== 'false'
  );
  const [minimizeTabBarEnabled, setMinimizeTabBarEnabledState] = useState<boolean>(
    () => getSyncItem(STORAGE_KEYS.MINIMIZE_TABBAR) !== 'false'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const detailCacheRef = useRef<Map<string, Album | Playlist | Artist>>(new Map());
  const volumeTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  const triggerHaptic = useCallback(
    (strength: 'light' | 'medium' = 'light') => {
      if (!hapticsEnabled || !Capacitor.isNativePlatform()) return;
      Haptics.impact({
        style: strength === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light,
      }).catch(() => {});
    },
    [hapticsEnabled]
  );

  const setClientId = useCallback((id: string) => {
    const cleaned = sanitizeSpotifyClientId(id);
    setClientIdState(cleaned);
    setStorageItem(STORAGE_KEYS.CLIENT_ID, cleaned).catch(() => {});
  }, []);

  const setHapticsEnabled = useCallback((v: boolean) => {
    setHapticsEnabledState(v);
    setSyncItem(STORAGE_KEYS.HAPTICS, String(v));
  }, []);

  const setMinimizeTabBarEnabled = useCallback((v: boolean) => {
    setMinimizeTabBarEnabledState(v);
    setSyncItem(STORAGE_KEYS.MINIMIZE_TABBAR, String(v));
    if (!v) setScrollMinimized(false);
  }, []);

  const handleSpotifyError = useCallback(
    (err: unknown) => {
      if (err instanceof SpotifyApiError) {
        if (err.reason === 'NO_ACTIVE_DEVICE' || err.status === 404) {
          showToast('Open Spotify on your phone to wake playback, then try again.');
          setIsDevicePickerOpen(true);
          return;
        }
        if (err.reason === 'PREMIUM_REQUIRED' || err.status === 403) {
          showToast('Spotify Premium is required for remote playback control.');
          return;
        }
        showToast(err.message);
        return;
      }
      if (err instanceof Error) showToast(err.message);
    },
    [showToast]
  );

  const loadSpotifySession = useCallback(
    async (activeClientId: string) => {
      setLoadingLibrary(true);
      try {
        const profile = await fetchUserProfile(activeClientId);
        const lib = await fetchUserLibrary(activeClientId);
        detailCacheRef.current.clear();
        setUser(profile);
        setMode('spotify');
        setPlaylists(lib.playlists);
        setAlbums(lib.albums);
        setArtists(lib.artists);
        setSavedTracks(lib.savedTracks);
        setRecentlyPlayed(lib.recentlyPlayed);

        const [pb, devs, q] = await Promise.allSettled([
          fetchPlaybackState(activeClientId),
          fetchDevices(activeClientId),
          fetchQueue(activeClientId),
        ]);

        if (pb.status === 'fulfilled' && pb.value) {
          if (pb.value.track) setCurrentTrack(pb.value.track);
          setIsPlaying(pb.value.isPlaying);
          setProgressMs(pb.value.progressMs);
          setShuffle(pb.value.shuffle);
          setRepeat(pb.value.repeat);
          if (pb.value.device) {
            setVolume(pb.value.device.volumePercent);
          }
        } else if (lib.recentlyPlayed.length) {
          setCurrentTrack(lib.recentlyPlayed[0]);
          setIsPlaying(false);
          setProgressMs(0);
        }

        if (devs.status === 'fulfilled') setDevices(devs.value);
        if (q.status === 'fulfilled' && q.value.length) setQueue(q.value);

        showToast(`Connected as ${profile.displayName}`);
      } catch (err) {
        handleSpotifyError(err);
      } finally {
        setLoadingLibrary(false);
      }
    },
    [handleSpotifyError, showToast]
  );

  // Restore saved client ID, session, and handle OAuth callback
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      const savedId = (await getStorageItem(STORAGE_KEYS.CLIENT_ID)) || '';
      if (mounted && savedId) setClientIdState(savedId);

      // Web OAuth callback check
      if (!Capacitor.isNativePlatform() && window.location.search.includes('error=')) {
        const params = new URLSearchParams(window.location.search);
        const errParam = params.get('error') || 'Spotify authorization denied';
        window.history.replaceState({}, document.title, '/');
        if (mounted) {
          setAuthError(`Spotify authorization failed: ${errParam}`);
          setIsSettingsOpen(true);
        }
        return;
      }

      if (!Capacitor.isNativePlatform() && window.location.search.includes('code=')) {
        setIsConnecting(true);
        try {
          const tokens = await handleAuthCallback(window.location.href);
          window.history.replaceState({}, document.title, '/');
          if (tokens && savedId && mounted) {
            await loadSpotifySession(savedId);
          }
        } catch (err) {
          if (mounted) setAuthError(err instanceof Error ? err.message : 'Spotify login failed');
        } finally {
          if (mounted) setIsConnecting(false);
        }
        return;
      }

      const tokens = await getStoredTokens();
      if (tokens && savedId && mounted) {
        await loadSpotifySession(savedId);
      }
    };

    init();

    // Native Android deep-link & browser-close listeners for amspotify://callback
    let removeListener: (() => void) | undefined;
    let removeBrowserListener: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      Browser.addListener('browserFinished', () => {
        if (mounted) setIsConnecting(false);
      }).then((handle) => {
        removeBrowserListener = () => handle.remove();
      });

      CapApp.addListener('appUrlOpen', async ({ url }) => {
        if (!url.startsWith('amspotify://callback')) return;
        setIsConnecting(true);
        setAuthError(null);
        try {
          const tokens = await handleAuthCallback(url);
          const id = (await getStorageItem(STORAGE_KEYS.CLIENT_ID)) || '';
          if (tokens && id) {
            setClientIdState(id);
            await loadSpotifySession(id);
          }
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Spotify login failed');
        } finally {
          setIsConnecting(false);
        }
      }).then((handle) => {
        removeListener = () => handle.remove();
      });
    }

    return () => {
      mounted = false;
      removeListener?.();
      removeBrowserListener?.();
    };
  }, [loadSpotifySession]);

  // Extract dynamic Now Playing color palette whenever currentTrack changes
  useEffect(() => {
    if (!currentTrack) return;
    let cancelled = false;
    extractPaletteFromImage(currentTrack.artworkUrl, currentTrack.palette).then((palette) => {
      if (!cancelled) setCurrentPalette(palette);
    });
    return () => {
      cancelled = true;
    };
  }, [currentTrack]);

  // Smooth local progress ticker (200ms) for scrubber + synced lyrics
  useEffect(() => {
    if (!isPlaying || !currentTrack) return;
    const interval = window.setInterval(() => {
      setProgressMs((prev) => {
        const next = prev + 200;
        if (currentTrack.durationMs > 0 && next >= currentTrack.durationMs) {
          if (mode === 'demo') {
            if (repeat === 'track') return 0;
            // Advance track on next microtask
            queueMicrotask(() => {
              setQueue((q) => {
                if (q.length > 0) {
                  const [nextItem, ...rest] = q;
                  setCurrentTrack(nextItem);
                  setProgressMs(0);
                  return repeat === 'context' ? [...rest, currentTrack] : rest;
                }
                if (repeat === 'context' && DEMO_TRACKS.length > 0) {
                  setCurrentTrack(DEMO_TRACKS[0]);
                  setProgressMs(0);
                  return DEMO_TRACKS.slice(1);
                }
                setIsPlaying(false);
                return q;
              });
            });
            return 0;
          }
          return currentTrack.durationMs;
        }
        return next;
      });
    }, 200);
    return () => window.clearInterval(interval);
  }, [isPlaying, currentTrack, mode, repeat]);

  // Sync Spotify Connect playback every 3s when connected
  useEffect(() => {
    if (mode !== 'spotify' || !clientId) return;
    const poll = window.setInterval(async () => {
      try {
        const pb = await fetchPlaybackState(clientId);
        if (!pb) return;
        if (pb.track) setCurrentTrack(pb.track);
        setIsPlaying(pb.isPlaying);
        setProgressMs(pb.progressMs);
        setShuffle(pb.shuffle);
        setRepeat(pb.repeat);
        if (pb.device) setVolume(pb.device.volumePercent);
      } catch {
        // silent background poll
      }
    }, 3000);
    return () => window.clearInterval(poll);
  }, [mode, clientId]);

  const syncAfterCommand = useCallback(() => {
    if (mode !== 'spotify' || !clientId) return;
    window.setTimeout(async () => {
      try {
        const pb = await fetchPlaybackState(clientId);
        if (pb) {
          if (pb.track) setCurrentTrack(pb.track);
          setIsPlaying(pb.isPlaying);
          setProgressMs(pb.progressMs);
        }
      } catch {
        // ignore
      }
    }, 450);
  }, [mode, clientId]);

  const connectSpotify = useCallback(async (id: string) => {
    setAuthError(null);
    setIsConnecting(true);
    try {
      setClientIdState(id.trim());
      await startSpotifyLogin(id.trim());
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to start Spotify login');
      setIsConnecting(false);
    }
  }, []);

  const disconnectSpotify = useCallback(async () => {
    await clearSpotifySession();
    detailCacheRef.current.clear();
    setUser(null);
    setMode('demo');
    setPlaylists(DEMO_PLAYLISTS);
    setAlbums(DEMO_ALBUMS);
    setArtists(DEMO_ARTISTS);
    setSavedTracks(DEMO_TRACKS.filter((t) => t.isSaved));
    setRecentlyPlayed(DEMO_TRACKS.slice(0, 10));
    setCurrentTrack(DEMO_TRACKS[0]);
    setQueue(DEMO_TRACKS.slice(1, 10));
    setDevices(DEMO_DEVICES);
    setIsPlaying(false);
    setProgressMs(42000);
    showToast('Switched back to Demo Mode');
  }, [showToast]);

  const refreshLibrary = useCallback(async () => {
    if (mode === 'spotify' && clientId) {
      await loadSpotifySession(clientId);
    }
  }, [mode, clientId, loadSpotifySession]);

  const loadAlbumDetail = useCallback(
    async (id: string): Promise<Album | undefined> => {
      const local = albums.find((a) => a.id === id);
      if (mode === 'demo') return local;
      const cacheKey = `album:${id}`;
      const cached = detailCacheRef.current.get(cacheKey) as Album | undefined;
      if (cached) return cached;
      if (local && local.tracks.length > 0) return local;
      try {
        const fetched = await fetchAlbumById(clientId, id);
        detailCacheRef.current.set(cacheKey, fetched);
        return fetched;
      } catch (err) {
        handleSpotifyError(err);
        return local;
      }
    },
    [albums, mode, clientId, handleSpotifyError]
  );

  const loadPlaylistDetail = useCallback(
    async (id: string): Promise<Playlist | undefined> => {
      const local = playlists.find((p) => p.id === id);
      if (mode === 'demo') return local;
      const cacheKey = `playlist:${id}`;
      const cached = detailCacheRef.current.get(cacheKey) as Playlist | undefined;
      if (cached) return cached;
      try {
        const fetched = await fetchPlaylistById(clientId, id);
        detailCacheRef.current.set(cacheKey, fetched);
        return fetched;
      } catch (err) {
        handleSpotifyError(err);
        return local;
      }
    },
    [playlists, mode, clientId, handleSpotifyError]
  );

  const loadArtistDetail = useCallback(
    async (id: string): Promise<Artist | undefined> => {
      const local = artists.find((a) => a.id === id);
      if (mode === 'demo') return local;
      const cacheKey = `artist:${id}`;
      const cached = detailCacheRef.current.get(cacheKey) as Artist | undefined;
      if (cached) return cached;
      try {
        const fetched = await fetchArtistById(clientId, id);
        detailCacheRef.current.set(cacheKey, fetched);
        return fetched;
      } catch (err) {
        handleSpotifyError(err);
        return local;
      }
    },
    [artists, mode, clientId, handleSpotifyError]
  );

  const performSearch = useCallback(
    async (query: string): Promise<SearchResults> => {
      const q = query.trim().toLowerCase();
      if (!q) return { tracks: [], albums: [], artists: [], playlists: [] };

      if (mode === 'spotify' && clientId) {
        try {
          return await searchSpotify(clientId, query);
        } catch (err) {
          handleSpotifyError(err);
          return { tracks: [], albums: [], artists: [], playlists: [] };
        }
      }

      return {
        tracks: DEMO_TRACKS.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.artist.toLowerCase().includes(q) ||
            t.album.toLowerCase().includes(q)
        ),
        albums: DEMO_ALBUMS.filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.artist.toLowerCase().includes(q) ||
            a.genre.toLowerCase().includes(q)
        ),
        artists: DEMO_ARTISTS.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            (a.genres || []).some((g) => g.toLowerCase().includes(q))
        ),
        playlists: DEMO_PLAYLISTS.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.subtitle.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
        ),
      };
    },
    [mode, clientId, handleSpotifyError]
  );

  const addRecentSearch = useCallback((q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const next = [trimmed, ...prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6);
      setSyncItem(STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    setSyncItem(STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify([]));
  }, []);

  const playTrack = useCallback(
    async (track: Track, contextTracks?: Track[], contextUri?: string) => {
      triggerHaptic('light');
      setCurrentTrack(track);
      setProgressMs(0);
      setIsPlaying(true);

      if (contextTracks?.length) {
        const idx = contextTracks.findIndex((t) => t.id === track.id);
        const upcoming = idx >= 0 ? contextTracks.slice(idx + 1) : contextTracks.filter((t) => t.id !== track.id);
        setQueue(upcoming);
      }

      if (mode === 'spotify' && clientId) {
        try {
          if (contextUri) {
            await playUriOrContext(clientId, { contextUri, offsetUri: track.uri });
          } else {
            const uris = contextTracks?.length
              ? contextTracks.slice(Math.max(0, contextTracks.findIndex((t) => t.id === track.id)), 25).map((t) => t.uri)
              : [track.uri];
            await playUriOrContext(clientId, { uris });
          }
          syncAfterCommand();
        } catch (err) {
          setIsPlaying(false);
          handleSpotifyError(err);
        }
      }
    },
    [mode, clientId, triggerHaptic, syncAfterCommand, handleSpotifyError]
  );

  const togglePlayPause = useCallback(async () => {
    triggerHaptic('light');
    const next = !isPlaying;
    setIsPlaying(next);
    if (mode === 'spotify' && clientId) {
      try {
        if (next) await resumePlayback(clientId);
        else await pausePlayback(clientId);
        syncAfterCommand();
      } catch (err) {
        setIsPlaying(!next);
        handleSpotifyError(err);
      }
    }
  }, [isPlaying, mode, clientId, triggerHaptic, syncAfterCommand, handleSpotifyError]);

  const nextTrack = useCallback(async () => {
    triggerHaptic('light');
    if (mode === 'spotify' && clientId) {
      try {
        await skipNext(clientId);
        syncAfterCommand();
      } catch (err) {
        handleSpotifyError(err);
      }
      return;
    }

    if (queue.length > 0) {
      const [first, ...rest] = queue;
      setCurrentTrack(first);
      setQueue(currentTrack ? [...rest, currentTrack] : rest);
      setProgressMs(0);
      setIsPlaying(true);
    } else if (DEMO_TRACKS.length) {
      const idx = currentTrack ? DEMO_TRACKS.findIndex((t) => t.id === currentTrack.id) : -1;
      const next = DEMO_TRACKS[(idx + 1) % DEMO_TRACKS.length];
      setCurrentTrack(next);
      setProgressMs(0);
      setIsPlaying(true);
    }
  }, [mode, clientId, queue, currentTrack, triggerHaptic, syncAfterCommand, handleSpotifyError]);

  const prevTrack = useCallback(async () => {
    triggerHaptic('light');
    if (progressMs > 3000) {
      setProgressMs(0);
      if (mode === 'spotify' && clientId) {
        try {
          await seekPlayback(clientId, 0);
        } catch (err) {
          handleSpotifyError(err);
        }
      }
      return;
    }

    if (mode === 'spotify' && clientId) {
      try {
        await skipPrevious(clientId);
        syncAfterCommand();
      } catch (err) {
        handleSpotifyError(err);
      }
      return;
    }

    const idx = currentTrack ? DEMO_TRACKS.findIndex((t) => t.id === currentTrack.id) : 0;
    const prev = DEMO_TRACKS[(idx - 1 + DEMO_TRACKS.length) % DEMO_TRACKS.length];
    if (currentTrack) setQueue((q) => [currentTrack, ...q.slice(0, 12)]);
    setCurrentTrack(prev);
    setProgressMs(0);
    setIsPlaying(true);
  }, [progressMs, mode, clientId, currentTrack, triggerHaptic, syncAfterCommand, handleSpotifyError]);

  const seekTo = useCallback(
    async (ms: number) => {
      const clamped = Math.max(0, Math.min(currentTrack?.durationMs || ms, ms));
      setProgressMs(clamped);
      if (mode === 'spotify' && clientId) {
        try {
          await seekPlayback(clientId, clamped);
        } catch (err) {
          handleSpotifyError(err);
        }
      }
    },
    [currentTrack, mode, clientId, handleSpotifyError]
  );

  const changeVolume = useCallback(
    async (percent: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(percent)));
      setVolume(clamped);
      if (mode === 'spotify' && clientId) {
        if (volumeTimerRef.current) window.clearTimeout(volumeTimerRef.current);
        volumeTimerRef.current = window.setTimeout(async () => {
          try {
            await setPlaybackVolume(clientId, clamped);
          } catch {
            // some devices disallow software volume control
          }
        }, 120);
      }
    },
    [mode, clientId]
  );

  const toggleShuffle = useCallback(async () => {
    triggerHaptic('light');
    const next = !shuffle;
    setShuffle(next);
    if (mode === 'spotify' && clientId) {
      try {
        await setPlaybackShuffle(clientId, next);
      } catch (err) {
        setShuffle(!next);
        handleSpotifyError(err);
      }
    }
  }, [shuffle, mode, clientId, triggerHaptic, handleSpotifyError]);

  const cycleRepeat = useCallback(async () => {
    triggerHaptic('light');
    const order: RepeatMode[] = ['off', 'context', 'track'];
    const next = order[(order.indexOf(repeat) + 1) % order.length];
    setRepeat(next);
    if (mode === 'spotify' && clientId) {
      try {
        await setPlaybackRepeat(clientId, next);
      } catch (err) {
        setRepeat(repeat);
        handleSpotifyError(err);
      }
    }
  }, [repeat, mode, clientId, triggerHaptic, handleSpotifyError]);

  const toggleAutoplay = useCallback(() => {
    triggerHaptic('light');
    setAutoplay((v) => !v);
  }, [triggerHaptic]);

  const toggleFavorite = useCallback(
    async (track: Track) => {
      triggerHaptic('medium');
      const currentlySaved = savedTracks.some((t) => t.id === track.id) || Boolean(track.isSaved);
      const nextSaved = !currentlySaved;

      setSavedTracks((prev) =>
        nextSaved ? [{ ...track, isSaved: true }, ...prev.filter((t) => t.id !== track.id)] : prev.filter((t) => t.id !== track.id)
      );
      if (currentTrack?.id === track.id) {
        setCurrentTrack((prev) => (prev ? { ...prev, isSaved: nextSaved } : prev));
      }

      if (mode === 'spotify' && clientId) {
        try {
          await toggleSavedTrackApi(clientId, track.id, nextSaved);
        } catch (err) {
          handleSpotifyError(err);
        }
      } else {
        showToast(nextSaved ? 'Added to Favorites' : 'Removed from Favorites');
      }
    },
    [savedTracks, currentTrack, mode, clientId, triggerHaptic, handleSpotifyError, showToast]
  );

  const refreshDevices = useCallback(async () => {
    if (mode !== 'spotify' || !clientId) return;
    try {
      const devs = await fetchDevices(clientId);
      setDevices(devs);
    } catch (err) {
      handleSpotifyError(err);
    }
  }, [mode, clientId, handleSpotifyError]);

  const selectDevice = useCallback(
    async (deviceId: string) => {
      triggerHaptic('medium');
      setDevices((prev) => prev.map((d) => ({ ...d, isActive: d.id === deviceId })));
      if (mode === 'spotify' && clientId) {
        try {
          await transferPlayback(clientId, deviceId, isPlaying);
          showToast('Playback transferred');
          syncAfterCommand();
        } catch (err) {
          handleSpotifyError(err);
        }
      } else {
        const picked = devices.find((d) => d.id === deviceId);
        if (picked) showToast(`Playing on ${picked.name}`);
      }
      setIsDevicePickerOpen(false);
    },
    [mode, clientId, isPlaying, devices, triggerHaptic, showToast, syncAfterCommand, handleSpotifyError]
  );

  const activeDevice = devices.find((d) => d.isActive) || devices[0] || null;
  const topPicks = playlists.filter((p) => p.featured).slice(0, 5);
  const resolvedTopPicks = topPicks.length ? topPicks : playlists.slice(0, 5);

  return (
    <MusicContext.Provider
      value={{
        mode,
        clientId,
        setClientId,
        user,
        isConnecting,
        authError,
        clearAuthError: () => setAuthError(null),
        connectSpotify,
        disconnectSpotify,
        refreshLibrary,
        playlists,
        albums,
        artists,
        savedTracks,
        recentlyPlayed,
        topPicks: resolvedTopPicks,
        loadingLibrary,
        loadAlbumDetail,
        loadPlaylistDetail,
        loadArtistDetail,
        performSearch,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
        currentTrack,
        isPlaying,
        progressMs,
        durationMs: currentTrack?.durationMs || 0,
        volume,
        shuffle,
        repeat,
        autoplay,
        queue,
        devices,
        activeDevice,
        currentPalette,
        playTrack,
        togglePlayPause,
        nextTrack,
        prevTrack,
        seekTo,
        changeVolume,
        toggleShuffle,
        cycleRepeat,
        toggleAutoplay,
        toggleFavorite,
        selectDevice,
        refreshDevices,
        isNowPlayingOpen,
        setIsNowPlayingOpen,
        isSettingsOpen,
        setIsSettingsOpen,
        isDevicePickerOpen,
        setIsDevicePickerOpen,
        scrollMinimized,
        setScrollMinimized,
        hapticsEnabled,
        setHapticsEnabled,
        minimizeTabBarEnabled,
        setMinimizeTabBarEnabled,
        triggerHaptic,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </MusicContext.Provider>
  );
}

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error('useMusic must be used within MusicProvider');
  return ctx;
}
