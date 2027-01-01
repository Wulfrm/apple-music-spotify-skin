import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  EqualizerBars,
  ExplicitBadge,
  MoreHorizontal,
  Play,
  Shuffle,
} from '../components/Icons';
import { useMusic } from '../context/MusicContext';
import type { Album, AppRoute, Artist, Playlist, Track } from '../types/music';
import { formatDuration } from '../utils/artworkGen';

interface DetailScreenProps {
  kind: 'album' | 'playlist' | 'artist';
  id: string;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function DetailScreen({ kind, id, onBack, onNavigate }: DetailScreenProps) {
  const {
    loadAlbumDetail,
    loadPlaylistDetail,
    loadArtistDetail,
    currentTrack,
    isPlaying,
    playTrack,
    showToast,
    triggerHaptic,
  } = useMusic();

  const [album, setAlbum] = useState<Album | null>(null);
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [artist, setArtist] = useState<Artist | null>(null);
  const [loading, setLoading] = useState(true);
  const [headerOpaque, setHeaderOpaque] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      if (kind === 'album') {
        const res = await loadAlbumDetail(id);
        if (active) setAlbum(res || null);
      } else if (kind === 'playlist') {
        const res = await loadPlaylistDetail(id);
        if (active) setPlaylist(res || null);
      } else {
        const res = await loadArtistDetail(id);
        if (active) setArtist(res || null);
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [kind, id, loadAlbumDetail, loadPlaylistDetail, loadArtistDetail]);

  const title =
    kind === 'album' ? album?.title : kind === 'playlist' ? playlist?.title : artist?.name;
  const artworkUrl =
    kind === 'album'
      ? album?.artworkUrl
      : kind === 'playlist'
        ? playlist?.artworkUrl
        : artist?.artworkUrl;
  const palette =
    (kind === 'album' ? album?.palette : kind === 'playlist' ? playlist?.palette : artist?.palette) || [
      '#1C1C1E',
      '#3A3A3C',
      '#000000',
    ];
  const tracks: Track[] =
    kind === 'album'
      ? album?.tracks || []
      : kind === 'playlist'
        ? playlist?.tracks || []
        : artist?.topTracks || [];
  const contextUri =
    kind === 'album' ? album?.uri : kind === 'playlist' ? playlist?.uri : undefined;

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setHeaderOpaque(e.currentTarget.scrollTop > 190);
  };

  return (
    <div className="relative h-full w-full">
      {/* Floating Liquid Glass Back / More Header */}
      <header
        className={`absolute top-0 inset-x-0 z-20 flex items-center justify-between px-4 transition-all duration-200 ${
          headerOpaque ? 'liquid-glass-header' : 'bg-transparent'
        }`}
        style={{
          paddingTop: 'max(14px, var(--sat))',
          height: 'calc(54px + max(14px, var(--sat)))',
        }}
      >
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            onBack();
          }}
          aria-label="Back"
          className="liquid-glass-circle w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer active:scale-92 transition-transform"
        >
          <ChevronLeft size={21} strokeWidth={2.3} className="-ml-0.5" />
        </button>

        <span
          className={`text-[16px] font-semibold tracking-[-0.02em] truncate max-w-[60%] transition-opacity duration-200 ${
            headerOpaque ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {title}
        </span>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            showToast(`Added ${title || 'item'} to Library`);
          }}
          aria-label="More options"
          className="liquid-glass-circle w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] cursor-pointer active:scale-92 transition-transform"
        >
          <MoreHorizontal size={19} />
        </button>
      </header>

      <div
        className="ios-scroll no-scrollbar h-full pb-44"
        onScroll={handleScroll}
        style={{ paddingTop: kind === 'artist' ? 0 : 'calc(60px + max(14px, var(--sat)))' }}
      >
        {loading && !title ? (
          <div className="flex flex-col items-center justify-center py-32 gap-3 text-[var(--text-secondary)]">
            <div className="w-7 h-7 rounded-full border-2 border-[var(--separator)] border-t-[var(--accent)] animate-spin" />
            <span className="text-[14px]">Loading…</span>
          </div>
        ) : (
          <>
            {/* Hero */}
            {kind === 'artist' ? (
              <div className="relative h-[300px] w-full overflow-hidden">
                <img
                  src={artworkUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(to top, var(--bg-primary) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0.12) 100%)',
                  }}
                />
                <div className="absolute bottom-4 inset-x-5">
                  <h1 className="text-[34px] font-bold tracking-[-0.03em] text-white leading-tight drop-shadow-sm">
                    {artist?.name}
                  </h1>
                  {artist?.genres?.length ? (
                    <div className="text-[13px] font-medium text-white/80 mt-0.5 uppercase tracking-[0.04em]">
                      {artist.genres.slice(0, 2).join(' · ')}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center px-6 pt-2 text-center">
                <div
                  className="w-[238px] h-[238px] rounded-[14px] overflow-hidden mb-5"
                  style={{
                    boxShadow: `0 22px 48px -12px ${palette[1]}88, 0 8px 20px rgba(0,0,0,0.28)`,
                  }}
                >
                  <img
                    src={artworkUrl}
                    alt={title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-snug">
                  {title}
                </h1>
                {kind === 'album' && album ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        album.artistId &&
                        onNavigate({ screen: 'detail', kind: 'artist', id: album.artistId })
                      }
                      className="text-[19px] font-normal text-[var(--accent)] mt-0.5 cursor-pointer active:opacity-70"
                    >
                      {album.artist}
                    </button>
                    <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)] mt-1">
                      {album.genre} · {album.year}
                      {album.qualityTag ? ` · ${album.qualityTag}` : ''}
                    </div>
                  </>
                ) : playlist ? (
                  <>
                    <div className="text-[17px] font-normal text-[var(--accent)] mt-0.5">
                      {playlist.curator}
                    </div>
                    {playlist.description && (
                      <p className="text-[13px] text-[var(--text-secondary)] mt-2 max-w-[300px] leading-relaxed">
                        {playlist.description}
                      </p>
                    )}
                  </>
                ) : null}
              </div>
            )}

            {/* Side-by-Side Play / Shuffle Buttons */}
            <div className="flex gap-3 px-5 mt-5 mb-5">
              <button
                type="button"
                onClick={() => tracks.length && playTrack(tracks[0], tracks, contextUri)}
                className="flex-1 h-12 rounded-[14px] bg-[var(--button-soft-bg)] active:bg-[var(--button-soft-bg-active)] text-[var(--accent)] font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Play size={18} fill="currentColor" />
                Play
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!tracks.length) return;
                  const shuffled = [...tracks].sort(() => Math.random() - 0.5);
                  playTrack(shuffled[0], shuffled);
                }}
                className="flex-1 h-12 rounded-[14px] bg-[var(--button-soft-bg)] active:bg-[var(--button-soft-bg-active)] text-[var(--accent)] font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Shuffle size={18} />
                Shuffle
              </button>
            </div>

            {/* Tracklist */}
            <div className="pl-5">
              {kind === 'artist' && tracks.length > 0 && (
                <h2 className="text-[19px] font-bold tracking-[-0.02em] mb-2">Top Songs</h2>
              )}
              {tracks.map((track, idx) => {
                const isCurrent = currentTrack?.id === track.id;
                return (
                  <button
                    key={`${track.id}-${idx}`}
                    type="button"
                    onClick={() => playTrack(track, tracks, contextUri)}
                    className="w-full flex items-center gap-3 pr-5 py-3 border-b border-[var(--separator)] text-left cursor-pointer active:opacity-65 transition-opacity"
                  >
                    {kind === 'album' ? (
                      <div className="w-6 flex items-center justify-center shrink-0">
                        {isCurrent ? (
                          <EqualizerBars playing={isPlaying} />
                        ) : (
                          <span className="text-[15px] text-[var(--text-tertiary)] tabular-nums">
                            {idx + 1}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="relative w-11 h-11 rounded-[7px] overflow-hidden shrink-0 bg-[var(--bg-secondary)]">
                        <img
                          src={track.artworkUrl}
                          alt={track.album}
                          className="w-full h-full object-cover"
                        />
                        {isCurrent && (
                          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                            <EqualizerBars playing={isPlaying} color="#FFFFFF" />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[15.5px] font-medium truncate ${
                            isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {track.title}
                        </span>
                        {track.explicit && <ExplicitBadge />}
                      </div>
                      {kind !== 'album' && (
                        <div className="text-[13px] text-[var(--text-secondary)] truncate">
                          {track.artist}
                        </div>
                      )}
                    </div>
                    <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums shrink-0">
                      {formatDuration(track.durationMs)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Artist Albums */}
            {kind === 'artist' && artist?.albums?.length ? (
              <section className="mt-7 px-5">
                <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-3">Albums</h2>
                <div className="grid grid-cols-2 gap-4">
                  {artist.albums.map((alb) => (
                    <button
                      key={alb.id}
                      type="button"
                      onClick={() => onNavigate({ screen: 'detail', kind: 'album', id: alb.id })}
                      className="text-left cursor-pointer active:scale-[0.97] transition-transform"
                    >
                      <div className="aspect-square w-full rounded-[11px] overflow-hidden shadow-md">
                        <img
                          src={alb.artworkUrl}
                          alt={alb.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="mt-2 text-[14px] font-medium truncate">{alb.title}</div>
                      <div className="text-[12.5px] text-[var(--text-secondary)]">{alb.year}</div>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
