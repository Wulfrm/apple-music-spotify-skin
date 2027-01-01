import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Airplay,
  ListMusic,
  Mic2,
  MoreHorizontal,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Star,
  Volume1,
  Volume2,
} from './Icons';
import { LyricsPanel } from './LyricsPanel';
import { QueuePanel } from './QueuePanel';
import { useMusic } from '../context/MusicContext';
import { formatDuration } from '../utils/artworkGen';
import type { AppRoute } from '../types/music';

type NpPanel = 'player' | 'lyrics' | 'queue';

interface NowPlayingSheetProps {
  onNavigate: (route: AppRoute) => void;
}

export function NowPlayingSheet({ onNavigate }: NowPlayingSheetProps) {
  const {
    mode,
    currentTrack,
    isPlaying,
    progressMs,
    durationMs,
    volume,
    savedTracks,
    activeDevice,
    currentPalette,
    isNowPlayingOpen,
    setIsNowPlayingOpen,
    setIsDevicePickerOpen,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seekTo,
    changeVolume,
    toggleFavorite,
    showToast,
  } = useMusic();

  const [panel, setPanel] = useState<NpPanel>('player');
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubMs, setScrubMs] = useState(0);
  const scrubTrackRef = useRef<HTMLDivElement>(null);
  const volumeTrackRef = useRef<HTMLDivElement>(null);

  if (!currentTrack) return null;

  const isSaved =
    savedTracks.some((t) => t.id === currentTrack.id) || Boolean(currentTrack.isSaved);
  const displayProgress = scrubbing ? scrubMs : progressMs;
  const pct = durationMs > 0 ? Math.min(100, Math.max(0, (displayProgress / durationMs) * 100)) : 0;
  const remainingMs = Math.max(0, durationMs - displayProgress);

  const calcScrubMs = (clientX: number) => {
    const el = scrubTrackRef.current;
    if (!el || durationMs <= 0) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return ratio * durationMs;
  };

  const calcVolume = (clientX: number) => {
    const el = volumeTrackRef.current;
    if (!el) return volume;
    const rect = el.getBoundingClientRect();
    return Math.round(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)));
  };

  const [c1, c2, c3] = currentPalette;

  return (
    <AnimatePresence>
      {isNowPlayingOpen && (
        <motion.div
          initial={{ y: '100%', borderTopLeftRadius: 40, borderTopRightRadius: 40 }}
          animate={{ y: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 }}
          exit={{ y: '100%', borderTopLeftRadius: 40, borderTopRightRadius: 40 }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          className="absolute inset-0 z-40 flex flex-col overflow-hidden text-white"
          style={{ backgroundColor: '#121216' }}
        >
          {/* Animated Dynamic Album-Art Mesh Gradient Backdrop */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div
              className="absolute inset-0 transition-colors duration-1000"
              style={{
                background: `linear-gradient(155deg, ${c1} 0%, ${c2} 52%, ${c3} 100%)`,
              }}
            />
            <div
              className="mesh-orb-a absolute -top-24 -left-20 w-[340px] h-[340px] rounded-full opacity-75 blur-[72px] transition-colors duration-1000"
              style={{ backgroundColor: c2 }}
            />
            <div
              className="mesh-orb-b absolute top-1/3 -right-24 w-[360px] h-[360px] rounded-full opacity-70 blur-[78px] transition-colors duration-1000"
              style={{ backgroundColor: c3 }}
            />
            <div
              className="mesh-orb-c absolute -bottom-24 left-6 w-[380px] h-[380px] rounded-full opacity-65 blur-[82px] transition-colors duration-1000"
              style={{ backgroundColor: c1 }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(0,0,0,0.16) 0%, rgba(0,0,0,0.22) 55%, rgba(0,0,0,0.42) 100%)',
              }}
            />
          </div>

          {/* Grabber Handle (tap or swipe down to dismiss) */}
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 70 || info.velocity.y > 400) {
                setIsNowPlayingOpen(false);
              }
            }}
            onClick={() => setIsNowPlayingOpen(false)}
            role="button"
            aria-label="Close Now Playing"
            tabIndex={0}
            className="relative z-10 flex items-center justify-center shrink-0 cursor-pointer"
            style={{
              paddingTop: 'max(14px, var(--sat))',
              paddingBottom: '10px',
            }}
          >
            <div className="w-10 h-[5px] rounded-full bg-white/38" />
          </motion.div>

          {/* Compact Header when in Lyrics or Queue mode */}
          {panel !== 'player' && (
            <div className="relative z-10 flex items-center gap-3 px-6 pb-2 shrink-0">
              <img
                src={currentTrack.artworkUrl}
                alt={currentTrack.album}
                className="w-12 h-12 rounded-[9px] object-cover shadow-lg cursor-pointer"
                onClick={() => setPanel('player')}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-bold text-white truncate">
                  {currentTrack.title}
                </div>
                <div className="text-[13.5px] text-white/70 truncate">{currentTrack.artist}</div>
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(currentTrack)}
                aria-label="Favorite"
                className="liquid-glass-np w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
              >
                <Star
                  size={15}
                  fill={isSaved ? '#FFFFFF' : 'none'}
                  className="text-white"
                />
              </button>
            </div>
          )}

          {/* Main Switchable Body */}
          <div className="relative z-10 flex-1 flex flex-col min-h-0">
            {panel === 'lyrics' ? (
              <LyricsPanel
                track={currentTrack}
                progressMs={displayProgress}
                onSeek={(ms) => seekTo(ms)}
              />
            ) : panel === 'queue' ? (
              <QueuePanel />
            ) : (
              <div className="flex-1 flex flex-col justify-between px-7 pt-2 pb-1">
                {/* Centered Album Artwork (scales smoothly when playing/paused) */}
                <div className="flex-1 flex items-center justify-center min-h-0 py-3">
                  <motion.div
                    animate={{
                      scale: isPlaying ? 1 : 0.84,
                    }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                    className="w-full max-w-[332px] aspect-square rounded-[14px] overflow-hidden"
                    style={{
                      boxShadow: isPlaying
                        ? '0 28px 60px -10px rgba(0,0,0,0.58), 0 8px 20px rgba(0,0,0,0.3)'
                        : '0 14px 32px -10px rgba(0,0,0,0.45)',
                    }}
                  >
                    <img
                      src={currentTrack.artworkUrl}
                      alt={currentTrack.album}
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </div>

                {/* Track Info + Controls */}
                <div className="flex flex-col gap-4 pb-2">
                  {/* Title / Artist / Star / More */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="text-[22px] font-bold tracking-[-0.025em] text-white truncate leading-tight">
                        {currentTrack.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentTrack.artistId) return;
                          setIsNowPlayingOpen(false);
                          onNavigate({ screen: 'detail', kind: 'artist', id: currentTrack.artistId });
                        }}
                        className="text-[18px] text-white/74 truncate block max-w-full text-left cursor-pointer active:opacity-60 mt-0.5"
                      >
                        {currentTrack.artist}
                      </button>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(currentTrack)}
                        aria-label={isSaved ? 'Remove favorite' : 'Favorite'}
                        className="liquid-glass-np w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                      >
                        <Star
                          size={16}
                          fill={isSaved ? '#FFFFFF' : 'none'}
                          className="text-white"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (currentTrack.albumId) {
                            setIsNowPlayingOpen(false);
                            onNavigate({
                              screen: 'detail',
                              kind: 'album',
                              id: currentTrack.albumId,
                            });
                          } else {
                            showToast(currentTrack.album);
                          }
                        }}
                        aria-label="Go to Album"
                        className="liquid-glass-np w-8 h-8 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                      >
                        <MoreHorizontal size={16} className="text-white" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Liquid Glass Scrubber */}
                  <div className="select-none">
                    <div
                      ref={scrubTrackRef}
                      role="slider"
                      aria-label="Playback position"
                      aria-valuemin={0}
                      aria-valuemax={durationMs}
                      aria-valuenow={Math.round(displayProgress)}
                      tabIndex={0}
                      onPointerDown={(e) => {
                        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                        setScrubbing(true);
                        setScrubMs(calcScrubMs(e.clientX));
                      }}
                      onPointerMove={(e) => {
                        if (!scrubbing) return;
                        setScrubMs(calcScrubMs(e.clientX));
                      }}
                      onPointerUp={(e) => {
                        if (!scrubbing) return;
                        const finalMs = calcScrubMs(e.clientX);
                        setScrubbing(false);
                        seekTo(finalMs);
                      }}
                      className="py-2 cursor-pointer"
                    >
                      <div
                        className={`w-full rounded-full bg-white/24 overflow-hidden transition-all duration-150 ${
                          scrubbing ? 'h-[9px]' : 'h-[6px]'
                        }`}
                      >
                        <div
                          className="h-full bg-white/92 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11.5px] font-medium text-white/62 tabular-nums -mt-0.5">
                      <span>{formatDuration(displayProgress)}</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/12 text-white/78 text-[10px] font-semibold tracking-[0.04em] uppercase">
                        {mode === 'spotify' ? 'Spotify Connect' : 'Lossless'}
                      </span>
                      <span>-{formatDuration(remainingMs)}</span>
                    </div>
                  </div>

                  {/* Transport Controls */}
                  <div className="flex items-center justify-center gap-10 py-1">
                    <button
                      type="button"
                      onClick={() => prevTrack()}
                      aria-label="Previous track"
                      className="w-12 h-12 flex items-center justify-center text-white cursor-pointer active:scale-85 transition-transform"
                    >
                      <SkipBack size={32} fill="currentColor" strokeWidth={1.2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePlayPause()}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="w-16 h-16 flex items-center justify-center text-white cursor-pointer active:scale-88 transition-transform"
                    >
                      {isPlaying ? (
                        <Pause size={44} fill="currentColor" strokeWidth={1.2} />
                      ) : (
                        <Play size={44} fill="currentColor" strokeWidth={1.2} className="ml-1" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => nextTrack()}
                      aria-label="Next track"
                      className="w-12 h-12 flex items-center justify-center text-white cursor-pointer active:scale-85 transition-transform"
                    >
                      <SkipForward size={32} fill="currentColor" strokeWidth={1.2} />
                    </button>
                  </div>

                  {/* Volume Slider */}
                  <div className="flex items-center gap-3 select-none">
                    <Volume1 size={16} className="text-white/62 shrink-0" />
                    <div
                      ref={volumeTrackRef}
                      role="slider"
                      aria-label="Volume"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={volume}
                      tabIndex={0}
                      onPointerDown={(e) => {
                        (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                        changeVolume(calcVolume(e.clientX));
                      }}
                      onPointerMove={(e) => {
                        if (e.buttons !== 1) return;
                        changeVolume(calcVolume(e.clientX));
                      }}
                      className="flex-1 py-2 cursor-pointer"
                    >
                      <div className="w-full h-[6px] rounded-full bg-white/24 overflow-hidden">
                        <div
                          className="h-full bg-white/90 rounded-full"
                          style={{ width: `${volume}%` }}
                        />
                      </div>
                    </div>
                    <Volume2 size={17} className="text-white/62 shrink-0" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Utility Bar: Lyrics · AirPlay/Connect · Queue */}
          <div
            className="relative z-10 flex items-center justify-around px-10 pt-2 shrink-0"
            style={{ paddingBottom: 'max(22px, var(--sab))' }}
          >
            <button
              type="button"
              onClick={() => setPanel((p) => (p === 'lyrics' ? 'player' : 'lyrics'))}
              aria-label="Synced Lyrics"
              className={`w-10 h-10 rounded-[11px] flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                panel === 'lyrics' ? 'bg-white/90 text-[#141416]' : 'text-white/75'
              }`}
            >
              <Mic2 size={21} strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={() => setIsDevicePickerOpen(true)}
              aria-label="Spotify Connect Devices"
              className="flex flex-col items-center gap-0.5 text-white/80 cursor-pointer active:scale-90 transition-transform"
            >
              <Airplay size={21} strokeWidth={2} />
              {activeDevice && (
                <span className="text-[10px] font-medium text-white/68 max-w-[120px] truncate leading-none mt-0.5">
                  {activeDevice.name}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPanel((p) => (p === 'queue' ? 'player' : 'queue'))}
              aria-label="Playing Next Queue"
              className={`w-10 h-10 rounded-[11px] flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                panel === 'queue' ? 'bg-white/90 text-[#141416]' : 'text-white/75'
              }`}
            >
              <ListMusic size={21} strokeWidth={2} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
