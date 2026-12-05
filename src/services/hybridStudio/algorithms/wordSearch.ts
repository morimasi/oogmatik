import { AppError } from '../../../utils/AppError';
import {
  TURKISH_ALPHABET,
  clampInt,
  createRng,
  randomInt,
  turkishUpper,
} from './turkishText';

/**
 * Kelime avı üreteci — 8 yön, Türkçe alfabe, deterministik.
 *
 * `wordfind` gibi paketler a–z alfabesi varsayar ve `İ/ı/Ş/Ğ` dönüşümünü
 * bilmez; bu yüzden algoritma burada, tek bir `turkishUpper` sözleşmesi
 * üzerinden yazılmıştır.
 *
 * Cevaplar (`placements`) yalnız öğretmen cevap anahtarına gider.
 */

export type WordSearchDirection = 'E' | 'W' | 'N' | 'S' | 'NE' | 'NW' | 'SE' | 'SW';

export interface WordSearchPoint {
  x: number;
  y: number;
}

export interface WordSearchPlacement {
  /** Görüntülenen özgün kelime (Türkçe küçük harf olabilir). */
  word: string;
  /** Izgaraya yazılan büyük harf biçimi. */
  normalized: string;
  start: WordSearchPoint;
  end: WordSearchPoint;
  direction: WordSearchDirection;
}

export interface WordSearchPuzzle {
  cols: number;
  rows: number;
  /** Harf matrisi (büyük harf). */
  grid: string[][];
  placements: WordSearchPlacement[];
  /** Yerleşemeyen kelimeler (uyarı olarak raporlanır). */
  unplaced: string[];
  seed: number;
}

export interface WordSearchOptions {
  words: string[];
  cols?: number;
  rows?: number;
  seed?: number;
  allowDiagonal?: boolean;
  allowReverse?: boolean;
}

interface DirectionVector {
  direction: WordSearchDirection;
  dx: number;
  dy: number;
}

const ALL_DIRECTIONS: readonly DirectionVector[] = [
  { direction: 'E', dx: 1, dy: 0 },
  { direction: 'W', dx: -1, dy: 0 },
  { direction: 'S', dx: 0, dy: 1 },
  { direction: 'N', dx: 0, dy: -1 },
  { direction: 'SE', dx: 1, dy: 1 },
  { direction: 'SW', dx: -1, dy: 1 },
  { direction: 'NE', dx: 1, dy: -1 },
  { direction: 'NW', dx: -1, dy: -1 },
];

const uniqueWords = (words: readonly string[]): Array<{ display: string; normalized: string }> => {
  const seen = new Set<string>();
  const result: Array<{ display: string; normalized: string }> = [];
  words.forEach((word) => {
    const display = (word ?? '').trim();
    const normalized = turkishUpper(display);
    if (!/^[A-ZÇĞİÖŞÜ]{2,}$/.test(normalized)) return;
    if (seen.has(normalized)) return;
    seen.add(normalized);
    result.push({ display, normalized });
  });
  return result;
};

const tryPlace = (
  grid: Array<Array<string | null>>,
  word: string,
  directions: readonly DirectionVector[],
  rng: () => number,
  attempts: number
): WordSearchPlacement | null => {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const vector = directions[randomInt(rng, 0, directions.length - 1)];
    const maxX = vector.dx === 0 ? cols - 1 : vector.dx > 0 ? cols - word.length : word.length - 1;
    const maxY = vector.dy === 0 ? rows - 1 : vector.dy > 0 ? rows - word.length : word.length - 1;
    const upperX = Math.min(cols - 1, maxX);
    const upperY = Math.min(rows - 1, maxY);
    if (upperX < 0 || upperY < 0) continue;

    const startX = randomInt(rng, 0, upperX);
    const startY = randomInt(rng, 0, upperY);
    const endX = startX + vector.dx * (word.length - 1);
    const endY = startY + vector.dy * (word.length - 1);
    if (endX < 0 || endY < 0 || endX >= cols || endY >= rows) continue;

    let fits = true;
    for (let index = 0; index < word.length; index += 1) {
      const x = startX + vector.dx * index;
      const y = startY + vector.dy * index;
      const current = grid[y][x];
      if (current !== null && current !== word[index]) {
        fits = false;
        break;
      }
    }
    if (!fits) continue;

    for (let index = 0; index < word.length; index += 1) {
      grid[startY + vector.dy * index][startX + vector.dx * index] = word[index];
    }
    return {
      word: word,
      normalized: word,
      start: { x: startX, y: startY },
      end: { x: endX, y: endY },
      direction: vector.direction,
    };
  }
  return null;
};

const buildOnce = (
  entries: Array<{ display: string; normalized: string }>,
  cols: number,
  rows: number,
  seed: number,
  allowDiagonal: boolean,
  allowReverse: boolean
): { grid: string[][]; placements: WordSearchPlacement[]; unplaced: string[] } => {
  const rng = createRng(seed);
  const directions = ALL_DIRECTIONS.filter((vector) => {
    if (!allowDiagonal && vector.dx !== 0 && vector.dy !== 0) return false;
    if (!allowReverse && (vector.direction === 'W' || vector.direction === 'N' || vector.direction === 'NW' || vector.direction === 'NE')) {
      return false;
    }
    return true;
  });

  const grid: Array<Array<string | null>> = Array.from({ length: rows }, () =>
    Array<string | null>(cols).fill(null)
  );
  const ordered = [...entries].sort((a, b) => b.normalized.length - a.normalized.length);
  const placements: WordSearchPlacement[] = [];
  const unplaced: string[] = [];

  ordered.forEach((entry) => {
    const placement = tryPlace(grid, entry.normalized, directions, rng, 500);
    if (!placement) {
      unplaced.push(entry.display);
      return;
    }
    placements.push({ ...placement, word: entry.display, normalized: entry.normalized });
  });

  const filled: string[][] = grid.map((row) =>
    row.map((cell) => cell ?? TURKISH_ALPHABET[randomInt(rng, 0, TURKISH_ALPHABET.length - 1)])
  );

  return { grid: filled, placements, unplaced };
};

export const generateWordSearch = (options: WordSearchOptions): WordSearchPuzzle => {
  const entries = uniqueWords(options.words ?? []);
  if (!entries.length) {
    throw new AppError(
      'Kelime avı için en az iki harfli bir kelime gerekir.',
      'WORD_SEARCH_EMPTY',
      400
    );
  }

  const longest = entries.reduce((max, entry) => Math.max(max, entry.normalized.length), 0);
  const cols = clampInt(options.cols, Math.max(6, longest), 18, Math.max(10, longest + 2));
  const rows = clampInt(options.rows, Math.max(6, longest), 18, Math.max(10, longest + 2));
  const allowDiagonal = options.allowDiagonal !== false;
  const allowReverse = options.allowReverse !== false;
  const baseSeed = Number.isFinite(options.seed) ? Number(options.seed) : 1;

  let best: ReturnType<typeof buildOnce> | null = null;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const candidate = buildOnce(entries, cols, rows, baseSeed + attempt, allowDiagonal, allowReverse);
    if (!best || candidate.placements.length > best.placements.length) best = candidate;
    if (candidate.unplaced.length === 0) break;
  }

  const result = best ?? buildOnce(entries, cols, rows, baseSeed, allowDiagonal, allowReverse);
  if (result.placements.length === 0) {
    throw new AppError(
      'Kelimeler ızgaraya yerleşemedi; daha büyük ızgara veya daha kısa kelime deneyin.',
      'WORD_SEARCH_UNPLACEABLE',
      422,
      { cols, rows, words: entries.length }
    );
  }

  return {
    cols,
    rows,
    grid: result.grid,
    placements: result.placements,
    unplaced: result.unplaced,
    seed: baseSeed,
  };
};
