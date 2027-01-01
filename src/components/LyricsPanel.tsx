import { useEffect, useMemo, useRef, useState } from 'react';
import type { LyricLine, Track } from '../types/music';
import { fetchSyncedLyrics } from '../services/lyricsApi';

interface LyricsPanelProps {
  track: Track;
  progressMs: number;
  onSeek: (ms: number) => void;
}

export function LyricsPanel({ track, progressMs, onSeek }: LyricsPanelProps) {
  const [lines, setLines] = useState<LyricLine[]>([]);
  const [loading, setLoading] = useState(true);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchSyncedLyrics(track).then((result) => {
      if (active) {
        setLines(result);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [track]);

  const activeIndex = useMemo(() => {
    if (!lines.length) return -1;
    let idx = 0;
    for (let i = 0; i < lines.length; i++) {
      if (progressMs >= lines[i].timeMs) idx = i;
      else break;
    }
    return idx;
  }, [lines, progressMs]);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIndex]);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-white/70">
        <div className="w-6 h-6 rounded-full border-2 border-white/20 border-t-white animate-spin" />
        <span className="text-[14px]">Loading Lyrics…</span>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center px-8 text-white/70">
        <p className="text-[20px] font-bold text-white/90 mb-1.5">Lyrics Unavailable</p>
        <p className="text-[14px]">
          No time-synced lyrics were found for “{track.title}”.
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex-1 ios-scroll no-scrollbar px-6 py-12 flex flex-col gap-5"
      style={{
        maskImage:
          'linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)',
      }}
    >
      {lines.map((line, idx) => {
        const isActive = idx === activeIndex;
        const isPast = idx < activeIndex;
        const distance = Math.abs(idx - activeIndex);
        return (
          <button
            key={`${line.timeMs}-${idx}`}
            ref={isActive ? activeRef : null}
            type="button"
            onClick={() => onSeek(line.timeMs)}
            className={`text-left text-[26px] font-bold tracking-[-0.025em] leading-[1.22] transition-all duration-300 origin-left cursor-pointer ${
              isActive
                ? 'text-white scale-[1.02]'
                : isPast
                  ? 'text-white/42 hover:text-white/70'
                  : 'text-white/46 hover:text-white/75'
            }`}
            style={{
              filter: isActive ? 'none' : distance > 2 ? 'blur(0.75px)' : 'blur(0.35px)',
            }}
          >
            {line.text}
          </button>
        );
      })}
      <div className="h-24 shrink-0" />
    </div>
  );
}
