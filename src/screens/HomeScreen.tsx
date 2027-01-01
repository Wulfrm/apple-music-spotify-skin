import React, { useRef, useState } from 'react';
import { ChevronRight, ProfileButton } from '../components/Icons';
import { useMusic } from '../context/MusicContext';
import type { AppRoute } from '../types/music';

interface HomeScreenProps {
  onNavigate: (route: AppRoute) => void;
}

export function HomeScreen({ onNavigate }: HomeScreenProps) {
  const {
    mode,
    user,
    topPicks,
    recentlyPlayed,
    playlists,
    artists,
    playTrack,
    setIsSettingsOpen,
    setScrollMinimized,
    triggerHaptic,
  } = useMusic();

  const [headerOpaque, setHeaderOpaque] = useState(false);
  const lastScrollRef = useRef(0);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    setHeaderOpaque(top > 48);
    if (top > 120 && top > lastScrollRef.current + 6) {
      setScrollMinimized(true);
    } else if (top < lastScrollRef.current - 6 || top < 40) {
      setScrollMinimized(false);
    }
    lastScrollRef.current = top;
  };

  return (
    <div className="relative h-full w-full">
      {/* Sticky Liquid Glass Header */}
      <header
        className={`absolute top-0 inset-x-0 z-20 flex items-center justify-between px-5 transition-all duration-200 ${
          headerOpaque ? 'liquid-glass-header' : 'bg-transparent'
        }`}
        style={{
          paddingTop: 'max(14px, var(--sat))',
          height: 'calc(54px + max(14px, var(--sat)))',
        }}
      >
        <span
          className={`text-[17px] font-semibold tracking-[-0.02em] transition-opacity duration-200 ${
            headerOpaque ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          Home
        </span>
        <div className="flex items-center gap-2">
          {mode === 'demo' && (
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="text-[10px] font-bold tracking-[0.06em] px-2 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] cursor-pointer active:scale-95 transition-transform"
            >
              DEMO
            </button>
          )}
          <ProfileButton
            avatarUrl={user?.avatarUrl}
            isConnected={mode === 'spotify'}
            onClick={() => {
              triggerHaptic('light');
              setIsSettingsOpen(true);
            }}
          />
        </div>
      </header>

      <div
        className="ios-scroll no-scrollbar h-full pb-44"
        onScroll={handleScroll}
        style={{ paddingTop: 'calc(54px + max(14px, var(--sat)))' }}
      >
        {/* Large Apple Music Display Title */}
        <div className="px-5 pt-1 pb-4">
          <h1 className="text-[34px] font-bold tracking-[-0.028em] leading-[1.08] text-[var(--text-primary)]">
            Home
          </h1>
        </div>

        {/* Top Picks for You — Tall Editorial Cards */}
        <section className="mb-7">
          <h2 className="px-5 text-[21px] font-bold tracking-[-0.02em] text-[var(--text-primary)] mb-3">
            Top Picks for You
          </h2>
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar px-5 scroll-pl-5 snap-x snap-mandatory">
            {topPicks.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onNavigate({ screen: 'detail', kind: 'playlist', id: pl.id });
                }}
                className="shrink-0 w-[228px] text-left snap-start cursor-pointer active:scale-[0.97] transition-transform"
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)] mb-1 truncate">
                  {pl.eyebrow}
                </div>
                <div className="relative w-[228px] h-[292px] rounded-[16px] overflow-hidden shadow-lg">
                  <img
                    src={pl.artworkUrl}
                    alt={pl.title}
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 pt-16 pb-3.5 px-3.5"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.34) 55%, transparent 100%)',
                    }}
                  >
                    <div className="text-[17px] font-bold tracking-[-0.015em] text-white leading-tight truncate">
                      {pl.title}
                    </div>
                    <div className="text-[12.5px] text-white/80 truncate mt-0.5 leading-snug">
                      {pl.subtitle}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recently Played */}
        <section className="mb-7">
          <div className="px-5 flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => onNavigate({ screen: 'library-sub', section: 'recent' })}
              className="flex items-center gap-0.5 text-[21px] font-bold tracking-[-0.02em] text-[var(--text-primary)] cursor-pointer active:opacity-70"
            >
              Recently Played
              <ChevronRight size={20} className="text-[var(--text-tertiary)] mt-0.5" />
            </button>
          </div>
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar px-5">
            {recentlyPlayed.slice(0, 10).map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => playTrack(track, recentlyPlayed)}
                className="shrink-0 w-[148px] text-left cursor-pointer active:scale-[0.96] transition-transform"
              >
                <div className="w-[148px] h-[148px] rounded-[12px] overflow-hidden shadow-md bg-[var(--bg-secondary)]">
                  <img
                    src={track.artworkUrl}
                    alt={track.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 text-[14px] font-medium tracking-[-0.01em] text-[var(--text-primary)] truncate">
                  {track.title}
                </div>
                <div className="text-[12.5px] text-[var(--text-secondary)] truncate">
                  {track.artist}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Your Playlists */}
        <section className="mb-7">
          <div className="px-5 flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => onNavigate({ screen: 'library-sub', section: 'playlists' })}
              className="flex items-center gap-0.5 text-[21px] font-bold tracking-[-0.02em] text-[var(--text-primary)] cursor-pointer active:opacity-70"
            >
              Made for You
              <ChevronRight size={20} className="text-[var(--text-tertiary)] mt-0.5" />
            </button>
          </div>
          <div className="flex gap-3.5 overflow-x-auto no-scrollbar px-5">
            {playlists.slice(0, 8).map((pl) => (
              <button
                key={`row-${pl.id}`}
                type="button"
                onClick={() => onNavigate({ screen: 'detail', kind: 'playlist', id: pl.id })}
                className="shrink-0 w-[148px] text-left cursor-pointer active:scale-[0.96] transition-transform"
              >
                <div className="w-[148px] h-[148px] rounded-[12px] overflow-hidden shadow-md bg-[var(--bg-secondary)]">
                  <img
                    src={pl.artworkUrl}
                    alt={pl.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 text-[14px] font-medium tracking-[-0.01em] text-[var(--text-primary)] truncate">
                  {pl.title}
                </div>
                <div className="text-[12.5px] text-[var(--text-secondary)] truncate">
                  {pl.curator}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Favorite Artists */}
        <section className="mb-4">
          <h2 className="px-5 text-[21px] font-bold tracking-[-0.02em] text-[var(--text-primary)] mb-3">
            Favorite Artists
          </h2>
          <div className="flex gap-4 overflow-x-auto no-scrollbar px-5">
            {artists.slice(0, 10).map((ar) => (
              <button
                key={ar.id}
                type="button"
                onClick={() => onNavigate({ screen: 'detail', kind: 'artist', id: ar.id })}
                className="shrink-0 w-[116px] text-center cursor-pointer active:scale-[0.96] transition-transform"
              >
                <div className="w-[116px] h-[116px] rounded-full overflow-hidden shadow-md bg-[var(--bg-secondary)]">
                  <img
                    src={ar.artworkUrl}
                    alt={ar.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 text-[13.5px] font-medium tracking-[-0.01em] text-[var(--text-primary)] truncate">
                  {ar.name}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
