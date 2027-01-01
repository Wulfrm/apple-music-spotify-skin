import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { ThemeProvider } from './context/ThemeContext';
import { MusicProvider, useMusic } from './context/MusicContext';
import { LiquidTabBar } from './components/LiquidTabBar';
import { NowPlayingSheet } from './components/NowPlayingSheet';
import { DevicePickerModal } from './components/DevicePickerModal';
import { SettingsModal } from './components/SettingsModal';
import { HomeScreen } from './screens/HomeScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import { LibrarySubScreen } from './screens/LibrarySubScreen';
import { DetailScreen } from './screens/DetailScreen';
import { SearchScreen } from './screens/SearchScreen';
import { checkForOtaUpdate, initOtaUpdater } from './services/otaUpdater';
import type { AppRoute } from './types/music';

function MusicShell() {
  const [stack, setStack] = useState<AppRoute[]>([{ screen: 'home' }]);
  const { toastMessage, showToast, setScrollMinimized } = useMusic();
  const lastOtaCheckRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    initOtaUpdater();

    const runSilentCheck = async () => {
      if (!Capacitor.isNativePlatform()) return;
      const now = Date.now();
      if (now - lastOtaCheckRef.current < 120_000) return;
      lastOtaCheckRef.current = now;
      const status = await checkForOtaUpdate({ applyImmediately: false });
      if (!cancelled && status.state === 'ready') {
        showToast('Update ready — restarts on next open');
      }
    };

    const timer = window.setTimeout(runSilentCheck, 2000);

    let removeStateListener: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) runSilentCheck();
      }).then((handle) => {
        removeStateListener = () => handle.remove();
      });
    }

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      removeStateListener?.();
    };
  }, [showToast]);

  const route = stack[stack.length - 1];
  const rootScreen = stack[0]?.screen;
  const activeTab: 'home' | 'library' | 'search' =
    rootScreen === 'search'
      ? 'search'
      : rootScreen === 'library'
        ? 'library'
        : 'home';

  const handleNavigate = useCallback(
    (next: AppRoute) => {
      setScrollMinimized(false);
      setStack((prev) => [...prev, next]);
    },
    [setScrollMinimized]
  );

  const handleBack = useCallback(() => {
    setScrollMinimized(false);
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ screen: 'home' }]));
  }, [setScrollMinimized]);

  const handleSelectTab = useCallback(
    (tab: 'home' | 'library' | 'search') => {
      setScrollMinimized(false);
      setStack([{ screen: tab }]);
    },
    [setScrollMinimized]
  );

  const renderScreen = () => {
    switch (route.screen) {
      case 'home':
        return <HomeScreen onNavigate={handleNavigate} />;
      case 'library':
        return <LibraryScreen onNavigate={handleNavigate} />;
      case 'search':
        return <SearchScreen onNavigate={handleNavigate} />;
      case 'library-sub':
        return (
          <LibrarySubScreen
            section={route.section}
            onBack={handleBack}
            onNavigate={handleNavigate}
          />
        );
      case 'detail':
        return (
          <DetailScreen
            kind={route.kind}
            id={route.id}
            onBack={handleBack}
            onNavigate={handleNavigate}
          />
        );
    }
  };

  return (
    <div className="app-studio-outer">
      <div className="app-device-frame">
        {/* Active Screen */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${route.screen}-${'id' in route ? route.id : 'section' in route ? route.section : ''}`}
            initial={{ opacity: 0.92, scale: 0.992 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.92 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="h-full w-full"
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>

        {/* Floating Liquid Glass Mini-Player + Tab Bar + Detached Search Circle */}
        <LiquidTabBar route={route} activeTab={activeTab} onSelectTab={handleSelectTab} />

        {/* Full-Screen Now Playing Sheet */}
        <NowPlayingSheet onNavigate={handleNavigate} />

        {/* Spotify Connect / Device Picker Modal */}
        <DevicePickerModal />

        {/* Account & Settings Modal */}
        <SettingsModal />

        {/* Floating Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="absolute left-1/2 -translate-x-1/2 z-[60] liquid-glass-pill px-4 py-2 rounded-full text-[13px] font-semibold text-[var(--text-primary)] whitespace-nowrap max-w-[90%] truncate pointer-events-none"
              style={{ top: 'max(18px, var(--sat))' }}
            >
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MusicProvider>
        <MusicShell />
      </MusicProvider>
    </ThemeProvider>
  );
}
