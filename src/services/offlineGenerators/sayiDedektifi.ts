
import { GeneratorOptions } from '../../types';
import { ActivityType } from '../../types/activity';
import { shuffle } from './helpers';

interface SayiDedektifiRiddle {
  id: string;
  mysteryNumber: number;
  clues: { id: string; text: string; type: string }[];
}

interface SayiDedektifiData {
  id: string;
  activityType: ActivityType;
  title: string;
  instruction: string;
  pedagogicalNote?: string;
  riddles: SayiDedektifiRiddle[];
  settings: GeneratorOptions;
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function isPrime(num: number): boolean {
  for (let i = 2, s = Math.sqrt(num); i <= s; i++) {
    if (num % i === 0) return false;
  }
  return num > 1;
}

function generateAdvancedClues(
  number: number,
  difficulty: string,
  clueCount: number
): { id: string; text: string; type: string }[] {
  const clues: { text: string; type: string }[] = [];
  const num = number;

  // 1. Range Clue (Always first or core)
  const range = difficulty === 'Başlangıç' ? 10 : difficulty === 'Orta' ? 25 : 50;
  const minB = Math.max(1, num - getRandomInt(1, range));
  const maxB = num + getRandomInt(1, range);
  clues.push({ text: `Sayı ${minB} ile ${maxB} arasındadır.`, type: 'range' });

  // 2. Parity
  clues.push({ text: num % 2 === 0 ? 'Bu bir çift sayıdır.' : 'Bu bir tek sayıdır.', type: 'parity' });

  // 3. Digit Sum
  if (num >= 10) {
    const sum = String(num).split('').reduce((a, b) => a + Number(b), 0);
    clues.push({ text: `Rakamlarının toplamı ${sum}'dir.`, type: 'digit_sum' });
  }

  // 4. Comparison
  const anchor = Math.round(num / 10) * 10;
  if (num !== anchor) {
    clues.push({ text: num > anchor ? `${anchor}'den büyüktür.` : `${anchor}'den küçüktür.`, type: 'comparison' });
  }

  // 5. Multiples (Medium+)
  if (difficulty !== 'Başlangıç') {
    if (num % 5 === 0) clues.push({ text: '5\'in tam katıdır.', type: 'multiple' });
    if (num % 10 === 0) clues.push({ text: '10\'un tam katıdır.', type: 'multiple' });
    if (num % 3 === 0) clues.push({ text: '3 ile kalansız bölünebilir.', type: 'multiple' });
  }

  // 6. Advanced (Zor+)
  if (difficulty === 'Zor') {
    if (isPrime(num)) {
      clues.push({ text: 'Bu bir asal sayıdır.', type: 'prime' });
    }
    const str = String(num);
    if (str.length > 1) {
       const tens = Math.floor(num / 10);
       const units = num % 10;
       if (tens > units) clues.push({ text: 'Onlar basamağı birler basamağından büyüktür.', type: 'digit_logic' });
       else if (units > tens) clues.push({ text: 'Birler basamağı onlar basamağından büyüktür.', type: 'digit_logic' });
    }
  }

  // Pick unique types and shuffle
  const selected = shuffle(clues).slice(0, clueCount);
  return selected.map((c, i) => ({ id: `c${i}`, ...c }));
}

export const generateOfflineSayiDedektifi = async (
  options: GeneratorOptions
): Promise<SayiDedektifiData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.sayiDedektifi && typeof opts.sayiDedektifi === 'object' ? opts.sayiDedektifi : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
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
  const rawDifficulty = String(pick('difficulty', 'Orta')).toLocaleLowerCase('tr-TR');
  const difficulty = rawDifficulty === 'başlangıç' || rawDifficulty === 'baslangic' || rawDifficulty === 'kolay'
    ? 'Başlangıç'
    : rawDifficulty === 'zor' || rawDifficulty === 'uzman'
      ? 'Zor'
      : 'Orta';
  const rawItemCount = Number(pick('itemCount', 6));
  const itemCount = Number.isFinite(rawItemCount) && rawItemCount > 0
    ? Math.min(Math.max(Math.round(rawItemCount), 2), 12)
    : 6;
  const rawClueCount = Number(pick('clueCount', 3));
  const clueCount = Number.isFinite(rawClueCount) && rawClueCount > 0
    ? Math.min(Math.max(Math.round(rawClueCount), 2), 5)
    : 3;
  const includeRangeClue = pick<boolean>('includeRangeClue', true) !== false;
  const customRange = String(pick('numberRange', 'auto'));

  const pages: SayiDedektifiData[] = [];

  const rangeMap: Record<string, [number, number]> = {
    'Başlangıç': [1, 20],
    'Orta': [10, 100],
    'Zor': [50, 500]
  };
  const parseCustomRange = (): [number, number] | null => {
    const match = customRange.match(/^(\d+)\s*-\s*(\d+)$/);
    if (!match) return null;
    const low = Number(match[1]);
    const high = Number(match[2]);
    if (!Number.isFinite(low) || !Number.isFinite(high) || low >= high || low < 1) return null;
    return [low, high];
  };
  const [min, max] = parseCustomRange() || rangeMap[difficulty] || [1, 100];

  for (let i = 0; i < worksheetCount; i++) {
    const riddles: SayiDedektifiRiddle[] = [];
    const usedNumbers = new Set<number>();

    let mysteryNumber: number; // let instead of const to allow reassignment in guard loop
    while (riddles.length < itemCount) {
      mysteryNumber = getRandomInt(min, max);
      if (usedNumbers.has(mysteryNumber)) {
        // tüm sayılar kullanılmışsa ve hala eksikse (min-max aralığı çok dar olursa),
        // sonsuz döngüyü engellemek için deneme sayısını sınırla
        let attempts = 0;
        while (usedNumbers.has(mysteryNumber) && attempts < 20) {
          mysteryNumber = getRandomInt(min, max);
          attempts++;
        }
        if (usedNumbers.has(mysteryNumber)) {
          // yine de çakılıysa, kullanılmayan ilk sayıyı bul (varsa)
          for (let n = min; n <= max && riddles.length < itemCount; n++) {
            if (!usedNumbers.has(n)) {
              mysteryNumber = n;
              break;
            }
          }
        }
      }
      
      usedNumbers.add(mysteryNumber);
      const allClues = generateAdvancedClues(mysteryNumber, difficulty, 6);
      const filtered = includeRangeClue ? allClues : allClues.filter(c => c.type !== 'range');
      const clues = [...filtered]
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.min(clueCount, filtered.length || 1));

      riddles.push({
        id: `riddle_${i}_${riddles.length}`,
        mysteryNumber,
        clues
      });
    }

    pages.push({
      id: `dedektif_${Date.now()}_${i}`,
      activityType: ActivityType.NUMBER_SENSE,
      title: 'Sayı Dedektifi Macerası',
      instruction: 'Aşağıdaki ipuçlarını incele ve her gizli sayıyı bulup kutucuğa yaz.',
      pedagogicalNote: 'Sayı dedektifi etkinliği, sayı hissi ve mantıksal çıkarım becerilerini ipuçlarını analiz etme yoluyla geliştirir.',
      riddles,
      settings: {
        ...options,
        difficulty,
        itemCount,
        clueCount,
        worksheetCount,
        includeRangeClue,
        numberRange: customRange,
      },
    });
  }
  return pages;
};

export default generateOfflineSayiDedektifi;
