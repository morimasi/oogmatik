import { AppError } from '../../../utils/AppError';
import { clampInt, hashSeed, turkishUpper } from './turkishText';

/**
 * Çengel bulmaca yerleşimi — kesişim skorlu greedy + doğrulama.
 *
 * `crossword-layout-generator` 0.1.1 gibi paketler sürüm olarak olgun değil ve
 * yerleşemeyen kelimeyi sessizce düşürebiliyor. Burada her kelime için tüm
 * kesişim adayları denenir; yerleşemeyen kelime **açıkça** `unplaced` listesine
 * yazılır (asla sessiz kayıp yok).
 *
 * Izgara sınırları 21×21'i aşarsa yeni kelime yerleştirilmez.
 */

export type CrosswordOrientation = 'across' | 'down';

export interface CrosswordEntry {
  answer: string;
  clue?: string;
}

export interface CrosswordPlacement {
  answer: string;
  clue?: string;
  x: number;
  y: number;
  orientation: CrosswordOrientation;
  number: number;
}

export interface CrosswordCell {
  x: number;
  y: number;
  letter: string;
  number?: number;
}

export interface CrosswordPuzzle {
  rows: number;
  cols: number;
  cells: CrosswordCell[];
  placements: CrosswordPlacement[];
  unplaced: string[];
}

interface Segment {
  x: number;
  y: number;
  orientation: CrosswordOrientation;
  answer: string;
  clue?: string;
}

const MAX_SIZE = 21;

const toAnswer = (value: string): string =>
  turkishUpper(value)
    .replace(/[^A-ZÇĞİÖŞÜ]/g, '')
    .trim();

const keyOf = (x: number, y: number): string => `${x},${y}`;

/** Yerleşim geçerli mi: çakışma yok, yanlış komşu yok, en az bir kesişim var. */
const validate = (
  cells: Map<string, string>,
  answer: string,
  x: number,
  y: number,
  orientation: CrosswordOrientation
): { valid: boolean; intersections: number } => {
  const dx = orientation === 'across' ? 1 : 0;
  const dy = orientation === 'across' ? 0 : 1;
  const beforeKey = keyOf(x - dx, y - dy);
  const afterKey = keyOf(x + dx * answer.length, y + dy * answer.length);
  if (cells.has(beforeKey) || cells.has(afterKey)) return { valid: false, intersections: 0 };

  let intersections = 0;
  for (let index = 0; index < answer.length; index += 1) {
    const cellX = x + dx * index;
    const cellY = y + dy * index;
    // Yerleşim sırasında negatif koordinatlar normaldir; sınırlar sonunda
    // normalize edilir. Yalnız taşma koruması uygulanır.
    if (Math.abs(cellX) > MAX_SIZE || Math.abs(cellY) > MAX_SIZE) {
      return { valid: false, intersections: 0 };
    }
    const existing = cells.get(keyOf(cellX, cellY));
    if (existing !== undefined) {
      if (existing !== answer[index]) return { valid: false, intersections: 0 };
      intersections += 1;
      continue;
    }
    // Boş hücrenin yanında (dikeyde) başka harf varsa istenmeyen kelime oluşur.
    if (orientation === 'across') {
      if (cells.has(keyOf(cellX, cellY - 1)) || cells.has(keyOf(cellX, cellY + 1))) {
        return { valid: false, intersections: 0 };
      }
    } else if (cells.has(keyOf(cellX - 1, cellY)) || cells.has(keyOf(cellX + 1, cellY))) {
      return { valid: false, intersections: 0 };
    }
  }
  return { valid: intersections > 0, intersections };
};

const place = (
  cells: Map<string, string>,
  answer: string,
  x: number,
  y: number,
  orientation: CrosswordOrientation
): void => {
  for (let index = 0; index < answer.length; index += 1) {
    const cellX = orientation === 'across' ? x + index : x;
    const cellY = orientation === 'across' ? y : y + index;
    cells.set(keyOf(cellX, cellY), answer[index]);
  }
};

export const generateCrossword = (entries: CrosswordEntry[], seed = 1): CrosswordPuzzle => {
  const cleaned = entries
    .map((entry) => ({ answer: toAnswer(entry.answer), clue: entry.clue?.trim() || undefined }))
    .filter((entry) => entry.answer.length >= 2);

  if (!cleaned.length) {
    throw new AppError(
      'Çengel bulmaca için en az iki harfli bir cevap gerekir.',
      'CROSSWORD_EMPTY',
      400
    );
  }

  // Eşit uzunlukta kelimeler tohumla deterministik sıralanır: aynı seed → aynı bulmaca,
  // farklı seed → farklı yerleşim.
  const ordered = [...cleaned].sort(
    (a, b) =>
      b.answer.length - a.answer.length ||
      hashSeed(`${a.answer}:${seed}`) - hashSeed(`${b.answer}:${seed}`)
  );
  const cells = new Map<string, string>();
  const segments: Segment[] = [];

  const first = ordered[0];
  place(cells, first.answer, 0, 0, 'across');
  segments.push({ x: 0, y: 0, orientation: 'across', answer: first.answer, clue: first.clue });

  for (let wordIndex = 1; wordIndex < ordered.length; wordIndex += 1) {
    const entry = ordered[wordIndex];
    const candidates: Array<{ x: number; y: number; orientation: CrosswordOrientation; score: number }> = [];

    for (let index = 0; index < entry.answer.length; index += 1) {
      const letter = entry.answer[index];
      cells.forEach((existing, key) => {
        if (existing !== letter) return;
        const [cellX, cellY] = key.split(',').map((part) => Number.parseInt(part, 10));
        const orientations: CrosswordOrientation[] = ['across', 'down'];
        orientations.forEach((orientation) => {
          const startX = orientation === 'across' ? cellX - index : cellX;
          const startY = orientation === 'down' ? cellY - index : cellY;
          const check = validate(cells, entry.answer, startX, startY, orientation);
          if (!check.valid) return;
          const centerDistance = Math.abs(startX) + Math.abs(startY);
          const score = check.intersections * 100 - centerDistance;
          candidates.push({ x: startX, y: startY, orientation, score });
        });
      });
    }

    const chosen = candidates.reduce<{ x: number; y: number; orientation: CrosswordOrientation; score: number } | null>(
      (best, candidate) => (!best || candidate.score > best.score ? candidate : best),
      null
    );
    if (!chosen) {
      continue;
    }
    place(cells, entry.answer, chosen.x, chosen.y, chosen.orientation);
    segments.push({
      x: chosen.x,
      y: chosen.y,
      orientation: chosen.orientation,
      answer: entry.answer,
      clue: entry.clue,
    });
  }

  // Sınırları normalize et.
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  cells.forEach((_letter, key) => {
    const [x, y] = key.split(',').map((part) => Number.parseInt(part, 10));
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  });

  const normalizedSegments = segments.map((segment) => ({ ...segment, x: segment.x - minX, y: segment.y - minY }));

  // Numaralandırma: satır-sütun sırasına göre; aynı başlangıç hücresi tek numara.
  const sorted = [...normalizedSegments].sort((a, b) => (a.y - b.y) || (a.x - b.x) || (a.orientation === 'across' ? -1 : 1));
  const numberByStart = new Map<string, number>();
  let nextNumber = 1;
  sorted.forEach((segment) => {
    const key = keyOf(segment.x, segment.y);
    if (!numberByStart.has(key)) {
      numberByStart.set(key, nextNumber);
      nextNumber += 1;
    }
  });

  const placements: CrosswordPlacement[] = sorted.map((segment) => ({
    answer: segment.answer,
    clue: segment.clue,
    x: segment.x,
    y: segment.y,
    orientation: segment.orientation,
    number: numberByStart.get(keyOf(segment.x, segment.y)) ?? 1,
  }));

  const puzzleCells: CrosswordCell[] = [];
  cells.forEach((letter, key) => {
    const [x, y] = key.split(',').map((part) => Number.parseInt(part, 10));
    const normalizedX = x - minX;
    const normalizedY = y - minY;
    const number = numberByStart.get(keyOf(normalizedX, normalizedY));
    puzzleCells.push({
      x: normalizedX,
      y: normalizedY,
      letter,
      ...(number !== undefined ? { number } : {}),
    });
  });

  const placedAnswers = new Set(placements.map((placement) => placement.answer));
  const unplaced = ordered
    .map((entry) => entry.answer)
    .filter((answer) => !placedAnswers.has(answer));

  const cols = clampInt(maxX - minX + 1, 1, MAX_SIZE, 1);
  const rows = clampInt(maxY - minY + 1, 1, MAX_SIZE, 1);

  return { rows, cols, cells: puzzleCells, placements, unplaced };
};
