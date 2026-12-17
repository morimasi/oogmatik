import type { HybridGeneratorStrategy } from '../../components/hybrid-editor/types/editor.types';
import { normalizeSheet, type NormalizedSheet } from './normalizeWorksheet';

/**
 * Strateji kayıt defteri — etkinlik türünü dönüştürme yoluna eşler.
 *
 * Öncelik sırası **veriye** dayanır (tür adına değil), çünkü AI/offline
 * jeneratörler aynı tür için farklı şekiller üretebiliyor:
 *   1. Noktalı yazı verisi  → `tracing` (opentype glif yolu + kılavuz)
 *   2. Matematik görseli    → `math-visual` (d3-shape/visx şekilleri)
 *   3. Grafik/SVG varsa     → `svg` (vektör katmanı)
 *   4. Izgara varsa         → `grid` (hücre hücre düzenlenebilir)
 *   5. Madde/soru varsa     → `cards`
 *   6. Paragraf varsa       → `text`
 *   7. Hiçbiri yoksa        → `cards` (açıklayıcı yer tutucu; asla boş sayfa yok)
 */

/** Jeneratörün üretim yolu — `HybridGeneratorStrategy` ile aynı küme. */
export type ExtendedHybridKind = HybridGeneratorStrategy;

/** Adından ızgara olduğu kesin türler (veri boş gelse bile grid denemesi yapılır). */
const GRID_TYPE_HINTS = new Set([
  'FUTOSHIKI',
  'KENDOKU',
  'ODD_EVEN_SUDOKU',
  'READING_SUDOKU',
  'ABC_CONNECT',
  'MAGIC_PYRAMID',
  'WORD_SEARCH',
  'HIDDEN_PASSWORD_GRID',
  'CROSSWORD',
  'SPATIAL_GRID',
  'FIND_LETTER_PAIR',
  'LETTER_GRID_TEST',
  'BURDON_TEST',
  'NUMBER_SEARCH',
  'CHAOTIC_NUMBER_SEARCH',
  'GRID_DRAWING',
  'SYMMETRY_DRAWING',
  'LOGIC_GRID_PUZZLE',
  'QUEUE_ORDERING',
  'CLASSIFICATION',
]);

/** Adından grafik/vektör olduğu kesin türler. */
const VECTOR_TYPE_HINTS = new Set([
  'INFOGRAPHIC_CONCEPT_MAP',
  'CONCEPT_MAP',
  'GRAPHIC_READING',
  'CHART_READING',
  'DATA_ANALYSIS',
  'MAP_READING',
]);

/** Adından noktalı yazı olduğu kesin türler. */
const TRACING_TYPE_HINTS = new Set([
  'HANDWRITING_PRACTICE',
  'LETTER_CONNECT',
  'HARF_BAGLAMA',
  'DYSLEXIA_WORD_RECOGNITION',
  'SPELLING_PRACTICE',
  'WORD_TRACING',
  'CURSIVE_WRITING',
  'YAZI_CALISMASI',
]);

/** Adından matematik görseli olduğu kesin türler. */
const MATH_VISUAL_TYPE_HINTS = new Set([
  'FRACTION_VISUAL',
  'KESIR_GORSEL',
  'SYMMETRY_DRAWING',
  'PATTERN_COMPLETION',
  'ORUNTU_TAMAMLAMA',
  'ANGLE_MEASUREMENT',
  'BAR_MODEL',
  'MODEL_MATEMATIK',
]);

export const resolveStrategy = (
  activityType: string,
  page: unknown
): { strategy: HybridGeneratorStrategy; sheet: NormalizedSheet } => {
  const sheet = normalizeSheet(page);
  if (sheet.tracingItems.length > 0) return { strategy: 'tracing', sheet };
  if (sheet.mazes.length > 0 || sheet.wordSearchSources.length > 0 || sheet.crosswordSources.length > 0) {
    return { strategy: 'grid', sheet };
  }
  if (sheet.geometryTasks.length > 0) return { strategy: 'math-visual', sheet };
  if (sheet.qrCodes.length > 0) return { strategy: 'svg', sheet };
  if (sheet.syllableTexts.length > 0) return { strategy: 'text', sheet };
  if (sheet.mathVisuals.length > 0) return { strategy: 'math-visual', sheet };
  if (sheet.svgs.length > 0 || sheet.images.length > 0 || sheet.charts.length > 0) {
    return { strategy: 'svg', sheet };
  }
  if (sheet.grids.length > 0) return { strategy: 'grid', sheet };
  if (sheet.items.length > 0) return { strategy: 'cards', sheet };
  if (sheet.tables.length > 0) return { strategy: 'grid', sheet };
  if (sheet.paragraphs.length > 0) return { strategy: 'text', sheet };
  // Yalnız başlık/yönerge varsa da akış metni en doğru yoldur (boş sayfa değil).
  if (sheet.title || sheet.instruction) return { strategy: 'text', sheet };

  const upper = activityType.toUpperCase();
  if (TRACING_TYPE_HINTS.has(upper)) return { strategy: 'tracing', sheet };
  if (MATH_VISUAL_TYPE_HINTS.has(upper)) return { strategy: 'math-visual', sheet };
  if (VECTOR_TYPE_HINTS.has(upper) || upper.startsWith('INFOGRAPHIC_')) {
    return { strategy: 'svg', sheet };
  }
  if (GRID_TYPE_HINTS.has(upper)) return { strategy: 'grid', sheet };
  return { strategy: 'cards', sheet };
};

/** Bir sayfa için hangi stratejilerin gerçekten içerik ürettiğini raporlar. */
export const describeStrategy = (strategy: HybridGeneratorStrategy): string => {
  switch (strategy) {
    case 'grid':
      return 'Izgara / matris — her hücre ayrı düzenlenebilir';
    case 'cards':
      return 'Kart / soru-cevap — taşınabilir kartlar';
    case 'text':
      return 'Akış metni — paragraf ve yönerge';
    case 'svg':
      return 'Vektör / grafik — taşınabilir görsel katman';
    case 'raster':
      return 'Raster arka plan — birebir görünüm, vektör üstü düzenlenebilir';
    case 'tracing':
      return 'Noktalı yazı — gerçek glif yolu ve 4 çizgili kılavuz';
    case 'math-visual':
      return 'Matematik görseli — kesir, simetri, örüntü ve açı';
    default:
      return 'Karma katman';
  }
};
