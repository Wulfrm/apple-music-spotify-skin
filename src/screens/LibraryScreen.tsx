import React, { useRef, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Disc3,
  ListMusic,
  Music,
  ProfileButton,
  Users,
} from '../components/Icons';
import { useMusic } from '../context/MusicContext';
import type { AppRoute, LibrarySection } from '../types/music';

interface LibraryScreenProps {
  onNavigate: (route: AppRoute) => void;
}

const LIBRARY_ROWS: Array<{
  section: LibrarySection;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
}> = [
  { section: 'playlists', label: 'Playlists', icon: ListMusic },
  { section: 'artists', label: 'Artists', icon: Users },
  { section: 'albums', label: 'Albums', icon: Disc3 },
  { section: 'songs', label: 'Songs', icon: Music },
  { section: 'recent', label: 'Recently Played', icon: Clock },
];

export function LibraryScreen({ onNavigate }: LibraryScreenProps) {
  const { mode, user, albums, setIsSettingsOpen, setScrollMinimized, triggerHaptic } = useMusic();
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
          Library
        </span>
        <ProfileButton
          avatarUrl={user?.avatarUrl}
          isConnected={mode === 'spotify'}
          onClick={() => {
            triggerHaptic('light');
            setIsSettingsOpen(true);
          }}
        />
      </header>

      <div
        className="ios-scroll no-scrollbar h-full pb-44"
        onScroll={handleScroll}
        style={{ paddingTop: 'calc(54px + max(14px, var(--sat)))' }}
      >
        <div className="px-5 pt-1 pb-2">
          <h1 className="text-[34px] font-bold tracking-[-0.028em] leading-[1.08] text-[var(--text-primary)]">
            Library
          </h1>
        </div>

        {/* Category Navigation List */}
        <div className="mt-2 pl-5">
          {LIBRARY_ROWS.map(({ section, label, icon: Icon }) => (
            <button
              key={section}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onNavigate({ screen: 'library-sub', section });
              }}
              className="w-full flex items-center justify-between pr-5 py-3.5 border-b border-[var(--separator)] cursor-pointer active:opacity-60 transition-opacity"
            >
              <span className="flex items-center gap-3.5">
                <Icon size={22} className="text-[var(--accent)]" strokeWidth={1.9} />
                <span className="text-[20px] font-normal tracking-[-0.015em] text-[var(--text-primary)]">
                  {label}
                </span>
              </span>
              <ChevronRight size={19} className="text-[var(--text-tertiary)]" />
            </button>
          ))}
        </div>

        {/* Recently Added 2-Column Grid */}
        <section className="px-5 mt-7">
          <h2 className="text-[21px] font-bold tracking-[-0.02em] text-[var(--text-primary)] mb-3.5">
            Recently Added
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            {albums.slice(0, 8).map((alb) => (
              <button
                key={alb.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  onNavigate({ screen: 'detail', kind: 'album', id: alb.id });
                }}
                className="text-left cursor-pointer active:scale-[0.97] transition-transform"
              >
                <div className="aspect-square w-full rounded-[11px] overflow-hidden shadow-md bg-[var(--bg-secondary)]">
                  <img
                    src={alb.artworkUrl}
                    alt={alb.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 text-[14.5px] font-medium tracking-[-0.01em] text-[var(--text-primary)] truncate">
                  {alb.title}
                </div>
                <div className="text-[13px] text-[var(--text-secondary)] truncate">
                  {alb.artist}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
