import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Home, Library, Pause, Play, Search, SkipForward } from './Icons';
import { useMusic } from '../context/MusicContext';
import type { AppRoute } from '../types/music';

interface LiquidTabBarProps {
  route: AppRoute;
  activeTab: 'home' | 'library' | 'search';
  onSelectTab: (tab: 'home' | 'library' | 'search') => void;
}

export function LiquidTabBar({ activeTab, onSelectTab }: LiquidTabBarProps) {
  const {
    currentTrack,
    isPlaying,
    progressMs,
    durationMs,
    togglePlayPause,
    nextTrack,
    prevTrack,
    setIsNowPlayingOpen,
    scrollMinimized,
    minimizeTabBarEnabled,
    triggerHaptic,
  } = useMusic();

  const draggingRef = useRef(false);
  const progressPct = durationMs > 0 ? Math.min(100, (progressMs / durationMs) * 100) : 0;

  const isMinimized = minimizeTabBarEnabled && scrollMinimized && activeTab !== 'search';

  return (
    <div
      className="absolute inset-x-0 bottom-0 z-30 pointer-events-none bottom-dock-scrim px-4 pt-8"
      style={{ paddingBottom: 'max(14px, var(--sab))' }}
    >
      <div className="flex flex-col gap-2.5 max-w-[440px] mx-auto pointer-events-auto">
        {/* Floating Liquid Glass Mini-Player (tabViewBottomAccessory) */}
        {currentTrack && (
          <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.22}
            onDragStart={() => {
              draggingRef.current = true;
            }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -55) {
                nextTrack();
              } else if (info.offset.x > 55) {
                prevTrack();
              }
              window.setTimeout(() => {
                draggingRef.current = false;
              }, 80);
            }}
            onClick={() => {
              if (draggingRef.current) return;
              triggerHaptic('light');
              setIsNowPlayingOpen(true);
            }}
            animate={{
              height: isMinimized ? 48 : 58,
              borderRadius: isMinimized ? 24 : 29,
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="liquid-glass-dock flex items-center gap-3 px-2.5 overflow-hidden cursor-pointer active:scale-[0.985] transition-transform"
            role="button"
            tabIndex={0}
            aria-label={`Now Playing: ${currentTrack.title} by ${currentTrack.artist}`}
          >
            <img
              src={currentTrack.artworkUrl}
              alt={currentTrack.album}
              className="shrink-0 rounded-[9px] object-cover shadow-md transition-all"
              style={{ width: isMinimized ? 34 : 40, height: isMinimized ? 34 : 40 }}
            />
            <div className="min-w-0 flex-1 flex flex-col justify-center">
              <div className="text-[14.5px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] truncate leading-tight">
                {currentTrack.title}
              </div>
              {!isMinimized && (
                <div className="text-[12.5px] text-[var(--text-secondary)] truncate leading-tight mt-0.5">
                  {currentTrack.artist}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 pr-1" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => togglePlayPause()}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] active:scale-90 transition-transform cursor-pointer"
              >
                {isPlaying ? (
                  <Pause size={21} fill="currentColor" strokeWidth={1.6} />
                ) : (
                  <Play size={21} fill="currentColor" strokeWidth={1.6} className="ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => nextTrack()}
                aria-label="Next track"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-primary)] active:scale-90 transition-transform cursor-pointer"
              >
                <SkipForward size={20} fill="currentColor" strokeWidth={1.6} />
              </button>
            </div>

            {/* Subtle inner bottom progress hairline */}
            <div className="absolute bottom-[1px] left-7 right-7 h-[2px] bg-white/10 rounded-full overflow-hidden pointer-events-none">
              <div
                className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </motion.div>
        )}

        {/* Bottom Row: Liquid Glass Tab Pill + Detached Search Circle */}
        <div className="flex items-center justify-between gap-3">
          <motion.nav
            animate={{
              height: isMinimized ? 46 : 56,
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="liquid-glass-pill flex-1 rounded-full flex items-center p-1"
            aria-label="Primary Navigation"
          >
            {(['home', 'library'] as const).map((tab) => {
              const isActive = activeTab === tab;
              const Icon = tab === 'home' ? Home : Library;
              const label = tab === 'home' ? 'Home' : 'Library';
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onSelectTab(tab);
                  }}
                  className={`relative flex-1 h-full rounded-full flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    isMinimized ? 'flex-row' : 'flex-col gap-0.5'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeTabGlass"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: 'var(--glass-active-pill)',
                        boxShadow: 'inset 0 0.5px 0.5px rgba(255,255,255,0.22)',
                      }}
                    />
                  )}
                  <Icon
                    size={isMinimized ? 19 : 21}
                    strokeWidth={isActive ? 2.4 : 1.9}
                    className={`relative z-10 transition-colors ${
                      isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                    }`}
                  />
                  <span
                    className={`relative z-10 font-medium tracking-[-0.01em] transition-colors ${
                      isMinimized ? 'text-[12px]' : 'text-[10.5px]'
                    } ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </motion.nav>

          {/* Detached Circular Liquid Glass Search Button (.search role) */}
          <motion.button
            type="button"
            animate={{
              width: isMinimized ? 46 : 56,
              height: isMinimized ? 46 : 56,
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={() => {
              triggerHaptic('light');
              onSelectTab('search');
            }}
            aria-label="Search"
            className="liquid-glass-circle shrink-0 rounded-full flex items-center justify-center cursor-pointer active:scale-92 transition-transform"
          >
            <Search
              size={isMinimized ? 20 : 22}
              strokeWidth={activeTab === 'search' ? 2.5 : 2.1}
              className={
                activeTab === 'search'
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-primary)]'
              }
            />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
