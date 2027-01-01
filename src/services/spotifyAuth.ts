import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { getStorageItem, removeStorageItem, setStorageItem, STORAGE_KEYS } from './storage';

export const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-library-read',
  'user-library-modify',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-read-recently-played',
  'user-top-read',
  'user-follow-read',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
].join(' ');

export interface SpotifyTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // epoch ms
}

export function getRedirectUri(): string {
  if (Capacitor.isNativePlatform()) {
    return 'amspotify://callback';
  }
  return `${window.location.origin}/callback`;
}

export function getWebRedirectUriHint(): string {
  return 'http://127.0.0.1:5173/callback';
}

export function getNativeRedirectUriHint(): string {
  return 'amspotify://callback';
}

function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => chars[byte % chars.length]).join('');
}

async function sha256Base64Url(plain: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function sanitizeSpotifyClientId(raw: string): string {
  return raw.replace(/[\s\u200B-\u200D\uFEFF]+/g, '');
}

export function isValidSpotifyClientId(raw: string): boolean {
  return /^[a-f0-9]{32}$/i.test(sanitizeSpotifyClientId(raw));
}

export async function startSpotifyLogin(clientId: string): Promise<void> {
  const cleanedId = sanitizeSpotifyClientId(clientId);
  if (!cleanedId) {
    throw new Error('Please enter your Spotify Client ID first.');
  }
  if (!isValidSpotifyClientId(cleanedId)) {
    throw new Error(
      'Client ID must be a 32-character hex string from Spotify Developer Dashboard → Settings → Basic Information (not the Client Secret or an API key).'
    );
  }

  const codeVerifier = generateRandomString(64);
  const state = generateRandomString(16);
  const codeChallenge = await sha256Base64Url(codeVerifier);
  const redirectUri = getRedirectUri();

  await setStorageItem(STORAGE_KEYS.CLIENT_ID, cleanedId);
  await setStorageItem(STORAGE_KEYS.PKCE_VERIFIER, codeVerifier);
  await setStorageItem(STORAGE_KEYS.PKCE_STATE, state);

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: cleanedId,
    scope: SPOTIFY_SCOPES,
    redirect_uri: redirectUri,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    state,
  });

  const authUrl = `https://accounts.spotify.com/authorize?${params.toString()}`;

  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url: authUrl });
  } else {
    window.location.assign(authUrl);
  }
}

export async function handleAuthCallback(callbackUrl: string): Promise<SpotifyTokens | null> {
  let url: URL;
  try {
    url = new URL(callbackUrl);
  } catch {
    return null;
  }

  const error = url.searchParams.get('error');
  if (error) {
    throw new Error(`Spotify authorization denied: ${error}`);
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code) return null;

  const expectedState = await getStorageItem(STORAGE_KEYS.PKCE_STATE);
  const codeVerifier = await getStorageItem(STORAGE_KEYS.PKCE_VERIFIER);
  const clientId = await getStorageItem(STORAGE_KEYS.CLIENT_ID);

  if (!codeVerifier || !clientId) {
    throw new Error('Missing PKCE session data. Please try connecting again.');
  }
  if (expectedState && state && state !== expectedState) {
    throw new Error('OAuth state mismatch. Please try connecting again.');
  }

  const body = new URLSearchParams({
    client_id: clientId,
    grant_type: 'authorization_code',
    code,
    redirect_uri: getRedirectUri(),
    code_verifier: codeVerifier,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Token exchange failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  const tokens: SpotifyTokens = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token ?? '',
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  };

  await setStorageItem(STORAGE_KEYS.TOKENS, JSON.stringify(tokens));
  await removeStorageItem(STORAGE_KEYS.PKCE_VERIFIER);
  await removeStorageItem(STORAGE_KEYS.PKCE_STATE);

  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.close();
    } catch {
      // browser may already be closed
    }
  }

  return tokens;
}

export async function getStoredTokens(): Promise<SpotifyTokens | null> {
  const raw = await getStorageItem(STORAGE_KEYS.TOKENS);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SpotifyTokens;
  } catch {
    return null;
  }
}

export async function refreshSpotifyTokens(clientId: string, refreshToken: string): Promise<SpotifyTokens> {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error('Spotify session expired. Please reconnect.');
  }

  const json = await res.json();
  const tokens: SpotifyTokens = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token || refreshToken,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  };

  await setStorageItem(STORAGE_KEYS.TOKENS, JSON.stringify(tokens));
  return tokens;
}

export async function getValidAccessToken(clientId: string): Promise<string | null> {
  const tokens = await getStoredTokens();
  if (!tokens) return null;
  if (Date.now() < tokens.expiresAt - 60_000) {
    return tokens.accessToken;
  }
  if (!tokens.refreshToken) return null;
  const refreshed = await refreshSpotifyTokens(clientId, tokens.refreshToken);
  return refreshed.accessToken;
}

export async function clearSpotifySession(): Promise<void> {
  await removeStorageItem(STORAGE_KEYS.TOKENS);
  await removeStorageItem(STORAGE_KEYS.PKCE_VERIFIER);
  await removeStorageItem(STORAGE_KEYS.PKCE_STATE);
}
