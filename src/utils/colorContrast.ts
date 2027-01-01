/**
 * Renk okunabilirliği yardımcıları — özel blok arka planı seçildiğinde
 * yazı ve kenarlık renklerini otomatik uyumlar. Saf fonksiyonlar; DOM'a dokunmaz.
 */

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface SurfacePalette {
  /** Seçilen arka plan koyu mu? */
  isDark: boolean;
  primary: string;
  secondary: string;
  muted: string;
  border: string;
  /** Ana yazı renginin arka plana karşı kontrast oranı */
  contrast: number;
  /** WCAG AA (4.5:1) eşiğini geçiyor mu? */
  meetsAA: boolean;
}

const DARK_TEXT = '#0f172a';
const LIGHT_TEXT = '#f8fafc';

/** #abc, #aabbcc biçimini #aabbcc'ye çevirir; geçersizse null döner. */
export function normalizeHexColor(input: string | undefined | null): string | null {
  if (typeof input !== 'string') return null;
  const raw = input.trim();
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw)) return null;
  const body = raw.slice(1);
  if (body.length === 3) {
    return `#${body[0]}${body[0]}${body[1]}${body[1]}${body[2]}${body[2]}`.toUpperCase();
  }
  return `#${body}`.toUpperCase();
}

export function parseHexColor(input: string | undefined | null): RgbColor | null {
  const hex = normalizeHexColor(input);
  if (!hex) return null;
  const value = parseInt(hex.slice(1), 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

export function relativeLuminance(rgb: RgbColor): number {
  const toLinear = (channel: number): number => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const a = parseHexColor(hexA);
  const b = parseHexColor(hexB);
  if (!a || !b) return 1;
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * Verilen arka plan rengine göre okunabilir metin ve kenarlık paleti üretir.
 * Koyu zemin → açık metin, açık zemin → koyu metin seçilir.
 */
export function deriveSurfacePalette(bgHex: string | undefined | null): SurfacePalette | null {
  const bg = normalizeHexColor(bgHex);
  if (!bg) return null;

  const darkContrast = contrastRatio(bg, DARK_TEXT);
  const lightContrast = contrastRatio(bg, LIGHT_TEXT);
  const isDark = lightContrast > darkContrast;
  const contrast = Math.max(darkContrast, lightContrast);

  if (isDark) {
    return {
      isDark: true,
      primary: LIGHT_TEXT,
      secondary: '#d7dee8',
      muted: '#b6c2d1',
      border: 'rgba(255, 255, 255, 0.22)',
      contrast: Math.round(contrast * 100) / 100,
      meetsAA: contrast >= 4.5,
    };
  }

  return {
    isDark: false,
    primary: DARK_TEXT,
    secondary: '#334155',
    muted: '#526071',
    border: 'rgba(0, 0, 0, 0.16)',
    contrast: Math.round(contrast * 100) / 100,
    meetsAA: contrast >= 4.5,
  };
}
