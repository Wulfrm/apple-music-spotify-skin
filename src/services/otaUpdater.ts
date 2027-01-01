import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const OTA_MANIFEST_URL =
  'https://wulfrm.github.io/apple-music-spotify-skin/ota/version.json';

export const APP_BUILD_VERSION =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0-local';

export interface OtaManifest {
  version: string;
  commit: string;
  url: string;
  builtAt: string;
}

export interface OtaStatus {
  state: 'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date' | 'error' | 'web';
  currentVersion: string;
  availableVersion?: string;
  message?: string;
}

let stagedBundleId: string | null = null;

export async function initOtaUpdater(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // ignore on unsupported environments
  }
}

export async function getCurrentBundleVersion(): Promise<string> {
  if (!Capacitor.isNativePlatform()) return APP_BUILD_VERSION;
  try {
    const info = await CapacitorUpdater.current();
    const version = info?.bundle?.version;
    if (version && version !== 'builtin') {
      return version;
    }
  } catch {
    // fall back to build-time version
  }
  return APP_BUILD_VERSION;
}

export async function applyStagedUpdate(): Promise<void> {
  if (!Capacitor.isNativePlatform() || !stagedBundleId) return;
  await CapacitorUpdater.set({ id: stagedBundleId });
}

export async function checkForOtaUpdate(opts?: {
  applyImmediately?: boolean;
  onStatus?: (status: OtaStatus) => void;
}): Promise<OtaStatus> {
  const currentVersion = await getCurrentBundleVersion();

  if (!Capacitor.isNativePlatform()) {
    const webStatus: OtaStatus = {
      state: 'web',
      currentVersion,
      message: 'Updates auto-apply inside the Android APK.',
    };
    opts?.onStatus?.(webStatus);
    return webStatus;
  }

  const checkingStatus: OtaStatus = {
    state: 'checking',
    currentVersion,
    message: 'Checking for updates…',
  };
  opts?.onStatus?.(checkingStatus);

  try {
    const res = await fetch(`${OTA_MANIFEST_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`Update server returned ${res.status}`);
    }
    const manifest = (await res.json()) as OtaManifest;
    if (!manifest?.version || !manifest?.url) {
      throw new Error('Invalid update manifest');
    }

    if (manifest.version === currentVersion) {
      const upToDate: OtaStatus = {
        state: 'up-to-date',
        currentVersion,
        message: 'You are on the latest version.',
      };
      opts?.onStatus?.(upToDate);
      return upToDate;
    }

    opts?.onStatus?.({
      state: 'downloading',
      currentVersion,
      availableVersion: manifest.version,
      message: `Downloading ${manifest.version}…`,
    });

    const bundle = await CapacitorUpdater.download({
      url: manifest.url,
      version: manifest.version,
    });
    stagedBundleId = bundle.id;

    if (opts?.applyImmediately) {
      await CapacitorUpdater.set({ id: bundle.id });
    } else {
      await CapacitorUpdater.next({ id: bundle.id });
    }

    const readyStatus: OtaStatus = {
      state: 'ready',
      currentVersion,
      availableVersion: manifest.version,
      message: `Version ${manifest.version} ready — restart to apply.`,
    };
    opts?.onStatus?.(readyStatus);
    return readyStatus;
  } catch (err) {
    const errStatus: OtaStatus = {
      state: 'error',
      currentVersion,
      message: err instanceof Error ? err.message : 'Unable to check for updates.',
    };
    opts?.onStatus?.(errStatus);
    return errStatus;
  }
}
