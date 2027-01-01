import { useEffect, useRef, useState } from 'react';
import {
  EqualizerBars,
  ExplicitBadge,
  ProfileButton,
  Search,
  X,
} from '../components/Icons';
import { BROWSE_CATEGORIES } from '../data/demoLibrary';
import { useMusic } from '../context/MusicContext';
import type { AppRoute, SearchResults } from '../types/music';
import { formatDuration } from '../utils/artworkGen';

type Scope = 'all' | 'tracks' | 'albums' | 'artists' | 'playlists';

interface SearchScreenProps {
  onNavigate: (route: AppRoute) => void;
}

export function SearchScreen({ onNavigate }: SearchScreenProps) {
  const {
    mode,
    user,
    performSearch,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    currentTrack,
    isPlaying,
    playTrack,
    setIsSettingsOpen,
    triggerHaptic,
  } = useMusic();

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults>({
    tracks: [],
    albums: [],
    artists: [],
    playlists: [],
  });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ tracks: [], albums: [], artists: [], playlists: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = window.setTimeout(async () => {
      const res = await performSearch(trimmed);
      setResults(res);
      setLoading(false);
    }, 240);

    return () => window.clearTimeout(timer);
  }, [query, performSearch]);

  const hasQuery = query.trim().length > 0;
  const totalResults =
    results.tracks.length +
    results.albums.length +
    results.artists.length +
    results.playlists.length;

  return (
    <div className="relative h-full w-full">
      <div
        className="ios-scroll no-scrollbar h-full pb-44"
        style={{ paddingTop: 'max(18px, var(--sat))' }}
      >
        {/* Title Row */}
        <div className="px-5 flex items-center justify-between mb-3">
          <h1 className="text-[34px] font-bold tracking-[-0.028em] leading-[1.08] text-[var(--text-primary)]">
            Search
          </h1>
          <ProfileButton
            avatarUrl={user?.avatarUrl}
            isConnected={mode === 'spotify'}
            onClick={() => setIsSettingsOpen(true)}
          />
        </div>

        {/* Liquid Glass Search Bar */}
        <div className="px-5 mb-3">
          <div className="liquid-glass-pill flex items-center h-[44px] rounded-full px-3.5 gap-2.5">
            <Search size={18} className="text-[var(--text-secondary)] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  addRecentSearch(query);
                  inputRef.current?.blur();
                }
              }}
              placeholder="Artists, Songs, Lyrics, and More"
              className="flex-1 bg-transparent text-[16px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="w-6 h-6 rounded-full bg-[var(--text-tertiary)] text-[var(--bg-primary)] flex items-center justify-center cursor-pointer"
              >
                <X size={13} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>

        {/* Scope Pills when searching */}
        {hasQuery && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-5 pr-8 mb-4">
            {(
              [
                ['all', 'Top Results'],
                ['tracks', 'Songs'],
                ['albums', 'Albums'],
                ['artists', 'Artists'],
                ['playlists', 'Playlists'],
              ] as Array<[Scope, string]>
            ).map(([key, label]) => {
              const active = scope === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setScope(key)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-[13.5px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--button-soft-bg)] text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {/* Empty State: Recent Searches + Browse Categories */}
        {!hasQuery ? (
          <div className="px-5">
            {recentSearches.length > 0 && (
              <section className="mb-6 mt-2">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-[19px] font-bold tracking-[-0.02em]">Recently Searched</h2>
                  <button
                    type="button"
                    onClick={clearRecentSearches}
                    className="text-[14px] font-medium text-[var(--accent)] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setQuery(item)}
                      className="px-3.5 py-1.5 rounded-full bg-[var(--button-soft-bg)] text-[14px] font-medium text-[var(--text-primary)] cursor-pointer active:scale-95 transition-transform"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="text-[20px] font-bold tracking-[-0.02em] mb-3">Browse Categories</h2>
              <div className="grid grid-cols-2 gap-3.5">
                {BROWSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setQuery(cat.label);
                      addRecentSearch(cat.label);
                    }}
                    className="relative h-[108px] rounded-[14px] p-3.5 text-left overflow-hidden shadow-sm cursor-pointer active:scale-[0.96] transition-transform"
                    style={{ background: cat.gradient }}
                  >
                    <span className="text-[16.5px] font-bold tracking-[-0.015em] text-white drop-shadow-sm">
                      {cat.label}
                    </span>
                    <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-[12px] bg-white/18 rotate-12" />
                  </button>
                ))}
              </div>
            </section>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 rounded-full border-2 border-[var(--separator)] border-t-[var(--accent)] animate-spin" />
          </div>
        ) : totalResults === 0 ? (
          <div className="px-5 py-16 text-center text-[var(--text-secondary)]">
            <div className="text-[17px] font-semibold text-[var(--text-primary)] mb-1">
              No Results for “{query}”
            </div>
            <div className="text-[14px]">Try searching for another song, artist, or mood.</div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Songs */}
            {(scope === 'all' || scope === 'tracks') && results.tracks.length > 0 && (
              <section className="px-5">
                <h2 className="text-[19px] font-bold tracking-[-0.02em] mb-2">Songs</h2>
                {(scope === 'all' ? results.tracks.slice(0, 5) : results.tracks).map((track) => {
                  const isCurrent = currentTrack?.id === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        addRecentSearch(query);
                        playTrack(track, results.tracks);
                      }}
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
                          Song · {track.artist}
                        </div>
                      </div>
                      <span className="text-[13px] text-[var(--text-tertiary)] tabular-nums shrink-0">
                        {formatDuration(track.durationMs)}
                      </span>
                    </button>
                  );
                })}
              </section>
            )}

            {/* Albums */}
            {(scope === 'all' || scope === 'albums') && results.albums.length > 0 && (
              <section>
                <h2 className="px-5 text-[19px] font-bold tracking-[-0.02em] mb-2.5">Albums</h2>
                <div className="flex gap-3.5 overflow-x-auto no-scrollbar px-5">
                  {results.albums.map((alb) => (
                    <button
                      key={alb.id}
                      type="button"
                      onClick={() => {
                        addRecentSearch(query);
                        onNavigate({ screen: 'detail', kind: 'album', id: alb.id });
                      }}
                      className="shrink-0 w-[140px] text-left cursor-pointer active:scale-[0.96] transition-transform"
                    >
                      <img
                        src={alb.artworkUrl}
                        alt={alb.title}
                        className="w-[140px] h-[140px] rounded-[11px] object-cover shadow-md"
                      />
                      <div className="mt-1.5 text-[14px] font-medium truncate">{alb.title}</div>
                      <div className="text-[12.5px] text-[var(--text-secondary)] truncate">
                        {alb.artist}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Artists */}
            {(scope === 'all' || scope === 'artists') && results.artists.length > 0 && (
              <section>
                <h2 className="px-5 text-[19px] font-bold tracking-[-0.02em] mb-2.5">Artists</h2>
                <div className="flex gap-4 overflow-x-auto no-scrollbar px-5">
                  {results.artists.map((ar) => (
                    <button
                      key={ar.id}
                      type="button"
                      onClick={() => {
                        addRecentSearch(query);
                        onNavigate({ screen: 'detail', kind: 'artist', id: ar.id });
                      }}
                      className="shrink-0 w-[108px] text-center cursor-pointer active:scale-[0.96] transition-transform"
                    >
                      <img
                        src={ar.artworkUrl}
                        alt={ar.name}
                        className="w-[108px] h-[108px] rounded-full object-cover shadow-md"
                      />
                      <div className="mt-1.5 text-[13.5px] font-medium truncate">{ar.name}</div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Playlists */}
            {(scope === 'all' || scope === 'playlists') && results.playlists.length > 0 && (
              <section>
                <h2 className="px-5 text-[19px] font-bold tracking-[-0.02em] mb-2.5">Playlists</h2>
                <div className="flex gap-3.5 overflow-x-auto no-scrollbar px-5">
                  {results.playlists.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        addRecentSearch(query);
                        onNavigate({ screen: 'detail', kind: 'playlist', id: pl.id });
                      }}
                      className="shrink-0 w-[140px] text-left cursor-pointer active:scale-[0.96] transition-transform"
                    >
                      <img
                        src={pl.artworkUrl}
                        alt={pl.title}
                        className="w-[140px] h-[140px] rounded-[11px] object-cover shadow-md"
                      />
                      <div className="mt-1.5 text-[14px] font-medium truncate">{pl.title}</div>
                      <div className="text-[12.5px] text-[var(--text-secondary)] truncate">
                        {pl.curator}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
