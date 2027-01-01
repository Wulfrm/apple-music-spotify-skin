import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  EqualizerBars,
  ExplicitBadge,
  Play,
  Search,
  Shuffle,
  X,
} from '../components/Icons';
import { useMusic } from '../context/MusicContext';
import type { AppRoute, LibrarySection } from '../types/music';
import { formatDuration } from '../utils/artworkGen';

const SECTION_TITLES: Record<LibrarySection, string> = {
  playlists: 'Playlists',
  artists: 'Artists',
  albums: 'Albums',
  songs: 'Songs',
  recent: 'Recently Played',
};

interface LibrarySubScreenProps {
  section: LibrarySection;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function LibrarySubScreen({ section, onBack, onNavigate }: LibrarySubScreenProps) {
  const {
    playlists,
    albums,
    artists,
    savedTracks,
    recentlyPlayed,
    currentTrack,
    isPlaying,
    playTrack,
    triggerHaptic,
  } = useMusic();

  const [filter, setFilter] = useState('');
  const q = filter.trim().toLowerCase();

  const filteredTracks = useMemo(() => {
    const source = section === 'recent' ? recentlyPlayed : savedTracks;
    if (!q) return source;
    return source.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [section, recentlyPlayed, savedTracks, q]);

  const filteredAlbums = useMemo(
    () =>
      q
        ? albums.filter(
            (a) => a.title.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q)
          )
        : albums,
    [albums, q]
  );

  const filteredPlaylists = useMemo(
    () =>
      q
        ? playlists.filter(
            (p) => p.title.toLowerCase().includes(q) || p.curator.toLowerCase().includes(q)
          )
        : playlists,
    [playlists, q]
  );

  const filteredArtists = useMemo(
    () => (q ? artists.filter((a) => a.name.toLowerCase().includes(q)) : artists),
    [artists, q]
  );

  return (
    <div className="relative h-full w-full">
      <header
        className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-4 liquid-glass-header"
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
          className="flex items-center gap-0.5 text-[var(--accent)] text-[17px] font-medium cursor-pointer active:opacity-70"
        >
          <ChevronLeft size={24} strokeWidth={2.2} />
          Library
        </button>
        <span className="text-[17px] font-semibold tracking-[-0.02em]">
          {SECTION_TITLES[section]}
        </span>
        <span className="w-[72px]" />
      </header>

      <div
        className="ios-scroll no-scrollbar h-full pb-44 px-5"
        style={{ paddingTop: 'calc(66px + max(14px, var(--sat)))' }}
      >
        {/* Filter bar */}
        <div className="relative flex items-center rounded-[12px] bg-[var(--button-soft-bg)] px-3 h-10 mb-4">
          <Search size={16} className="text-[var(--text-secondary)] mr-2 shrink-0" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={`Find in ${SECTION_TITLES[section]}`}
            className="w-full bg-transparent text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none"
          />
          {filter && (
            <button
              type="button"
              onClick={() => setFilter('')}
              className="text-[var(--text-secondary)] cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {(section === 'songs' || section === 'recent') && (
          <>
            <div className="flex gap-3 mb-4">
              <button
                type="button"
                onClick={() =>
                  filteredTracks.length && playTrack(filteredTracks[0], filteredTracks)
                }
                className="flex-1 h-12 rounded-[14px] bg-[var(--button-soft-bg)] active:bg-[var(--button-soft-bg-active)] text-[var(--accent)] font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Play size={18} fill="currentColor" />
                Play
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!filteredTracks.length) return;
                  const shuffled = [...filteredTracks].sort(() => Math.random() - 0.5);
                  playTrack(shuffled[0], shuffled);
                }}
                className="flex-1 h-12 rounded-[14px] bg-[var(--button-soft-bg)] active:bg-[var(--button-soft-bg-active)] text-[var(--accent)] font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Shuffle size={18} />
                Shuffle
              </button>
            </div>
            <div>
              {filteredTracks.map((track) => {
                const isCurrent = currentTrack?.id === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => playTrack(track, filteredTracks)}
                    className="w-full flex items-center gap-3 py-2.5 border-b border-[var(--separator)] text-left cursor-pointer active:opacity-65 transition-opacity"
                  >
                    <div className="relative w-12 h-12 rounded-[8px] overflow-hidden shrink-0 bg-[var(--bg-secondary)]">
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
                      <div className="text-[13px] text-[var(--text-secondary)] truncate">
                        {track.artist}
                      </div>
                    </div>
                    <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums shrink-0">
                      {formatDuration(track.durationMs)}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {section === 'albums' && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            {filteredAlbums.map((alb) => (
              <button
                key={alb.id}
                type="button"
                onClick={() => onNavigate({ screen: 'detail', kind: 'album', id: alb.id })}
                className="text-left cursor-pointer active:scale-[0.97] transition-transform"
              >
                <div className="aspect-square w-full rounded-[11px] overflow-hidden shadow-md bg-[var(--bg-secondary)]">
                  <img
                    src={alb.artworkUrl}
                    alt={alb.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 text-[14.5px] font-medium truncate">{alb.title}</div>
                <div className="text-[13px] text-[var(--text-secondary)] truncate">
                  {alb.artist}
                </div>
              </button>
            ))}
          </div>
        )}

        {section === 'playlists' && (
          <div>
            {filteredPlaylists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => onNavigate({ screen: 'detail', kind: 'playlist', id: pl.id })}
                className="w-full flex items-center gap-3.5 py-2.5 border-b border-[var(--separator)] text-left cursor-pointer active:opacity-65 transition-opacity"
              >
                <img
                  src={pl.artworkUrl}
                  alt={pl.title}
                  className="w-14 h-14 rounded-[10px] object-cover shadow-sm shrink-0 bg-[var(--bg-secondary)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-medium truncate">{pl.title}</div>
                  <div className="text-[13px] text-[var(--text-secondary)] truncate">
                    {pl.curator}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {section === 'artists' && (
          <div>
            {filteredArtists.map((ar) => (
              <button
                key={ar.id}
                type="button"
                onClick={() => onNavigate({ screen: 'detail', kind: 'artist', id: ar.id })}
                className="w-full flex items-center gap-3.5 py-2.5 border-b border-[var(--separator)] text-left cursor-pointer active:opacity-65 transition-opacity"
              >
                <img
                  src={ar.artworkUrl}
                  alt={ar.name}
                  className="w-12 h-12 rounded-full object-cover shadow-sm shrink-0 bg-[var(--bg-secondary)]"
                />
                <div className="text-[16.5px] font-medium truncate">{ar.name}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
