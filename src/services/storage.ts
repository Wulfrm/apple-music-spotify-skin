import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export const STORAGE_KEYS = {
  CLIENT_ID: 'spotify_client_id',
  TOKENS: 'spotify_tokens',
  PKCE_VERIFIER: 'spotify_pkce_verifier',
  PKCE_STATE: 'spotify_pkce_state',
  THEME: 'app_theme',
  RECENT_SEARCHES: 'recent_searches',
  HAPTICS: 'haptics_enabled',
  MINIMIZE_TABBAR: 'minimize_tabbar_enabled',
} as const;

export async function getStorageItem(key: string): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    const { value } = await Preferences.get({ key });
    return value;
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export async function setStorageItem(key: string, value: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.set({ key, value });
    return;
  }
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore quota errors
  }
}

export async function removeStorageItem(key: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Preferences.remove({ key });
    return;
  }
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export function getSyncItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setSyncItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}
