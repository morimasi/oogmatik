/**
 * bdmind — Tek Sayfa (1x A4) Etkinlik Yoğunluk Bütçesi
 *
 * Varsayılan soru sayısını A4 yoğunluğuna göre belirler.
 * maxItems tek sayfada rahat okunabilirlik için öneridir; kullanıcı tarafından
 * açıkça seçilen soru sayısı hiçbir zaman bu öneriyle sessizce kırpılmaz.
 */

export interface SinglePageBudget {
  defaultItems: number;
  /** Tek A4 sayfasında rahat okunabilirlik için önerilen sayı. */
  maxItems: number;
  maxSvgHeightPx?: number;
}

export const SINGLE_PAGE_ITEM_BUDGET: Record<string, SinglePageBudget> = {
  // Okuduğunu Anlama
  STORY_COMPREHENSION: { defaultItems: 4, maxItems: 5 },
  FIVE_W_ONE_H: { defaultItems: 4, maxItems: 5 },
  MISSING_PARTS: { defaultItems: 4, maxItems: 5 },
  LOGIC_ERROR_HUNTER: { defaultItems: 4, maxItems: 5 },
  STORY_ANALYSIS: { defaultItems: 4, maxItems: 5 },
  VISUAL_INTERPRETATION: { defaultItems: 4, maxItems: 5 },
  SENTENCE_5W1H: { defaultItems: 4, maxItems: 5 },
  INFOGRAPHIC_SHORT_ANSWER: { defaultItems: 4, maxItems: 5 },

  // Matematik & Mantık (2x2 grid = max 4 bulmaca)
  FUTOSHIKI: { defaultItems: 4, maxItems: 4 },
  KENDOKU: { defaultItems: 4, maxItems: 4 },
  ODD_EVEN_SUDOKU: { defaultItems: 4, maxItems: 4 },
  MAGIC_PYRAMID: { defaultItems: 4, maxItems: 4 },
  CAPSULE_GAME: { defaultItems: 4, maxItems: 4 },
  ALGORITHM_GENERATOR: { defaultItems: 4, maxItems: 4 },

  // Görsel & Mekansal
  VISUAL_ODD_ONE_OUT: { defaultItems: 6, maxItems: 8, maxSvgHeightPx: 420 },
  GRID_DRAWING: { defaultItems: 2, maxItems: 4, maxSvgHeightPx: 420 },
  SYMMETRY_DRAWING: { defaultItems: 2, maxItems: 4, maxSvgHeightPx: 420 },
  ABC_CONNECT: { defaultItems: 2, maxItems: 4, maxSvgHeightPx: 420 },
  FIND_THE_DIFFERENCE: { defaultItems: 2, maxItems: 4, maxSvgHeightPx: 420 },

  // Okuma & Dil / Sosyal & SpLD
  SEMANTIC_LINKER: { defaultItems: 6, maxItems: 8 },
  COLORFUL_SYLLABLE: { defaultItems: 6, maxItems: 8 },
  MAP_INSTRUCTION: { defaultItems: 4, maxItems: 6, maxSvgHeightPx: 420 },
  FAMILY_TREE_MATRIX: { defaultItems: 4, maxItems: 6, maxSvgHeightPx: 420 },
  PATTERN_COMPLETION: { defaultItems: 4, maxItems: 6 },
  ES_ANLAMLI_KELIMELER: { defaultItems: 6, maxItems: 8 },
};

const DEFAULT_FALLBACK_BUDGET: SinglePageBudget = { defaultItems: 6, maxItems: 8 };

/**
 * Bazı jeneratörler `itemCount` yerine kendi sayaç anahtarını okuyor
 * (ör. MISSING_PARTS → `blankCount`). Bütçe yalnızca `itemCount` yazarsa
 * bu jeneratörler varsayılan (ve A4'ü taşan) sayıda üretmeye devam eder.
 */
const ACTIVITY_COUNT_ALIASES: Record<string, string> = {
  MISSING_PARTS: 'blankCount',
  PATTERN_COMPLETION: 'puzzleCount',
  NUMBER_LOGIC_RIDDLES: 'puzzleCount',
  ES_ANLAMLI_KELIMELER: 'wordCount',
};

/** Seçeneklerde varsa bütçeyle birlikte güncellenecek sayaç anahtarları. */
const COUNT_KEYS = ['questionCount', 'count', 'blankCount', 'puzzleCount', 'wordCount'] as const;

/**
 * Verilen aktivite tipi ve opsiyonlar için A4 varsayılanlarını uygular.
 *
 * Açıkça belirtilen sayaçlar önceliklidir. maxItems yalnızca tek sayfalık
 * tasarım için öneridir ve kullanıcı ayarını değiştirmez.
 */
export function applySinglePageBudget<T extends Record<string, unknown>>(
  activityType: string,
  options: T
): T {
  const budget = SINGLE_PAGE_ITEM_BUDGET[activityType] ?? DEFAULT_FALLBACK_BUDGET;

  // Önce standart sayaç anahtarlarını kontrol et (itemCount, questionCount, count)
  // Aktivite özel sayaç anahtarlarını (alias'lar) da kontrol et
  const userProvidedCount = typeof options.itemCount === 'number'
    ? options.itemCount
    : typeof options.questionCount === 'number'
      ? options.questionCount
      : typeof options.count === 'number'
        ? options.count
        : undefined;

  // Kullanıcı activity-specific alias (puzzleCount, blankCount, wordCount gibi)
  // ile sayaç belirlediyseniz, bunu da priority olarak kabul et
  let aliasProvidedCount: number | undefined;
  if (typeof options.puzzleCount === 'number') {
    aliasProvidedCount = options.puzzleCount;
  } else if (typeof options.blankCount === 'number') {
    aliasProvidedCount = options.blankCount;
  } else if (typeof options.wordCount === 'number') {
    aliasProvidedCount = options.wordCount;
  }

  const explicitCount = userProvidedCount ?? aliasProvidedCount;
  const selectedCount =
    explicitCount ?? Math.min(budget.defaultItems, budget.maxItems);
  const count = Math.max(1, selectedCount);

  const result: Record<string, unknown> = {
    ...options,
    itemCount: count,
  };

  // Standart sayaç anahtarlarını da güncelle (seçilen değer ile)
  COUNT_KEYS.forEach((key) => {
    if (typeof options[key] === 'number') result[key] = count;
  });

  // Aktivite özel sayaç anahtarlarını da güncelle
  const primaryAlias = ACTIVITY_COUNT_ALIASES[activityType];
  if (primaryAlias) result[primaryAlias] = count;

  if (budget.maxSvgHeightPx) result.maxSvgHeightPx = budget.maxSvgHeightPx;

  return result as T;
}
