import type { HybridObjectSpec } from '../../components/hybrid-editor/types/editor.types';

/**
 * PDF dışa aktarma karar katmanı — **saf fonksiyonlar**.
 *
 * Vektör PDF üretimi tarayıcı gerektirir; karar mantığı ise jsdom'da test
 * edilebilir olsun diye burada ayrı tutulur:
 * - `generator-bg` (raster arka plan) varsa sayfa raster yakalanır (birebir
 *   görünüm korunur).
 * - Aksi halde Fabric `toSVG()` çıktısı `svg2pdf.js` ile vektörel basılır;
 *   metin ve şekiller sınırsız büyütülebilir, dosya küçük kalır.
 */

export type PageExportMode = 'vector' | 'raster';

const isRasterBackground = (object: HybridObjectSpec): boolean =>
  object.hxOrigin === 'generator-bg';

/** Sayfanın hangi yolla basılacağını söyler. */
export const decidePageExportMode = (
  objects: readonly HybridObjectSpec[],
  options?: { hasRichText?: boolean; hasBackgroundPattern?: boolean }
): PageExportMode => {
  if (options?.hasRichText || options?.hasBackgroundPattern) return 'raster';
  return objects.some(isRasterBackground) ? 'raster' : 'vector';
};

export interface ExportPlanEntry {
  index: number;
  mode: PageExportMode;
  /** Sayfa için vektör kaynağı (Fabric toSVG) var mı? */
  hasVectorSource: boolean;
  /** Sayfa için raster yakalama fonksiyonu var mı? */
  hasRasterSource: boolean;
}

export const buildExportPlan = (
  pages: ReadonlyArray<{
    objects: readonly HybridObjectSpec[];
    svg?: string | null;
    captureRaster?: unknown;
    hasRichText?: boolean;
    hasBackgroundPattern?: boolean;
  }>
): ExportPlanEntry[] =>
  pages.map((page, index) => ({
    index,
    mode: decidePageExportMode(page.objects, {
      hasRichText: page.hasRichText,
      hasBackgroundPattern: page.hasBackgroundPattern,
    }),
    hasVectorSource: typeof page.svg === 'string' && page.svg.trim().length > 0,
    hasRasterSource: typeof page.captureRaster === 'function',
  }));

/** PDF metadata alanlarını satır sonu/kontrol karakterlerinden ve açılıştan arındırır. */
export const sanitizePdfMetadata = (value: unknown, fallback = 'Hibrit Belge'): string => {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]+/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned ? cleaned.slice(0, 120) : fallback;
};

/** Dosya adı güvenliği — işletim sistemi yasaklı karakterleri tireye çevirir. */
export const safePdfFileName = (value: string, fallback = 'hibrit-belge'): string => {
  const cleaned = sanitizePdfMetadata(value, fallback)
    .replace(/[\\/:*?"|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return (cleaned || fallback).slice(0, 90);
};
