import { Map as ROTMap, RNG } from 'rot-js';
import { AppError } from '../../../utils/AppError';
import { clampInt } from './turkishText';

/**
 * Algoritmik labirent üretimi — `rot-js` (ROT.Map.*) üzerinden, DOM'suz.
 *
 * `ROT.Display` **kullanılmaz**; yalnız harita üreteçlerinin `create(cb)`
 * yüzeyi çağrılır. Böylece üretim jsdom'da ve sunucuda da çalışır.
 *
 * Sözleşme:
 * - `cells[y][x] === 0` → geçit, `1` → duvar.
 * - `start` ve `goal` her zaman geçit hücresidir.
 * - `solution` yalnız öğretmen cevap anahtarına gider, spec'e yazılmaz.
 * - Aynı `seed` → aynı matris (deterministik).
 */

export type MazeAlgorithm = 'eller' | 'divided' | 'uniform' | 'cellular';

export interface MazePoint {
  x: number;
  y: number;
}

export interface MazeGrid {
  cols: number;
  rows: number;
  algorithm: MazeAlgorithm;
  /** 0 = geçit, 1 = duvar. */
  cells: number[][];
  start: MazePoint;
  goal: MazePoint;
  /** Başlangıçtan hedefe en kısa yol (öğretmen nüshası). */
  solution: MazePoint[];
  seed: number;
}

export interface MazeOptions {
  cols?: number;
  rows?: number;
  algorithm?: MazeAlgorithm;
  seed?: number;
}

interface RotMapLike {
  create: (callback: (x: number, y: number, value: number) => void) => void;
}

const ALGORITHMS: readonly MazeAlgorithm[] = ['eller', 'divided', 'uniform', 'cellular'];

const createMap = (
  algorithm: MazeAlgorithm,
  cols: number,
  rows: number
): RotMapLike => {
  switch (algorithm) {
    case 'divided':
      return new ROTMap.DividedMaze(cols, rows) as unknown as RotMapLike;
    case 'uniform':
      return new ROTMap.Uniform(cols, rows, {
        roomWidth: [3, 7],
        roomHeight: [3, 7],
        roomDugPercentage: 0.5,
        timeLimit: 1000,
      }) as unknown as RotMapLike;
    case 'cellular':
      return new ROTMap.Cellular(cols, rows, {}) as unknown as RotMapLike;
    case 'eller':
    default:
      return new ROTMap.EllerMaze(cols, rows) as unknown as RotMapLike;
  }
};

const isOpen = (cells: number[][], point: MazePoint): boolean => {
  const row = cells[point.y];
  return !!row && row[point.x] === 0;
};

/** Grid üzerinde 4 komşulu BFS; ulaşılamazsa boş dizi. */
const findPath = (cells: number[][], start: MazePoint, goal: MazePoint): MazePoint[] => {
  const rows = cells.length;
  const cols = cells[0]?.length ?? 0;
  const key = (point: MazePoint): string => `${point.x},${point.y}`;
  const queue: MazePoint[] = [start];
  const previous = new Map<string, MazePoint | null>([[key(start), null]]);
  const deltas: ReadonlyArray<MazePoint> = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];

  while (queue.length > 0) {
    const current = queue.shift() as MazePoint;
    if (current.x === goal.x && current.y === goal.y) break;
    deltas.forEach((delta) => {
      const next = { x: current.x + delta.x, y: current.y + delta.y };
      if (next.x < 0 || next.y < 0 || next.x >= cols || next.y >= rows) return;
      if (!isOpen(cells, next)) return;
      if (previous.has(key(next))) return;
      previous.set(key(next), current);
      queue.push(next);
    });
  }

  if (!previous.has(key(goal))) return [];
  const path: MazePoint[] = [];
  let cursor: MazePoint | null = goal;
  while (cursor) {
    path.push(cursor);
    cursor = previous.get(key(cursor)) ?? null;
  }
  return path.reverse();
};

/** İlk geçit hücresini bulur (sol üstten). */
const firstOpen = (cells: number[][]): MazePoint => {
  for (let y = 0; y < cells.length; y += 1) {
    for (let x = 0; x < cells[y].length; x += 1) {
      if (cells[y][x] === 0) return { x, y };
    }
  }
  return { x: 0, y: 0 };
};

/** Sağ alt köşeye en yakın geçit hücresi. */
const farthestOpen = (cells: number[][]): MazePoint => {
  let best: MazePoint = firstOpen(cells);
  let bestScore = -1;
  for (let y = 0; y < cells.length; y += 1) {
    for (let x = 0; x < cells[y].length; x += 1) {
      if (cells[y][x] !== 0) continue;
      const score = x + y;
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }
  }
  return best;
};

export const generateMazeGrid = (options: MazeOptions = {}): MazeGrid => {
  const cols = clampInt(options.cols, 7, 31, 15);
  const rows = clampInt(options.rows, 7, 31, 15);
  const algorithm = options.algorithm ?? 'eller';
  if (!ALGORITHMS.includes(algorithm)) {
    throw new AppError(
      'Desteklenmeyen labirent algoritması.',
      'MAZE_ALGORITHM_INVALID',
      400,
      { algorithm }
    );
  }
  const seed = Number.isFinite(options.seed) ? Number(options.seed) : 1;

  RNG.setSeed(seed);
  const cells: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(1));
  const map = createMap(algorithm, cols, rows);
  map.create((x, y, value) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    // rot.js labirent üreteçleri zemini 1 ile oyar; 1 = geçit.
    cells[y][x] = value === 1 ? 0 : 1;
  });

  let openCount = 0;
  cells.forEach((row) => row.forEach((cell) => { if (cell === 0) openCount += 1; }));
  if (openCount < 4) {
    throw new AppError(
      'Labirent üretilemedi; daha büyük bir ızgara deneyin.',
      'MAZE_GENERATION_FAILED',
      422,
      { cols, rows, algorithm, openCount }
    );
  }

  const start = firstOpen(cells);
  const goal = farthestOpen(cells);
  if (start.x === goal.x && start.y === goal.y) {
    // Tek geçitli dejenere durum: komşu bir geçidi hedef yap.
    const neighbor = [
      { x: start.x + 1, y: start.y },
      { x: start.x, y: start.y + 1 },
      { x: start.x - 1, y: start.y },
      { x: start.x, y: start.y - 1 },
    ].find((point) => isOpen(cells, point));
    if (neighbor) {
      return {
        cols,
        rows,
        algorithm,
        cells,
        start,
        goal: neighbor,
        solution: [start, neighbor],
        seed,
      };
    }
  }

  return {
    cols,
    rows,
    algorithm,
    cells,
    start,
    goal,
    solution: findPath(cells, start, goal),
    seed,
  };
};

/**
 * Hazır 0/1 matrisini `MazeGrid`'e çevirir (offline/AI labirentleri).
 *
 * Duvar kabulü: `1`, `true`, `'#'`, `'1'`; diğer her şey geçit sayılır.
 * Geçersiz matriste `null` döner — çağıran taraf uyarı yazar, sayfa boş kalmaz.
 */
export const mazeFromMatrix = (
  matrix: unknown,
  seed = 0,
  algorithm: MazeAlgorithm = 'eller'
): MazeGrid | null => {
  if (!Array.isArray(matrix) || matrix.length < 3) return null;
  const rows = matrix.length;
  const cols = Math.max(...matrix.map((row) => (Array.isArray(row) ? row.length : 0)));
  if (cols < 3) return null;

  const cells: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(1));
  matrix.forEach((row, y) => {
    if (!Array.isArray(row)) return;
    row.forEach((value, x) => {
      const isWall =
        value === 1 || value === true || value === '#' || value === '1';
      cells[y][x] = isWall ? 1 : 0;
    });
  });

  let openCount = 0;
  cells.forEach((row) => row.forEach((cell) => { if (cell === 0) openCount += 1; }));
  if (openCount < 2) return null;

  const start = firstOpen(cells);
  const goal = farthestOpen(cells);
  return {
    cols,
    rows,
    algorithm,
    cells,
    start,
    goal,
    solution: findPath(cells, start, goal),
    seed,
  };
};

/** 0/1 matrisini insan-okur metne çevirir (test ve hata ayıklama). */
export const mazeToAscii = (maze: MazeGrid): string =>
  maze.cells
    .map((row, y) =>
      row
        .map((cell, x) => {
          if (maze.start.x === x && maze.start.y === y) return 'S';
          if (maze.goal.x === x && maze.goal.y === y) return 'G';
          return cell === 0 ? ' ' : '#';
        })
        .join('')
    )
    .join('\n');
