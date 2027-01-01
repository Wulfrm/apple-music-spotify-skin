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
import { getValidAccessToken } from './spotifyAuth';
import { createAlbumArtSvg } from '../utils/artworkGen';

const API_BASE = 'https://api.spotify.com/v1';

const DEFAULT_PALETTE: [string, string, string] = ['#1E293B', '#3B82F6', '#9333EA'];

const FALLBACK_ART = createAlbumArtSvg({
  id: 'sp-fallback',
  title: 'Music',
  palette: DEFAULT_PALETTE,
  style: 'orbs',
});

export class SpotifyApiError extends Error {
  status: number;
  reason?: string;

  constructor(message: string, status: number, reason?: string) {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}

async function spotifyFetch<T>(
  clientId: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getValidAccessToken(clientId);
  if (!token) {
    throw new SpotifyApiError('Not connected to Spotify.', 401);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (res.status === 204 || res.status === 202) {
    return undefined as T;
  }

  if (!res.ok) {
    let message = `Spotify error (${res.status})`;
    let reason: string | undefined;
    try {
      const json = await res.json();
      message = json?.error?.message || message;
      reason = json?.error?.reason;
    } catch {
      // ignore parse failure
    }
    throw new SpotifyApiError(message, res.status, reason);
  }

  const text = await res.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

function pickImage(images?: Array<{ url: string }>): string {
  return images?.[0]?.url || images?.[1]?.url || FALLBACK_ART;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapTrack(raw: any, fallbackAlbum?: { id: string; name: string; artworkUrl: string }): Track {
  const albumId = raw.album?.id ?? fallbackAlbum?.id ?? '';
  const albumName = raw.album?.name ?? fallbackAlbum?.name ?? 'Single';
  const artworkUrl = raw.album?.images?.length
    ? pickImage(raw.album.images)
    : fallbackAlbum?.artworkUrl ?? FALLBACK_ART;
  const primaryArtist = raw.artists?.[0];
  return {
    id: raw.id || raw.uri,
    uri: raw.uri,
    title: raw.name || 'Untitled',
    artist: raw.artists?.map((a: { name: string }) => a.name).join(', ') || 'Unknown Artist',
    artistId: primaryArtist?.id || '',
    album: albumName,
    albumId,
    artworkUrl,
    durationMs: raw.duration_ms || 0,
    explicit: Boolean(raw.explicit),
    palette: DEFAULT_PALETTE,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapAlbum(raw: any): Album {
  const artworkUrl = pickImage(raw.images);
  const tracks: Track[] = (raw.tracks?.items || []).map((t: unknown) =>
    mapTrack(t, { id: raw.id, name: raw.name, artworkUrl })
  );
  return {
    id: raw.id,
    uri: raw.uri,
    title: raw.name || 'Untitled Album',
    artist: raw.artists?.map((a: { name: string }) => a.name).join(', ') || 'Unknown Artist',
    artistId: raw.artists?.[0]?.id || '',
    artworkUrl,
    year: (raw.release_date || '').slice(0, 4) || '2026',
    genre: raw.genres?.[0] || raw.album_type?.toUpperCase() || 'ALBUM',
    tracks,
    palette: DEFAULT_PALETTE,
    qualityTag: 'Spotify Connect',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPlaylist(raw: any, index = 0): Playlist {
  const artworkUrl = pickImage(raw.images);
  return {
    id: raw.id,
    uri: raw.uri,
    title: raw.name || 'Playlist',
    subtitle: raw.description?.replace(/<[^>]+>/g, '') || `${raw.tracks?.total ?? 0} songs`,
    eyebrow: index < 3 ? 'YOUR ROTATION' : 'PLAYLIST',
    curator: raw.owner?.display_name || 'Spotify',
    description: raw.description?.replace(/<[^>]+>/g, '') || '',
    artworkUrl,
    tracks: [],
    palette: DEFAULT_PALETTE,
    featured: index < 5,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapArtist(raw: any): Artist {
  return {
    id: raw.id,
    uri: raw.uri,
    name: raw.name || 'Artist',
    artworkUrl: pickImage(raw.images),
    followers: raw.followers?.total,
    genres: raw.genres || [],
    topTracks: [],
    albums: [],
    palette: DEFAULT_PALETTE,
  };
}

export async function fetchUserProfile(clientId: string): Promise<SpotifyUserProfile> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const me = await spotifyFetch<any>(clientId, '/me');
  return {
    id: me.id,
    displayName: me.display_name || me.id,
    email: me.email,
    avatarUrl: me.images?.[0]?.url,
    product: me.product,
  };
}

export async function fetchUserLibrary(clientId: string): Promise<{
  playlists: Playlist[];
  albums: Album[];
  artists: Artist[];
  savedTracks: Track[];
  recentlyPlayed: Track[];
}> {
  const [plRes, albRes, trRes, arRes, recRes] = await Promise.allSettled([
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    spotifyFetch<any>(clientId, '/me/playlists?limit=24'),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    spotifyFetch<any>(clientId, '/me/albums?limit=24'),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    spotifyFetch<any>(clientId, '/me/tracks?limit=50'),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    spotifyFetch<any>(clientId, '/me/following?type=artist&limit=20'),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    spotifyFetch<any>(clientId, '/me/player/recently-played?limit=20'),
  ]);

  const playlists: Playlist[] =
    plRes.status === 'fulfilled' && plRes.value?.items
      ? plRes.value.items.filter(Boolean).map((p: unknown, i: number) => mapPlaylist(p, i))
      : [];

  const albums: Album[] =
    albRes.status === 'fulfilled' && albRes.value?.items
      ? albRes.value.items.filter(Boolean).map((item: { album: unknown }) => mapAlbum(item.album))
      : [];

  const savedTracks: Track[] =
    trRes.status === 'fulfilled' && trRes.value?.items
      ? trRes.value.items
          .filter((item: { track?: unknown }) => Boolean(item?.track))
          .map((item: { track: unknown }) => ({ ...mapTrack(item.track), isSaved: true }))
      : [];

  const artists: Artist[] =
    arRes.status === 'fulfilled' && arRes.value?.artists?.items
      ? arRes.value.artists.items.filter(Boolean).map((a: unknown) => mapArtist(a))
      : [];

  const recentlyPlayedRaw: Track[] =
    recRes.status === 'fulfilled' && recRes.value?.items
      ? recRes.value.items
          .filter((item: { track?: unknown }) => Boolean(item?.track))
          .map((item: { track: unknown }) => mapTrack(item.track))
      : [];

  // Deduplicate recently played by track id
  const seen = new Set<string>();
  const recentlyPlayed = recentlyPlayedRaw.filter((t) => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });

  return { playlists, albums, artists, savedTracks, recentlyPlayed };
}

export async function fetchAlbumById(clientId: string, id: string): Promise<Album> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await spotifyFetch<any>(clientId, `/albums/${id}`);
  return mapAlbum(raw);
}

export async function fetchPlaylistById(clientId: string, id: string): Promise<Playlist> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = await spotifyFetch<any>(clientId, `/playlists/${id}`);
  const pl = mapPlaylist(raw);
  pl.tracks = (raw.tracks?.items || [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((item: any) => item?.track && item.track.type === 'track')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((item: any) => mapTrack(item.track));
  return pl;
}

export async function fetchArtistById(clientId: string, id: string): Promise<Artist> {
  const [rawArtist, rawTop, rawAlbums] = await Promise.all([
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    spotifyFetch<any>(clientId, `/artists/${id}`),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    spotifyFetch<any>(clientId, `/artists/${id}/top-tracks`),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    spotifyFetch<any>(clientId, `/artists/${id}/albums?include_groups=album,single&limit=12`),
  ]);

  const artist = mapArtist(rawArtist);
  artist.topTracks = (rawTop?.tracks || []).map((t: unknown) => mapTrack(t));
  artist.albums = (rawAlbums?.items || []).map((a: unknown) => mapAlbum(a));
  return artist;
}

export async function searchSpotify(clientId: string, query: string): Promise<SearchResults> {
  const q = encodeURIComponent(query.trim());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await spotifyFetch<any>(
    clientId,
    `/search?q=${q}&type=track,album,artist,playlist&limit=12`
  );
  return {
    tracks: (data.tracks?.items || []).filter(Boolean).map((t: unknown) => mapTrack(t)),
    albums: (data.albums?.items || []).filter(Boolean).map((a: unknown) => mapAlbum(a)),
    artists: (data.artists?.items || []).filter(Boolean).map((a: unknown) => mapArtist(a)),
    playlists: (data.playlists?.items || []).filter(Boolean).map((p: unknown, i: number) => mapPlaylist(p, i)),
  };
}

export async function toggleSavedTrackApi(
  clientId: string,
  trackId: string,
  save: boolean
): Promise<void> {
  await spotifyFetch(clientId, `/me/tracks?ids=${encodeURIComponent(trackId)}`, {
    method: save ? 'PUT' : 'DELETE',
  });
}

export interface RemotePlaybackState {
  isPlaying: boolean;
  progressMs: number;
  shuffle: boolean;
  repeat: RepeatMode;
  track: Track | null;
  device: SpotifyDevice | null;
}

export async function fetchPlaybackState(clientId: string): Promise<RemotePlaybackState | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await spotifyFetch<any>(clientId, '/me/player');
  if (!data) return null;
  return {
    isPlaying: Boolean(data.is_playing),
    progressMs: data.progress_ms ?? 0,
    shuffle: Boolean(data.shuffle_state),
    repeat: (data.repeat_state as RepeatMode) || 'off',
    track: data.item ? mapTrack(data.item) : null,
    device: data.device
      ? {
          id: data.device.id || 'unknown',
          name: data.device.name || 'Spotify Device',
          type: (data.device.type as SpotifyDevice['type']) || 'Smartphone',
          isActive: Boolean(data.device.is_active),
          volumePercent: data.device.volume_percent ?? 70,
        }
      : null,
  };
}

export async function fetchDevices(clientId: string): Promise<SpotifyDevice[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await spotifyFetch<any>(clientId, '/me/player/devices');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data?.devices || []).map((d: any) => ({
    id: d.id,
    name: d.name,
    type: d.type === 'Computer' ? 'Computer' : d.type === 'Speaker' ? 'Speaker' : d.type === 'TV' ? 'TV' : 'Smartphone',
    isActive: Boolean(d.is_active),
    volumePercent: d.volume_percent ?? 70,
  }));
}

export async function transferPlayback(clientId: string, deviceId: string, play = true): Promise<void> {
  await spotifyFetch(clientId, '/me/player', {
    method: 'PUT',
    body: JSON.stringify({ device_ids: [deviceId], play }),
  });
}

export async function playUriOrContext(
  clientId: string,
  opts: { uris?: string[]; contextUri?: string; offsetUri?: string; deviceId?: string }
): Promise<void> {
  const query = opts.deviceId ? `?device_id=${encodeURIComponent(opts.deviceId)}` : '';
  const body: Record<string, unknown> = {};
  if (opts.contextUri) {
    body.context_uri = opts.contextUri;
    if (opts.offsetUri) body.offset = { uri: opts.offsetUri };
  } else if (opts.uris?.length) {
    body.uris = opts.uris;
  }
  await spotifyFetch(clientId, `/me/player/play${query}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export async function pausePlayback(clientId: string): Promise<void> {
  await spotifyFetch(clientId, '/me/player/pause', { method: 'PUT' });
}

export async function resumePlayback(clientId: string): Promise<void> {
  await spotifyFetch(clientId, '/me/player/play', { method: 'PUT' });
}

export async function skipNext(clientId: string): Promise<void> {
  await spotifyFetch(clientId, '/me/player/next', { method: 'POST' });
}

export async function skipPrevious(clientId: string): Promise<void> {
  await spotifyFetch(clientId, '/me/player/previous', { method: 'POST' });
}

export async function seekPlayback(clientId: string, positionMs: number): Promise<void> {
  await spotifyFetch(clientId, `/me/player/seek?position_ms=${Math.floor(positionMs)}`, {
    method: 'PUT',
  });
}

export async function setPlaybackVolume(clientId: string, volumePercent: number): Promise<void> {
  const clamped = Math.max(0, Math.min(100, Math.round(volumePercent)));
  await spotifyFetch(clientId, `/me/player/volume?volume_percent=${clamped}`, {
    method: 'PUT',
  });
}

export async function setPlaybackShuffle(clientId: string, state: boolean): Promise<void> {
  await spotifyFetch(clientId, `/me/player/shuffle?state=${state}`, { method: 'PUT' });
}

export async function setPlaybackRepeat(clientId: string, state: RepeatMode): Promise<void> {
  await spotifyFetch(clientId, `/me/player/repeat?state=${state}`, { method: 'PUT' });
}

export async function fetchQueue(clientId: string): Promise<Track[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = await spotifyFetch<any>(clientId, '/me/player/queue');
  return (data?.queue || []).filter(Boolean).map((t: unknown) => mapTrack(t));
}
