import { BG_PRESETS, BUILTIN_WALLS } from './constants';
import type { LocalWallHistoryItem, ThemeMode } from './types';

export const WALL_HISTORY_KEY = 'ph_wall_history_v1';
export const MAX_WALL_HISTORY = 8;
export const ONE_HOUR_MS = 60 * 60 * 1000;

export function applyDynamicHue(hue: number) {
  document.documentElement.style.setProperty('--m3-hue', String(hue));
}

export function applySurfacePreset(presetId: string, themeMode: ThemeMode, imageHue?: number) {
  const root = document.documentElement.style;
  const preset = BG_PRESETS.find((p) => p.id === presetId);

  if (themeMode === 'light' || !preset || !preset.surfaces) {
    root.removeProperty('--m3-surface');
    root.removeProperty('--m3-surface-low');
    root.removeProperty('--m3-surface-mid');
    root.removeProperty('--m3-surface-high');
    if (presetId === 'auto' && typeof imageHue === 'number') {
      applyDynamicHue(imageHue);
    } else if (preset) {
      applyDynamicHue(preset.hue);
    }
    return;
  }

  const [s0, s1, s2, s3] = preset.surfaces;
  root.setProperty('--m3-surface', s0);
  root.setProperty('--m3-surface-low', s1);
  root.setProperty('--m3-surface-mid', s2);
  root.setProperty('--m3-surface-high', s3);
  applyDynamicHue(preset.hue);
}

export function extractHueFromImage(img: HTMLImageElement): number {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 222;
  ctx.drawImage(img, 0, 0, 32, 32);
  const d = ctx.getImageData(0, 0, 32, 32).data;
  let rS = 0;
  let gS = 0;
  let bS = 0;
  let cnt = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 18) {
      rS += d[i];
      gS += d[i + 1];
      bS += d[i + 2];
      cnt++;
    }
  }
  if (!cnt) return 222;
  const r = rS / cnt / 255;
  const g = gS / cnt / 255;
  const b = bS / cnt / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const diff = max - min;
  if (diff <= 0) return 222;
  const raw =
    max === r
      ? (g - b) / diff + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / diff + 2
        : (r - g) / diff + 4;
  return Math.round(raw * 60);
}

export function createCoverThumb(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  quality: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const iw = Math.max(1, img.naturalWidth || img.width);
  const ih = Math.max(1, img.naturalHeight || img.height);
  const scale = Math.max(targetW / iw, targetH / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
  return canvas.toDataURL('image/jpeg', quality);
}

export function renderGradientDataUrl(
  w: number,
  h: number,
  c1: string,
  c2: string,
  c3: string
): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, c1);
  g.addColorStop(0.55, c2);
  g.addColorStop(1, c3);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.arc(w * 0.75, h * 0.32, h * 0.34, 0, Math.PI * 2);
  ctx.fill();
  return c.toDataURL('image/png');
}

export function buildBuiltinWallThumbs() {
  return BUILTIN_WALLS.map((w) => ({
    ...w,
    thumb: renderGradientDataUrl(320, 200, w.c1, w.c2, w.c3),
  }));
}

export function loadWallHistory(): LocalWallHistoryItem[] {
  try {
    const raw = localStorage.getItem(WALL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x) => x && typeof x.path === 'string' && typeof x.thumb === 'string')
      : [];
  } catch {
    return [];
  }
}

export function persistWallHistory(items: LocalWallHistoryItem[]) {
  try {
    localStorage.setItem(WALL_HISTORY_KEY, JSON.stringify(items.slice(0, MAX_WALL_HISTORY)));
  } catch {
    // Ignore storage quota issues
  }
}

export function codeToKeyLabel(code: string): string | null {
  if (/^F([1-9]|1[0-2])$/.test(code)) return code;
  if (/^Key([A-Z])$/.test(code)) return code.slice(3);
  if (/^Digit([0-9])$/.test(code)) return code.slice(5);
  if (['Home', 'End', 'Insert', 'Delete', 'PageUp', 'PageDown', 'Pause', 'Space'].includes(code)) {
    return code;
  }
  return null;
}

export function formatClock(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}
