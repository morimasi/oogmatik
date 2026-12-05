import type { HybridGeneratorStrategy } from '../../components/hybrid-editor/types/editor.types';
import { normalizeSheet, type NormalizedSheet } from './normalizeWorksheet';

/**
 * Strateji kayıt defteri — etkinlik türünü dönüştürme yoluna eşler.
 *
 * Öncelik sırası veriye dayanır (tür adına değil), çünkü AI/offline jeneratörler
 * aynı tür için farklı şekiller üretebiliyor:
 *   1. Grafik/SVG varsa → `svg` (vektör katmanı)
 *   2. Izgara varsa     → `grid` (hücre hücre düzenlenebilir)
 *   3. Madde/soru varsa → `cards`
 *   4. Paragraf varsa   → `text`
 *   5. Hiçbiri yoksa    → `cards` (açıklayıcı yer tutucu; asla boş sayfa yok)
 */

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

export const resolveStrategy = (
  activityType: string,
  page: unknown
): { strategy: HybridGeneratorStrategy; sheet: NormalizedSheet } => {
  const sheet = normalizeSheet(page);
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
    default:
      return 'Karma katman';
  }
};
