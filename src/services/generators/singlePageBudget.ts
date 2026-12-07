/**
 * bdmind — Tek Sayfa (1x A4) Etkinlik Yoğunluk Bütçesi
 *
 * Varsayılan üretimde tüm global etkinliklerin tek bir A4 sayfasına
 * (~732px x 1010px net alan) sığmasını garanti eder.
 * Kullanıcı `worksheetCount > 1` seçtiğinde her sayfa yine bu bütçeye uyar.
 */

export interface SinglePageBudget {
  defaultItems: number;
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
 * Verilen aktivite tipi ve opsiyonlar için tek A4 bütçesini uygular.
 */
export function applySinglePageBudget<T extends Record<string, unknown>>(
  activityType: string,
  options: T
): T {
  const budget = SINGLE_PAGE_ITEM_BUDGET[activityType] ?? DEFAULT_FALLBACK_BUDGET;

  // Önce standart sayaç anahtarlarını kontrol et (itemCount, questionCount, count)
  let rawCount: number;
  if (typeof options.itemCount === 'number') {
    rawCount = options.itemCount;
  } else if (typeof options.questionCount === 'number') {
    rawCount = options.questionCount;
  } else if (typeof options.count === 'number') {
    rawCount = options.count;
  } else {
    // Aktivite özel sayaç anahtarını kontrol et (puzzleCount, blankCount, wordCount)
    const activitySpecificKey = ACTIVITY_COUNT_ALIASES[activityType];
    if (activitySpecificKey && typeof options[activitySpecificKey] === 'number') {
      rawCount = options[activitySpecificKey];
    } else {
      rawCount = budget.defaultItems;
    }
  }

  const clampedCount = Math.max(1, Math.min(rawCount, budget.maxItems));

  const result: Record<string, unknown> = {
    ...options,
    itemCount: clampedCount,
  };

  // Standart sayaç anahtarlarını da güncelle
  COUNT_KEYS.forEach((key) => {
    if (typeof options[key] === 'number') result[key] = clampedCount;
  });

  // Aktivite özel sayaç değerini de koru
  const primaryAlias = ACTIVITY_COUNT_ALIASES[activityType];
  if (primaryAlias) result[primaryAlias] = clampedCount;

  if (budget.maxSvgHeightPx) result.maxSvgHeightPx = budget.maxSvgHeightPx;

  return result as T;
}
