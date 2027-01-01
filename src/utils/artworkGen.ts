export interface ArtworkConfig {
  id: string;
  title: string;
  subtitle?: string;
  palette: [string, string, string];
  style?: 'orbs' | 'rings' | 'waves' | 'prism' | 'minimal' | 'editorial';
  aspect?: 'square' | 'tall';
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function createAlbumArtSvg(config: ArtworkConfig): string {
  const { id, title, palette, style = 'orbs', aspect = 'square' } = config;
  const [c1, c2, c3] = palette;
  const w = aspect === 'tall' ? 480 : 512;
  const h = aspect === 'tall' ? 640 : 512;
  const gid = `g_${id.replace(/[^a-zA-Z0-9]/g, '')}`;
  const safeTitle = escapeXml(title);

  let motif = '';
  if (style === 'rings') {
    motif = `
      <circle cx="${w * 0.5}" cy="${h * 0.48}" r="${w * 0.36}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2" />
      <circle cx="${w * 0.5}" cy="${h * 0.48}" r="${w * 0.26}" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="18" />
      <circle cx="${w * 0.5}" cy="${h * 0.48}" r="${w * 0.14}" fill="url(#${gid}_rad)" opacity="0.92" />
      <circle cx="${w * 0.5}" cy="${h * 0.48}" r="${w * 0.44}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" />
    `;
  } else if (style === 'waves') {
    motif = `
      <path d="M-20 ${h * 0.62} Q ${w * 0.28} ${h * 0.36} ${w * 0.55} ${h * 0.56} T ${w + 20} ${h * 0.4} L ${w + 20} ${h + 20} L -20 ${h + 20} Z" fill="${c2}" opacity="0.65" />
      <path d="M-20 ${h * 0.72} Q ${w * 0.35} ${h * 0.48} ${w * 0.65} ${h * 0.66} T ${w + 20} ${h * 0.54} L ${w + 20} ${h + 20} L -20 ${h + 20} Z" fill="rgba(255,255,255,0.16)" />
      <circle cx="${w * 0.72}" cy="${h * 0.28}" r="${w * 0.22}" fill="url(#${gid}_rad)" opacity="0.9" />
    `;
  } else if (style === 'prism') {
    motif = `
      <polygon points="${w * 0.5},${h * 0.14} ${w * 0.86},${h * 0.76} ${w * 0.14},${h * 0.76}" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.35)" stroke-width="2" />
      <polygon points="${w * 0.5},${h * 0.24} ${w * 0.76},${h * 0.72} ${w * 0.24},${h * 0.72}" fill="url(#${gid}_rad)" opacity="0.7" />
      <line x1="0" y1="${h * 0.48}" x2="${w}" y2="${h * 0.34}" stroke="rgba(255,255,255,0.35)" stroke-width="3" />
    `;
  } else if (style === 'minimal') {
    motif = `
      <rect x="${w * 0.16}" y="${h * 0.16}" width="${w * 0.68}" height="${h * 0.68}" rx="48" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.28)" stroke-width="1.5" />
      <circle cx="${w * 0.62}" cy="${h * 0.38}" r="${w * 0.2}" fill="${c3}" opacity="0.88" />
      <circle cx="${w * 0.38}" cy="${h * 0.62}" r="${w * 0.16}" fill="rgba(255,255,255,0.35)" />
    `;
  } else if (style === 'editorial') {
    const words = safeTitle.split(' ').slice(0, 2);
    const label = words
      .map(
        (word, idx) =>
          `<text x="${w * 0.08}" y="${h * 0.28 + idx * 54}" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-weight="800" font-size="52" letter-spacing="-1.8" fill="rgba(255,255,255,0.94)">${word}</text>`
      )
      .join('');
    motif = `
      <circle cx="${w * 0.78}" cy="${h * 0.24}" r="${w * 0.44}" fill="${c3}" opacity="0.55" filter="url(#${gid}_blur)" />
      <circle cx="${w * 0.18}" cy="${h * 0.66}" r="${w * 0.38}" fill="${c2}" opacity="0.6" filter="url(#${gid}_blur)" />
      <rect x="${w * 0.08}" y="${h * 0.48}" width="${w * 0.24}" height="4" rx="2" fill="rgba(255,255,255,0.45)" />
      ${label}
    `;
  } else {
    motif = `
      <circle cx="${w * 0.28}" cy="${h * 0.3}" r="${w * 0.34}" fill="${c2}" opacity="0.72" filter="url(#${gid}_blur)" />
      <circle cx="${w * 0.74}" cy="${h * 0.68}" r="${w * 0.38}" fill="${c3}" opacity="0.72" filter="url(#${gid}_blur)" />
      <circle cx="${w * 0.54}" cy="${h * 0.46}" r="${w * 0.18}" fill="rgba(255,255,255,0.22)" />
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="${gid}_bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}" />
      <stop offset="52%" stop-color="${c2}" />
      <stop offset="100%" stop-color="${c3}" />
    </linearGradient>
    <radialGradient id="${gid}_rad" cx="35%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.72" />
      <stop offset="60%" stop-color="${c3}" stop-opacity="0.5" />
      <stop offset="100%" stop-color="${c1}" stop-opacity="0.1" />
    </radialGradient>
    <filter id="${gid}_blur" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="36" />
    </filter>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${gid}_bg)" />
  ${motif}
  <rect width="${w}" height="${h}" fill="url(#${gid}_bg)" opacity="0.08" />
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Samples 3 vibrant dominant colors from an album artwork URL using an offscreen canvas.
 * Falls back gracefully when CORS blocks pixel access (or on SVG data URIs if needed).
 */
export async function extractPaletteFromImage(
  imageUrl: string,
  fallback: [string, string, string]
): Promise<[string, string, string]> {
  if (!imageUrl || imageUrl.startsWith('data:image/svg+xml')) {
    return fallback;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    const timer = window.setTimeout(() => resolve(fallback), 2000);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallback);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const sampleRegion = (x0: number, x1: number, y0: number, y1: number) => {
          let r = 0;
          let g = 0;
          let b = 0;
          let count = 0;
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
              const i = (y * size + x) * 4;
              r += data[i];
              g += data[i + 1];
              b += data[i + 2];
              count++;
            }
          }
          if (!count) return fallback[0];
          // Slightly deepen overly bright colors so white lyrics/controls stay crisp
          const avgR = r / count;
          const avgG = g / count;
          const avgB = b / count;
          const lum = 0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB;
          const scale = lum > 175 ? 0.68 : lum < 30 ? 1.35 : 0.92;
          return rgbToHex(avgR * scale, avgG * scale, avgB * scale);
        };

        const c1 = sampleRegion(0, 12, 0, 12);
        const c2 = sampleRegion(12, 24, 4, 18);
        const c3 = sampleRegion(4, 20, 12, 24);
        resolve([c1, c2, c3]);
      } catch {
        resolve(fallback);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(fallback);
    };

    img.src = imageUrl;
  });
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
