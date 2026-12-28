import { GeneratorOptions } from '../../../types/core';
import { LetterConnectDataItem, LetterConnectMode, LetterConnectCategory, LetterConnectDifficulty } from './types';

function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const TURKISH_UPPER = Array.from('ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ');
const CONFUSABLE_PAIRS: Array<[string, string]> = [
  ['B', 'b'], ['D', 'd'], ['P', 'p'], ['M', 'm'], ['N', 'n'],
  ['S', 's'], ['Ş', 'ş'], ['C', 'c'], ['Ç', 'ç'], ['G', 'g'],
  ['Ğ', 'ğ'], ['U', 'u'], ['Ü', 'ü'], ['O', 'o'], ['Ö', 'ö'],
];
const VOWEL_PLUS_BASE: Array<[string, string]> = [
  ['A', 'a'], ['E', 'e'], ['I', 'ı'], ['İ', 'i'], ['O', 'o'],
  ['Ö', 'ö'], ['U', 'u'], ['Ü', 'ü'], ['K', 'k'], ['L', 'l'],
  ['M', 'm'], ['T', 't'],
];
const DIACRITICS: Array<[string, string]> = [
  ['Ç', 'ç'], ['Ğ', 'ğ'], ['İ', 'i'], ['I', 'ı'], ['Ö', 'ö'],
  ['Ş', 'ş'], ['Ü', 'ü'], ['C', 'c'], ['G', 'g'], ['O', 'o'],
  ['S', 's'], ['U', 'u'],
];
const SYLLABLES = ['BA', 'DA', 'KA', 'LA', 'MA', 'NA', 'SA', 'ŞA', 'TA', 'PA', 'RA', 'ÇA'];

export const generateOfflineLETTER_CONNECT = async (options: GeneratorOptions) => {
  const opts = options as Record<string, unknown>;
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = (options.difficulty as LetterConnectDifficulty) || 'Orta';
  const itemCount = Math.min(Math.max(Number(opts.itemCount || opts.count || 10), 6), 12);
  const activityMode = ((opts.activityMode || cp.activityMode) as LetterConnectMode) || 'standard';
  const category = (options.category as LetterConnectCategory) || 'genel';
  const matchType = String(cp.matchType || 'upper-lower');
  const letterPool = String(cp.letterPool || 'turkish');
  const includeTraceBox = cp.includeTraceBox !== undefined ? Boolean(cp.includeTraceBox) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  let pairs: Array<[string, string]>;
  if (matchType === 'syllable') {
    pairs = shuffle(SYLLABLES).slice(0, itemCount).map((s) => [s, s.toLocaleLowerCase('tr')]);
  } else {
    const source =
      letterPool === 'confusable'
        ? CONFUSABLE_PAIRS
        : letterPool === 'vowels'
        ? VOWEL_PLUS_BASE
        : letterPool === 'diacritics'
        ? DIACRITICS
        : TURKISH_UPPER.map((ch): [string, string] => [ch, ch.toLocaleLowerCase('tr')]);

    const picked = shuffle(source).slice(0, Math.min(itemCount, source.length));
    pairs = matchType === 'same-letter' ? picked.map(([, lo]) => [lo, lo]) : picked;
  }

  const rightShuffled = shuffle(pairs.map(([, r]) => r));
  const items: LetterConnectDataItem[] = pairs.map(([leftItem, expected], idx) => ({
    id: `item-${idx + 1}`,
    leftItem,
    rightItem: rightShuffled[idx],
    ...( { correctTarget: expected } as Record<string, unknown> ),
  }));

  const instruction =
    matchType === 'syllable'
      ? 'Soldaki büyük heceleri sağdaki küçük hece eşleriyle kaleminle çizgi çizerek birleştir.'
      : matchType === 'same-letter'
      ? 'Soldaki hedef harfi sağ sütundaki birebir aynısıyla çizgi çizerek eşleştir.'
      : 'Soldaki büyük harfleri sağ sütundaki küçük harf eşleriyle çizgi çizerek birleştir.';

  return {
    title: 'Harf Bağlama',
    instruction,
    pedagogicalNote:
      'Harf bağlama çalışması, disleksi desteği odaklı görsel ayırt etme, harf-biçim eşleştirme ve el-göz koordinasyonunu (ince motor) güçlendirir.',
    items,
    difficulty,
    activityMode,
    category,
    itemCount: items.length,
    matchType,
    letterPool,
    includeTraceBox,
    showAnswerKey,
    includeSelfEval,
    totalItems: items.length,
  };
};
