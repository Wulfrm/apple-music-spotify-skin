import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, ExternalLink, LogOut, RefreshCw, X } from './Icons';
import { useMusic } from '../context/MusicContext';
import { useTheme } from '../context/ThemeContext';
import {
  getNativeRedirectUriHint,
  getRedirectUri,
  getWebRedirectUriHint,
  isValidSpotifyClientId,
} from '../services/spotifyAuth';
import {
  APP_BUILD_VERSION,
  checkForOtaUpdate,
  getCurrentBundleVersion,
  type OtaStatus,
} from '../services/otaUpdater';
import type { ThemePreference } from '../types/music';

export function SettingsModal() {
  const {
    mode,
    clientId,
    setClientId,
    user,
    isConnecting,
    authError,
    clearAuthError,
    connectSpotify,
    disconnectSpotify,
    refreshLibrary,
    isSettingsOpen,
    setIsSettingsOpen,
    hapticsEnabled,
    setHapticsEnabled,
    minimizeTabBarEnabled,
    setMinimizeTabBarEnabled,
    showToast,
  } = useMusic();

  const { preference, setPreference } = useTheme();
  const [copiedUri, setCopiedUri] = useState<string | null>(null);
  const [otaStatus, setOtaStatus] = useState<OtaStatus>({
    state: 'idle',
    currentVersion: APP_BUILD_VERSION,
  });

  useEffect(() => {
    if (!isSettingsOpen) return;
    getCurrentBundleVersion().then((v) => {
      setOtaStatus((prev) => ({ ...prev, currentVersion: v }));
    });
  }, [isSettingsOpen]);

  const handleCheckUpdate = async () => {
    const result = await checkForOtaUpdate({
      applyImmediately: true,
      onStatus: (s) => setOtaStatus(s),
    });
    if (result.state === 'up-to-date') {
      showToast('Already on the latest version');
    } else if (result.state === 'error') {
      showToast(result.message || 'Update check failed');
    } else if (result.state === 'web') {
      showToast('OTA updates run on the Android APK');
    }
  };

  const webUri = getWebRedirectUriHint();
  const nativeUri = getNativeRedirectUriHint();
  const activeUri = getRedirectUri();
  const clientIdValid = isValidSpotifyClientId(clientId);

  const copyUri = async (uri: string) => {
    try {
      await navigator.clipboard.writeText(uri);
      setCopiedUri(uri);
      window.setTimeout(() => setCopiedUri(null), 1800);
      showToast('Copied redirect URI');
    } catch {
      showToast(uri);
    }
  };

  return (
    <AnimatePresence>
      {isSettingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setIsSettingsOpen(false)}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[88%] rounded-t-[30px] bg-[var(--bg-secondary)] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[var(--separator)] shrink-0">
              <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                Account &amp; Settings
              </h2>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                aria-label="Close settings"
                className="w-8 h-8 rounded-full bg-[var(--button-soft-bg)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="ios-scroll no-scrollbar px-5 py-4 space-y-5 pb-8">
              {/* Spotify Connection Card */}
              <section className="rounded-[20px] bg-[var(--bg-primary)] p-4 border border-[var(--separator)]">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-[16px] font-bold text-[var(--text-primary)]">
                      {mode === 'spotify' ? user?.displayName || 'Spotify Connected' : 'Demo Mode'}
                    </div>
                    <div className="text-[12.5px] text-[var(--text-secondary)]">
                      {mode === 'spotify'
                        ? `${user?.product === 'premium' ? 'Spotify Premium' : 'Spotify Free'} · Live Sync`
                        : 'Connect your Spotify Premium account'}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      mode === 'spotify'
                        ? 'bg-[#1DB954]/18 text-[#1DB954]'
                        : 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    }`}
                  >
                    {mode === 'spotify' ? 'CONNECTED' : 'PREVIEW'}
                  </span>
                </div>

                {mode === 'spotify' ? (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => refreshLibrary()}
                      className="flex-1 h-11 rounded-[12px] bg-[var(--button-soft-bg)] text-[var(--text-primary)] font-semibold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <RefreshCw size={15} />
                      Sync Library
                    </button>
                    <button
                      type="button"
                      onClick={() => disconnectSpotify()}
                      className="flex-1 h-11 rounded-[12px] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold text-[14.5px] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LogOut size={15} />
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                          Spotify Client ID
                        </label>
                        {clientId.length > 0 && (
                          <span
                            className={`text-[11px] font-semibold tabular-nums ${
                              clientIdValid ? 'text-[#1DB954]' : 'text-[var(--accent)]'
                            }`}
                          >
                            {clientIdValid
                              ? '32 / 32 hex chars ✓'
                              : `${clientId.length} / 32 hex chars`}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={clientId}
                        onChange={(e) => {
                          clearAuthError();
                          setClientId(e.target.value);
                        }}
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        placeholder="Paste your 32-character Client ID"
                        className="w-full h-11 px-3.5 rounded-[12px] bg-[var(--bg-secondary)] text-[14px] font-mono text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] placeholder:font-sans border border-[var(--separator)] outline-none focus:border-[#1DB954]"
                      />
                    </div>

                    {authError && (
                      <div className="text-[12.5px] text-[var(--accent)] bg-[var(--accent-soft)] rounded-[10px] px-3 py-2">
                        {authError}
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isConnecting}
                      onClick={() => connectSpotify(clientId)}
                      className="w-full h-11 rounded-[12px] bg-[#1DB954] text-black font-bold text-[15px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-60"
                    >
                      {isConnecting ? 'Opening Spotify…' : 'Connect with Spotify'}
                      <ExternalLink size={15} />
                    </button>

                    <div className="pt-2 border-t border-[var(--separator)] space-y-2">
                      <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                        In{' '}
                        <span className="font-semibold text-[var(--text-primary)]">
                          developer.spotify.com/dashboard
                        </span>{' '}
                        open your app → <span className="font-semibold text-[var(--text-primary)]">Settings</span>:
                        use the <span className="font-semibold text-[var(--text-primary)]">Client ID</span> under{' '}
                        <span className="font-semibold text-[var(--text-primary)]">Basic Information</span> (not Client Secret),
                        enable <span className="font-semibold text-[var(--text-primary)]">Web API</span>, click{' '}
                        <span className="font-semibold text-[var(--text-primary)]">Add</span> on each Redirect URI, and click{' '}
                        <span className="font-semibold text-[var(--text-primary)]">Save</span>.
                      </p>
                      {[
                        { label: 'Android APK', uri: nativeUri },
                        { label: 'Web Preview', uri: webUri },
                      ].map((item) => {
                        const isActiveUri = activeUri === item.uri;
                        return (
                          <button
                            key={item.uri}
                            type="button"
                            onClick={() => copyUri(item.uri)}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[var(--bg-secondary)] text-left cursor-pointer border ${
                              isActiveUri ? 'border-[#1DB954]/50' : 'border-transparent'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--text-tertiary)]">
                                  {item.label}
                                </span>
                                {isActiveUri && (
                                  <span className="text-[9.5px] font-bold uppercase tracking-[0.04em] px-1.5 py-0.5 rounded-full bg-[#1DB954]/18 text-[#1DB954]">
                                    ACTIVE
                                  </span>
                                )}
                              </div>
                              <div className="text-[12px] font-mono text-[var(--text-primary)] truncate">
                                {item.uri}
                              </div>
                            </div>
                            {copiedUri === item.uri ? (
                              <Check size={15} className="text-[#1DB954] shrink-0" />
                            ) : (
                              <Copy size={15} className="text-[var(--text-secondary)] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* Appearance Theme Switcher */}
              <section>
                <h3 className="text-[12.5px] font-semibold uppercase tracking-[0.04em] text-[var(--text-secondary)] mb-2 px-1">
                  Appearance
                </h3>
                <div className="p-1 rounded-[14px] bg-[var(--button-soft-bg)] flex gap-1">
                  {(['system', 'light', 'dark'] as ThemePreference[]).map((opt) => {
                    const active = preference === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPreference(opt)}
                        className={`flex-1 h-9 rounded-[11px] text-[14px] font-semibold capitalize cursor-pointer transition-all ${
                          active
                            ? 'bg-[var(--bg-primary)] text-[var(--text-primary)] shadow-sm'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {opt === 'system' ? 'Auto' : opt}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Experience Toggles */}
              <section className="rounded-[18px] bg-[var(--bg-primary)] border border-[var(--separator)] divide-y divide-[var(--separator)]">
                <ToggleRow
                  label="Scroll-to-Minimize Tab Bar"
                  description="Liquid Glass pill shrinks smoothly while scrolling"
                  value={minimizeTabBarEnabled}
                  onChange={setMinimizeTabBarEnabled}
                />
                <ToggleRow
                  label="Haptic Feedback"
                  description="Subtle tap feedback on Android devices"
                  value={hapticsEnabled}
                  onChange={setHapticsEnabled}
                />
              </section>

              {/* App Updates (OTA) */}
              <section className="rounded-[18px] bg-[var(--bg-primary)] p-4 border border-[var(--separator)] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[15.5px] font-semibold text-[var(--text-primary)]">
                      App Updates (OTA)
                    </div>
                    <div className="text-[12px] font-mono text-[var(--text-secondary)] truncate">
                      v{otaStatus.currentVersion}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-[0.04em] ${
                      otaStatus.state === 'ready'
                        ? 'bg-[#1DB954]/18 text-[#1DB954]'
                        : otaStatus.state === 'error'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'bg-[var(--button-soft-bg)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {otaStatus.state === 'checking'
                      ? 'Checking…'
                      : otaStatus.state === 'downloading'
                        ? 'Downloading…'
                        : otaStatus.state === 'ready'
                          ? 'Update ready'
                          : otaStatus.state === 'up-to-date'
                            ? 'Up to date'
                            : otaStatus.state === 'web'
                              ? 'Web preview'
                              : otaStatus.state === 'error'
                                ? 'Error'
                                : 'Auto OTA'}
                  </span>
                </div>
                {otaStatus.message && (
                  <p className="text-[12px] text-[var(--text-secondary)]">{otaStatus.message}</p>
                )}
                <button
                  type="button"
                  disabled={otaStatus.state === 'checking' || otaStatus.state === 'downloading'}
                  onClick={handleCheckUpdate}
                  className="w-full h-10 rounded-[12px] bg-[var(--button-soft-bg)] active:bg-[var(--button-soft-bg-active)] text-[var(--text-primary)] font-semibold text-[14px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw
                    size={14}
                    className={
                      otaStatus.state === 'checking' || otaStatus.state === 'downloading'
                        ? 'animate-spin'
                        : ''
                    }
                  />
                  Check &amp; Install Update
                </button>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ToggleRow({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="w-full flex items-center justify-between gap-4 px-4 py-3.5 text-left cursor-pointer"
    >
      <div>
        <div className="text-[15.5px] font-medium text-[var(--text-primary)]">{label}</div>
        <div className="text-[12.5px] text-[var(--text-secondary)]">{description}</div>
      </div>
      <div
        className={`w-[50px] h-[30px] rounded-full p-[2px] transition-colors shrink-0 ${
          value ? 'bg-[var(--accent)]' : 'bg-[var(--button-soft-bg-active)]'
        }`}
      >
        <div
          className={`w-[26px] h-[26px] rounded-full bg-white shadow-sm transition-transform ${
            value ? 'translate-x-[20px]' : 'translate-x-0'
          }`}
        />
      </div>
    </button>
  );
}
