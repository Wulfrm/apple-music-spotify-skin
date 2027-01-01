import { InfinityIcon, Repeat, Repeat1, Shuffle } from './Icons';
import { useMusic } from '../context/MusicContext';
import { formatDuration } from '../utils/artworkGen';

export function QueuePanel() {
  const {
    queue,
    shuffle,
    repeat,
    autoplay,
    toggleShuffle,
    cycleRepeat,
    toggleAutoplay,
    playTrack,
  } = useMusic();

  return (
    <div className="flex-1 flex flex-col min-h-0 px-6 pt-3">
      {/* Control Pills Row */}
      <div className="flex items-center gap-2.5 mb-4">
        <button
          type="button"
          onClick={() => toggleShuffle()}
          className={`flex-1 h-10 rounded-[12px] flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer transition-all active:scale-95 ${
            shuffle ? 'liquid-glass-np-active' : 'liquid-glass-np text-white'
          }`}
        >
          <Shuffle size={16} />
          Shuffle
        </button>
        <button
          type="button"
          onClick={() => cycleRepeat()}
          className={`flex-1 h-10 rounded-[12px] flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer transition-all active:scale-95 ${
            repeat !== 'off' ? 'liquid-glass-np-active' : 'liquid-glass-np text-white'
          }`}
        >
          {repeat === 'track' ? <Repeat1 size={16} /> : <Repeat size={16} />}
          {repeat === 'track' ? 'One' : repeat === 'context' ? 'All' : 'Repeat'}
        </button>
        <button
          type="button"
          onClick={() => toggleAutoplay()}
          className={`flex-1 h-10 rounded-[12px] flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer transition-all active:scale-95 ${
            autoplay ? 'liquid-glass-np-active' : 'liquid-glass-np text-white'
          }`}
        >
          <InfinityIcon size={16} />
          Auto
        </button>
      </div>

      <div className="flex items-center justify-between mb-2">
        <h3 className="text-[16px] font-bold text-white tracking-[-0.015em]">Playing Next</h3>
        <span className="text-[12.5px] text-white/60">
          {queue.length} {queue.length === 1 ? 'song' : 'songs'}
        </span>
      </div>

      <div className="flex-1 ios-scroll no-scrollbar -mx-2 px-2 pb-4">
        {queue.length === 0 ? (
          <div className="py-12 text-center text-white/60 text-[14.5px]">
            Queue is empty. Play an album or playlist to fill it up.
          </div>
        ) : (
          queue.map((track, idx) => (
            <button
              key={`${track.id}-${idx}`}
              type="button"
              onClick={() => playTrack(track, queue)}
              className="w-full flex items-center gap-3 py-2.5 border-b border-white/10 text-left cursor-pointer active:opacity-65 transition-opacity"
            >
              <img
                src={track.artworkUrl}
                alt={track.album}
                className="w-11 h-11 rounded-[8px] object-cover shrink-0 shadow-sm"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-semibold text-white truncate">{track.title}</div>
                <div className="text-[13px] text-white/65 truncate">{track.artist}</div>
              </div>
              <span className="text-[12.5px] text-white/50 tabular-nums shrink-0">
                {formatDuration(track.durationMs)}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
