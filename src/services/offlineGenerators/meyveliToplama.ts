import { GeneratorOptions } from '../../types';
import { ActivityType } from '../../types/activity';

interface MeyveliToplamaData {
  id: string;
  activityType: ActivityType;
  title: string;
  instruction: string;
  pedagogicalNote?: string;
  grid: { 
    fruits: string[]; 
    gridIndices: number[][]; 
    rowSum: number[]; 
    colSum: number[]; 
    fruitValues: number[]; 
  }[];
  settings: GeneratorOptions;
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Shuffle array
function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const FRUITS = ['🍎', '🍐', '🍇', '🍊', '🍋', '🍓', '🥝', '🍑', '🍒', '🍍'];

export const generateOfflineMeyveliToplama = async (
  options: GeneratorOptions
): Promise<MeyveliToplamaData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.meyveliToplama && typeof opts.meyveliToplama === 'object' ? opts.meyveliToplama : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const rawDifficulty = String(pick('difficulty', 'Orta')).toLocaleLowerCase('tr-TR');
  const difficulty = rawDifficulty === 'başlangıç' || rawDifficulty === 'baslangic' || rawDifficulty === 'kolay'
    ? 'Başlangıç'
    : rawDifficulty === 'zor' || rawDifficulty === 'uzman'
      ? 'Zor'
      : 'Orta';
  const rawWorksheetCount = Number(pick('worksheetCount', 1));
  const worksheetCount = Number.isFinite(rawWorksheetCount) && rawWorksheetCount > 0
    ? Math.min(Math.round(rawWorksheetCount), 3)
    : 1;
  const rawGrid = Number(pick('gridSize', 3));
  let finalGridSize = Number.isFinite(rawGrid) && rawGrid > 0 ? Math.min(Math.max(Math.round(rawGrid), 2), 5) : 3;

  // Determine number of unique fruits per puzzle and value ranges based on difficulty
  let fruitCount = 3;
  let minVal = 1;
  let maxVal = 10;

  if (difficulty === 'Başlangıç') {
    fruitCount = 3;
    finalGridSize = Math.min(finalGridSize, 3);
    minVal = 1;
    maxVal = 5;
  } else if (difficulty === 'Orta') {
    fruitCount = 3;
    minVal = 2;
    maxVal = 12;
  } else if (difficulty === 'Zor') {
    fruitCount = 4;
    minVal = 5;
    maxVal = 20;
  }

  const rawFruitTypes = pick('fruitTypes', [] as unknown);
  const fruitPool = Array.isArray(rawFruitTypes) && rawFruitTypes.length >= 2
    ? (rawFruitTypes as string[]).filter((f) => typeof f === 'string' && f.length > 0)
    : FRUITS;
  const rawMaxFruitCount = Number(pick('maxFruitCount', NaN));
  if (Number.isFinite(rawMaxFruitCount) && rawMaxFruitCount >= 2) {
    fruitCount = Math.min(fruitCount, Math.floor(rawMaxFruitCount), fruitPool.length);
  }
  fruitCount = Math.min(Math.max(fruitCount, 2), fruitPool.length);
  const rawMaxSum = Number(pick('maxSum', NaN));
  if (Number.isFinite(rawMaxSum) && rawMaxSum > 0) {
    maxVal = Math.min(maxVal, Math.max(minVal, Math.floor(rawMaxSum)));
  }
  if (maxVal < minVal) maxVal = minVal;

  const rawItemsPerPage = Number(pick('itemsPerPage', 4));
  const numItems = Number.isFinite(rawItemsPerPage) && rawItemsPerPage > 0
    ? Math.min(Math.round(rawItemsPerPage), 8)
    : 4;

  const pages: MeyveliToplamaData[] = [];

  for (let i = 0; i < worksheetCount; i++) {
    const grids = [];

    for (let p = 0; p < numItems; p++) {
      // Pick random fruits
      const shuffledFruits = shuffle(fruitPool);
      const selectedEmojis = shuffledFruits.slice(0, fruitCount);
      
      // Assign random distinct values to fruits
      const fruitValues: number[] = [];
      const usedValues = new Set<number>();
      while (fruitValues.length < fruitCount) {
        const val = getRandomInt(minVal, maxVal);
        if (!usedValues.has(val)) {
          usedValues.add(val);
          fruitValues.push(val);
        } else {
          // tüm değerler kullanılmışsa ve hala eksikse (aralık çok dar olursa),
          // sonsuz döngüyü engellemek için deneme sayısını sınırla
          let attempts = 0;
          while (attempts < 20) {
            const newVal = getRandomInt(minVal, maxVal);
            if (!usedValues.has(newVal)) {
              usedValues.add(newVal);
              fruitValues.push(newVal);
              break;
            }
            attempts++;
          }
          if (fruitValues.length < fruitCount) {
            // yine de çakılıysa, minVal'dan başlayarak kullanılmayan ilk değeri bul
            for (let v = minVal; v <= maxVal && fruitValues.length < fruitCount; v++) {
              if (!usedValues.has(v)) {
                fruitValues.push(v);
                break;
              }
            }
          }
        }
      }

      // Generate grid indices ensuring every fruit appears at least once
      const gridIndices: number[][] = [];
      const flatIndices: number[] = [];
      
      // Ensure each fruit is included
      for (let f = 0; f < fruitCount; f++) flatIndices.push(f);
      // Fill the rest randomly
      while (flatIndices.length < finalGridSize * finalGridSize) {
        flatIndices.push(getRandomInt(0, fruitCount - 1));
      }
      
      const shuffledIndices = shuffle(flatIndices);
      
      let index = 0;
      for (let r = 0; r < finalGridSize; r++) {
        const row: number[] = [];
        for (let c = 0; c < finalGridSize; c++) {
          row.push(shuffledIndices[index++]);
        }
        gridIndices.push(row);
      }

      // Calculate row sums
      const rowSum = gridIndices.map(row => row.reduce((sum, fruitIdx) => sum + fruitValues[fruitIdx], 0));
      
      // Calculate col sums
      const colSum = [];
      for (let c = 0; c < finalGridSize; c++) {
        let sum = 0;
        for (let r = 0; r < finalGridSize; r++) {
          sum += fruitValues[gridIndices[r][c]];
        }
        colSum.push(sum);
      }

      grids.push({
        fruits: selectedEmojis,
        gridIndices,
        rowSum,
        colSum,
        fruitValues,
      });
    }

    pages.push({
      id: `meyveli_${Date.now()}_${i}`,
      activityType: ActivityType.MATH_PUZZLE,
      title: 'Meyveli Matematik Bulmacası',
      instruction: 'Satır ve sütunlardaki toplamları kullanarak her meyvenin değerini bulunuz.',
      pedagogicalNote: 'Meyveli toplama bulmacası, toplama ve çıkarma işlemlerini görsel ve oyunlaştırılmış bir bağlamda uygulayarak işlem becerisini ve mantıksal çıkarımı geliştirir.',
      grid: grids,
      settings: {
        ...options,
        difficulty,
        gridSize: finalGridSize,
        itemsPerPage: numItems,
        worksheetCount,
      },
    });
  }

  return pages;
};

export default generateOfflineMeyveliToplama;
