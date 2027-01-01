import React from 'react';
import {
  Airplay,
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  Heart,
  Home,
  Infinity as InfinityIcon,
  Library,
  ListMusic,
  Mic2,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Smartphone,
  Speaker,
  Star,
  Tv,
  Laptop,
  User,
  Users,
  Volume1,
  Volume2,
  X,
  Check,
  Copy,
  RefreshCw,
  LogOut,
  ExternalLink,
} from 'lucide-react';

export {
  Airplay,
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  Heart,
  Home,
  InfinityIcon,
  Library,
  ListMusic,
  Mic2,
  MoreHorizontal,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Smartphone,
  Speaker,
  Star,
  Tv,
  Laptop,
  User,
  Users,
  Volume1,
  Volume2,
  X,
  Check,
  Copy,
  RefreshCw,
  LogOut,
  ExternalLink,
};

export function ExplicitBadge({ subtle = false }: { subtle?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 rounded-[3px] text-[9px] font-bold leading-none w-[14px] h-[14px] ${
        subtle
          ? 'bg-white/25 text-white/90'
          : 'bg-[var(--text-tertiary)] text-[var(--bg-primary)]'
      }`}
      aria-label="Explicit"
    >
      E
    </span>
  );
}

export function EqualizerBars({
  playing,
  color = 'var(--accent)',
}: {
  playing: boolean;
  color?: string;
}) {
  return (
    <span className="inline-flex items-end justify-center gap-[2px] h-[14px] w-[14px]" aria-hidden>
      <span
        className={`w-[3px] h-full rounded-full eq-bar-1 ${playing ? '' : 'eq-paused'}`}
        style={{ backgroundColor: color }}
      />
      <span
        className={`w-[3px] h-full rounded-full eq-bar-2 ${playing ? '' : 'eq-paused'}`}
        style={{ backgroundColor: color }}
      />
      <span
        className={`w-[3px] h-full rounded-full eq-bar-3 ${playing ? '' : 'eq-paused'}`}
        style={{ backgroundColor: color }}
      />
    </span>
  );
}

export function ProfileButton({
  avatarUrl,
  isConnected,
  onClick,
}: {
  avatarUrl?: string;
  isConnected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Account and Spotify Settings"
      className="relative flex items-center justify-center w-[36px] h-[36px] rounded-full active:scale-95 transition-transform liquid-glass-circle cursor-pointer"
    >
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt="Profile"
          className="w-full h-full rounded-full object-cover"
        />
      ) : (
        <User size={18} className="text-[var(--accent)]" strokeWidth={2.1} />
      )}
      <span
        className={`absolute -bottom-0.5 -right-0.5 w-[10px] h-[10px] rounded-full border-2 border-[var(--bg-primary)] ${
          isConnected ? 'bg-[#1DB954]' : 'bg-[var(--accent)]'
        }`}
      />
    </button>
  );
}
