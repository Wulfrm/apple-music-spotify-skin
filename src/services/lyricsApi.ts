import type { LyricLine, Track } from '../types/music';

function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const regex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]\s*(.*)/;

  for (const raw of lrc.split('\n')) {
    const match = raw.match(regex);
    if (!match) continue;
    const mins = parseInt(match[1], 10);
    const secs = parseInt(match[2], 10);
    const frac = match[3] ? parseInt(match[3].padEnd(3, '0'), 10) : 0;
    const text = match[4].trim();
    if (!text) continue;
    lines.push({
      timeMs: mins * 60_000 + secs * 1000 + frac,
      text,
    });
  }

  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

function parsePlainLyrics(plain: string, durationMs: number): LyricLine[] {
  const rows = plain
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean);
  if (!rows.length) return [];
  const step = Math.max(2500, Math.floor((durationMs || 180000) / Math.max(rows.length, 1)));
  return rows.map((text, idx) => ({ timeMs: idx * step, text }));
}

export async function fetchSyncedLyrics(track: Track): Promise<LyricLine[]> {
  if (track.demoLyrics?.length) {
    return track.demoLyrics;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 4500);

  try {
    const params = new URLSearchParams({
      artist_name: track.artist.split(',')[0].trim(),
      track_name: track.title,
    });
    if (track.durationMs > 0) {
      params.set('duration', String(Math.round(track.durationMs / 1000)));
    }

    const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (!res.ok) return [];
    const data = await res.json();
    if (data?.syncedLyrics) {
      const parsed = parseLrc(data.syncedLyrics);
      if (parsed.length) return parsed;
    }
    if (data?.plainLyrics) {
      return parsePlainLyrics(data.plainLyrics, track.durationMs);
    }
    return [];
  } catch {
    window.clearTimeout(timeout);
    return [];
  }
}
