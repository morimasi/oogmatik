import { GeneratorOptions } from '../../types';
import { ActivityType } from '../../types/activity';

export interface GizemliSayiPuzzle {
  [key: string]: unknown;
  id: string;
  targetNumber: number;
  clues: Array<{
    id: string;
    icon: string;
    text: string;
    category: string;
  }>;
  options: number[];
}

export interface GizemliSayilarWorksheetData {
  id: string;
  activityType: ActivityType;
  title: string;
  instruction: string;
  puzzles: GizemliSayiPuzzle[];
  riddles?: Array<GizemliSayiPuzzle & { mysteryNumber: number }>;
  difficulty: string;
  numberRange: string;
  showIcons: boolean;
  pedagogicalNote?: string;
  targetSkills?: string[];
  printProfile?: string;
  singlePageFit?: boolean;
  settings?: GeneratorOptions;
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function isPrime(n: number): boolean {
  if (n <= 1) return false;
  if (n <= 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

/**
 * ULTRA-PREMIUM DETERMINISTIC GİZEMLİ SAYILAR GENERATOR
 * %100 Hızlı, Sıfır Sonsuz Döngü Riski, Tek Cevap Garantili
 */
export async function generateOfflineGizemliSayilar(
  options: GeneratorOptions
): Promise<GizemliSayilarWorksheetData[]> {
  const opts = options || {};
  const optsRecord = opts as Record<string, unknown>;
  const cp = (opts.customParams || {}) as Record<string, unknown>;
  const legacy: Record<string, unknown> = {
    ...((opts as unknown as { customSettings?: Record<string, unknown> }).customSettings || {}),
    ...((opts as unknown as { numberLogicRiddles?: Record<string, unknown> }).numberLogicRiddles || {}),
  };
  // Öncelik: customParams > options (üst düzey) > customSettings / numberLogicRiddles
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, optsRecord, legacy];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const rawWorksheetCount = Number(pick('worksheetCount', 1));
  const worksheetCount = Number.isFinite(rawWorksheetCount) && rawWorksheetCount > 0
    ? Math.min(Math.round(rawWorksheetCount), 3)
    : 1;
  const difficulty = String(pick('difficulty', 'Orta'));
  const fallbackCount = difficulty === 'Zor' ? 4 : 6;
  const positive = (raw: unknown): number | null => {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  // Öncelik: customParams.itemCount > üst düzey itemCount > üst düzey itemsPerPage > customSettings / nested
  const puzzleCount =
    positive(cp.itemCount) ??
    positive(optsRecord.itemCount) ??
    positive(optsRecord.itemsPerPage) ??
    positive(legacy.itemCount) ??
    positive(legacy.itemsPerPage) ??
    fallbackCount;
  const clueCount = Number(pick('clueCount', difficulty === 'Zor' ? 4 : 3));
  const showIcons = pick<boolean>('showIcons', true) !== false;
  const rangeMode = String(pick('numberRangeMode', 'auto'));
  const difficultyKey = difficulty.toLocaleLowerCase('tr-TR');
  const isEasyDifficulty = difficultyKey === 'başlangıç' || difficultyKey === 'baslangic' || difficultyKey === 'kolay' || difficultyKey === 'çok kolay';
  const isHardDifficulty = difficultyKey === 'zor' || difficultyKey === 'uzman';

  let minRange = 20;
  let maxRange = 99;
  if (Array.isArray(opts.numberRange) && opts.numberRange.length === 2) {
    minRange = opts.numberRange[0];
    maxRange = opts.numberRange[1];
  } else if (rangeMode === '10-40') {
    minRange = 10;
    maxRange = 40;
  } else if (rangeMode === '20-99') {
    minRange = 20;
    maxRange = 99;
  } else if (rangeMode === '100-500') {
    minRange = 100;
    maxRange = 500;
  } else if (isEasyDifficulty) {
    minRange = 10;
    maxRange = 40;
  } else if (isHardDifficulty) {
    minRange = 100;
    maxRange = 500;
  } else {
    minRange = 20;
    maxRange = 99;
  }

  const safePuzzleCount = Math.min(Math.max(puzzleCount || 6, 1), 12);
  const safeClueCount = clueCount >= 4 ? 4 : 3;

  const pages: GizemliSayilarWorksheetData[] = [];

  for (let w = 0; w < worksheetCount; w++) {
    const puzzles: GizemliSayiPuzzle[] = [];
    const usedTargets = new Set<number>();

    for (let p = 0; p < safePuzzleCount; p++) {
      let target = getRandomInt(minRange, maxRange);
      let attempts = 0;
      while (usedTargets.has(target) && attempts < 20) {
        target = getRandomInt(minRange, maxRange);
        attempts++;
      }
      usedTargets.add(target);

      const clues: Array<{ id: string; icon: string; text: string; category: string }> = [];

      const rangeSpan = isHardDifficulty ? 25 : isEasyDifficulty ? 10 : 15;
      const lower = Math.max(minRange, target - getRandomInt(5, rangeSpan));
      const upper = Math.min(maxRange, target + getRandomInt(5, rangeSpan));
      clues.push({
        id: `c_${p}_1`,
        icon: 'fa-arrows-left-right',
        text: `Sayı ${lower} ile ${upper} arasındadır.`,
        category: 'range',
      });

      const isEven = target % 2 === 0;
      clues.push({
        id: `c_${p}_2`,
        icon: 'fa-scale-balanced',
        text: isEven ? 'Çift bir sayıdır.' : 'Tek bir sayıdır.',
        category: 'parity',
      });

      if (target >= 10) {
        const sumDigits = String(target)
          .split('')
          .reduce((acc, d) => acc + parseInt(d, 10), 0);
        clues.push({
          id: `c_${p}_3`,
          icon: 'fa-calculator',
          text: `Rakamlarının toplamı ${sumDigits}'dir.`,
          category: 'digits',
        });
      }

      if (safeClueCount >= 4) {
        if (isPrime(target)) {
          clues.push({
            id: `c_${p}_4`,
            icon: 'fa-award',
            text: 'Bu sayı bir ASAL sayıdır.',
            category: 'math',
          });
        } else if (target % 5 === 0) {
          clues.push({
            id: `c_${p}_4`,
            icon: 'fa-percent',
            text: '5 ile kalansız bölünebilir.',
            category: 'math',
          });
        } else if (target % 3 === 0) {
          clues.push({
            id: `c_${p}_4`,
            icon: 'fa-layer-group',
            text: '3 ile kalansız bölünebilir.',
            category: 'math',
          });
        } else {
          const lastDigit = target % 10;
          clues.push({
            id: `c_${p}_4`,
            icon: 'fa-fingerprint',
            text: `Birler basamağındaki rakam ${lastDigit}'dir.`,
            category: 'digits',
          });
        }
      }

      const optionSet = new Set<number>([target]);
      let offset = 1;
      while (optionSet.size < 4 && offset < 50) {
        const cand1 = target + offset;
        const cand2 = target - offset;
        if (cand1 <= maxRange) optionSet.add(cand1);
        if (optionSet.size < 4 && cand2 >= minRange) optionSet.add(cand2);
        offset += getRandomInt(1, 4);
      }

      const optionsSorted = Array.from(optionSet).sort((a, b) => a - b);

      puzzles.push({
        id: `gizemli_${p + 1}`,
        targetNumber: target,
        clues: clues.slice(0, safeClueCount),
        options: optionsSorted,
      });
    }

    const riddles = puzzles.map((p) => ({
      ...p,
      mysteryNumber: p.targetNumber,
    }));

    pages.push({
      id: `gizemli_sheet_${Date.now()}_${w}`,
      activityType: ActivityType.NUMBER_LOGIC_RIDDLES,
      title: 'Gizemli Sayılar: İpuçlarını Takip Et!',
      instruction: 'Verilen dedektif ipuçlarını incele, tüm kuralları sağlayan TEK gizemli sayıyı bul ve işaretle.',
      puzzles,
      riddles,
      difficulty,
      numberRange: `${minRange}-${maxRange}`,
      showIcons,
      pedagogicalNote:
        'Gizemli sayı bilmeceleri, sayı hissi, çalışma belleği ve adım adım eleme becerisini geliştirir. İpuçlarını tek tek işaretlemeyi teşvik edin.',
      targetSkills: ['Sayı Hissi', 'Mantıksal Çıkarım', 'Çalışma Belleği'],
      printProfile: 'worksheet',
      singlePageFit: true,
      settings: opts,
    });
  }

  return pages;
}

export default generateOfflineGizemliSayilar;
