import { AnimatePresence, motion } from 'framer-motion';
import { Check, Laptop, RefreshCw, Smartphone, Speaker, Tv, X } from './Icons';
import { useMusic } from '../context/MusicContext';
import type { SpotifyDevice } from '../types/music';

function DeviceIcon({ type, active }: { type: SpotifyDevice['type']; active: boolean }) {
  const cls = active ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]';
  if (type === 'Computer') return <Laptop size={22} className={cls} />;
  if (type === 'Speaker') return <Speaker size={22} className={cls} />;
  if (type === 'TV') return <Tv size={22} className={cls} />;
  return <Smartphone size={22} className={cls} />;
}

export function DevicePickerModal() {
  const {
    mode,
    devices,
    isDevicePickerOpen,
    setIsDevicePickerOpen,
    selectDevice,
    refreshDevices,
  } = useMusic();

  return (
    <AnimatePresence>
      {isDevicePickerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end justify-center p-3"
          onClick={() => setIsDevicePickerOpen(false)}
        >
          <motion.div
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.6 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-glass-dock w-full rounded-[28px] p-5 pb-6"
            style={{ background: 'var(--glass-bg-strong)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  Speakers &amp; TVs
                </h3>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  {mode === 'spotify' ? 'Spotify Connect devices' : 'Demo playback outputs'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {mode === 'spotify' && (
                  <button
                    type="button"
                    onClick={() => refreshDevices()}
                    aria-label="Refresh devices"
                    className="w-8 h-8 rounded-full bg-[var(--button-soft-bg)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer active:scale-90 transition-transform"
                  >
                    <RefreshCw size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsDevicePickerOpen(false)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full bg-[var(--button-soft-bg)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {devices.length === 0 ? (
              <div className="py-8 text-center text-[14px] text-[var(--text-secondary)]">
                No active Spotify Connect devices found. Open the Spotify app on your phone and
                tap refresh.
              </div>
            ) : (
              <div className="space-y-1.5">
                {devices.map((dev) => (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => selectDevice(dev.id)}
                    className={`w-full flex items-center gap-3.5 p-3 rounded-[16px] text-left cursor-pointer transition-colors ${
                      dev.isActive
                        ? 'bg-[var(--accent-soft)]'
                        : 'hover:bg-[var(--button-soft-bg)] active:bg-[var(--button-soft-bg-active)]'
                    }`}
                  >
                    <DeviceIcon type={dev.type} active={dev.isActive} />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[15.5px] font-semibold truncate ${
                          dev.isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {dev.name}
                      </div>
                      <div className="text-[12px] text-[var(--text-secondary)]">{dev.type}</div>
                    </div>
                    {dev.isActive && <Check size={18} className="text-[var(--accent)] shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
