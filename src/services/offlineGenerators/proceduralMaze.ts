import generateMaze from 'generate-maze';
import { ActivityType } from '../../types/activity';
import { GeneratorOptions } from '../../types/core';

export interface MazeCell {
  x: number;
  y: number;
  top: boolean;
  left: boolean;
  bottom: boolean;
  right: boolean;
}

export interface MazePoint {
  x: number;
  y: number;
}

export interface MazeCheckpoint {
  order: number;
  x: number;
  y: number;
  label: string;
}

export type MazeTheme = 'uzay' | 'orman' | 'hazine' | 'deniz' | 'sehir' | 'klasik';
export type MazePattern = 'standart' | 'kisa_yol' | 'uzun_rota';

export interface ProceduralMazeItem {
  id: string;
  title: string;
  width: number;
  height: number;
  theme: MazeTheme;
  wallThickness: 'ince' | 'normal' | 'kalin';
  mazePattern: MazePattern;
  showSolutionHint: boolean;
  showCoordinates: boolean;
  includeCheckpoints: boolean;
  checkpoints: MazeCheckpoint[];
  seed: number;
  cells: MazeCell[][];
  solutionPath: MazePoint[];
  solutionLength: number;
  estimatedMinutes: number;
}

export interface ProceduralMazeData {
  id: string;
  activityType: ActivityType;
  title: string;
  instruction: string;
  pedagogicalNote: string;
  difficulty: string;
  printProfile: 'worksheet';
  singlePageFit: boolean;
  includeTimerBox: boolean;
  includeSelfEval: boolean;
  showCoordinates: boolean;
  theme: MazeTheme;
  items: ProceduralMazeItem[];
}

const THEME_LABELS: Record<MazeTheme, string> = {
  uzay: 'Uzay İstasyonuna Ulaş',
  orman: 'Orman Patikasından Çık',
  hazine: 'Hazine Sandığını Bul',
  deniz: 'Adadaki Hazneye Yüz',
  sehir: 'Okula Güvenle Ulaş',
  klasik: 'Çıkış Kapısına Ulaş',
};

const THEME_CHECKPOINT_ICONS: Record<MazeTheme, string[]> = {
  uzay: ['✦', '🛰', '☄'],
  orman: ['🍄', '🌰', '🍃'],
  hazine: ['🗝', '🪙', '⭐'],
  deniz: ['🐚', '⭐', '🪸'],
  sehir: ['🚦', '⛽', '⭐'],
  klasik: ['●', '◆', '★'],
};

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function carveExtraLoops(cells: MazeCell[][], width: number, height: number, seed: number, ratio: number): void {
  const rand = createSeededRandom(seed + 997);
  const candidates = Math.max(1, Math.floor(width * height * ratio));

  for (let i = 0; i < candidates; i++) {
    const x = 1 + Math.floor(rand() * Math.max(1, width - 2));
    const y = 1 + Math.floor(rand() * Math.max(1, height - 2));
    const cell = cells[y]?.[x];
    if (!cell) continue;

    if (rand() > 0.5 && x + 1 < width && cell.right) {
      cell.right = false;
      cells[y][x + 1].left = false;
    } else if (y + 1 < height && cell.bottom) {
      cell.bottom = false;
      cells[y + 1][x].top = false;
    }
  }
}

export function solveMazeBFS(cells: MazeCell[][], width: number, height: number): MazePoint[] {
  const queue: MazePoint[][] = [[{ x: 0, y: 0 }]];
  const visited = new Set<string>(['0,0']);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const curr = path[path.length - 1];
    if (curr.x === width - 1 && curr.y === height - 1) {
      return path;
    }

    const cell = cells[curr.y]?.[curr.x];
    if (!cell) continue;

    const neighbors: Array<{ nx: number; ny: number; blocked: boolean }> = [
      { nx: curr.x, ny: curr.y - 1, blocked: cell.top },
      { nx: curr.x + 1, ny: curr.y, blocked: cell.right },
      { nx: curr.x, ny: curr.y + 1, blocked: cell.bottom },
      { nx: curr.x - 1, ny: curr.y, blocked: cell.left },
    ];

    for (const { nx, ny, blocked } of neighbors) {
      if (blocked || nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const key = `${nx},${ny}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push([...path, { x: nx, y: ny }]);
      }
    }
  }
  return [];
}

function buildCheckpoints(path: MazePoint[], theme: MazeTheme, targetCount: number): MazeCheckpoint[] {
  if (path.length < 5 || targetCount <= 0) return [];
  const icons = THEME_CHECKPOINT_ICONS[theme] || THEME_CHECKPOINT_ICONS.klasik;
  const result: MazeCheckpoint[] = [];

  for (let i = 1; i <= targetCount; i++) {
    const idx = Math.floor((path.length - 1) * (i / (targetCount + 1)));
    const pt = path[idx];
    if (!pt) continue;
    if (pt.x === 0 && pt.y === 0) continue;
    result.push({
      order: i,
      x: pt.x,
      y: pt.y,
      label: icons[(i - 1) % icons.length] || String(i),
    });
  }
  return result;
}

export const generateOfflineProceduralMaze = async (
  options: GeneratorOptions
): Promise<ProceduralMazeData[]> => {
  const customParams = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const count = Math.min(Math.max(Number(options.itemCount) || 2, 1), 4);
  const rawTheme = (options.mazeTheme || customParams.mazeTheme || 'hazine') as string;
  const theme: MazeTheme = (['uzay', 'orman', 'hazine', 'deniz', 'sehir', 'klasik'].includes(rawTheme)
    ? rawTheme
    : 'hazine') as MazeTheme;
  const rawThickness = (options.wallThickness || customParams.wallThickness || 'normal') as string;
  const wallThickness: ProceduralMazeItem['wallThickness'] = (
    ['ince', 'normal', 'kalin'].includes(rawThickness) ? rawThickness : 'normal'
  ) as ProceduralMazeItem['wallThickness'];
  const rawPattern = (customParams.mazePattern || 'standart') as string;
  const mazePattern: MazePattern = (
    ['standart', 'kisa_yol', 'uzun_rota'].includes(rawPattern) ? rawPattern : 'standart'
  ) as MazePattern;

  const showSolutionHint = Boolean(options.showSolutionHint ?? customParams.showSolutionHint);
  const showCoordinates = Boolean(customParams.showCoordinates);
  const includeCheckpoints =
    customParams.includeCheckpoints !== undefined ? Boolean(customParams.includeCheckpoints) : true;
  const includeTimerBox =
    customParams.includeTimerBox !== undefined ? Boolean(customParams.includeTimerBox) : true;
  const includeSelfEval =
    customParams.includeSelfEval !== undefined ? Boolean(customParams.includeSelfEval) : true;
  const customTitle = typeof customParams.customTitle === 'string' ? customParams.customTitle.trim() : '';

  const sizeMap: Record<string, { w: number; h: number }> = {
    'Çok Kolay': { w: 7, h: 7 },
    Başlangıç: { w: 7, h: 7 },
    Kolay: { w: 9, h: 9 },
    Orta: { w: 12, h: 12 },
    Zor: { w: 16, h: 16 },
    Uzman: { w: 20, h: 20 },
  };

  const baseSize = sizeMap[difficulty] || { w: 12, h: 12 };
  const requestedW = Number(options.mazeWidth) || Number(customParams.mazeWidth) || baseSize.w;
  const requestedH = Number(options.mazeHeight) || Number(customParams.mazeHeight) || baseSize.h;
  const width = Math.min(Math.max(requestedW, 5), 24);
  const height = Math.min(Math.max(requestedH, 5), 24);
  const seedBase = Number(options.seed) || Math.floor(Math.random() * 100000);
  const checkpointTarget = count === 4 ? 2 : 3;

  const items: ProceduralMazeItem[] = Array.from({ length: count }, (_, idx) => {
    const itemSeed = mazePattern === 'uzun_rota' ? seedBase + idx * 97 + 13 : seedBase + idx * 37;
    const cells = generateMaze(width, height, true, itemSeed) as MazeCell[][];

    if (mazePattern === 'kisa_yol') {
      carveExtraLoops(cells, width, height, itemSeed, 0.08);
    }

    const fullPath = solveMazeBFS(cells, width, height);
    const checkpoints = includeCheckpoints ? buildCheckpoints(fullPath, theme, checkpointTarget) : [];
    const estimatedMinutes = Math.max(1, Math.round((width * height) / 48));

    return {
      id: `maze-${idx + 1}`,
      title: `${idx + 1}. ${THEME_LABELS[theme]}`,
      width,
      height,
      theme,
      wallThickness,
      mazePattern,
      showSolutionHint,
      showCoordinates,
      includeCheckpoints,
      checkpoints,
      seed: itemSeed,
      cells,
      solutionPath: showSolutionHint ? fullPath : [],
      solutionLength: fullPath.length,
      estimatedMinutes,
    };
  });

  const profileObj = options.studentProfile as { learningDisabilityProfile?: string } | undefined;
  const profileNote =
    profileObj?.learningDisabilityProfile === 'dyslexia'
      ? 'Disleksi desteği odaklı yüksek kontrastlı duvarlar ve net başlangıç-bitiş işaretleriyle görsel tarama yükü dengelenmiştir.'
      : profileObj?.learningDisabilityProfile === 'adhd'
      ? 'DEHB desteği odaklı ara kontrol noktaları sayesinde öğrenci görev boyunca mikro-ödüllerle odaklanmasını sürdürür.'
      : 'Görsel-mekansal çalışma belleğini, ince motor kontrolü (grafomotor) ve yürütücü işlevlerden planlama becerisini destekler.';

  return [
    {
      id: `procedural-maze-${Date.now()}`,
      activityType: ActivityType.PROCEDURAL_MAZE,
      title: customTitle || 'Prosedürel Labirent — Görsel Tarama ve Planlama',
      instruction: includeCheckpoints
        ? 'Başlangıç noktasından (GİRİŞ) başlayarak duvarlara çarpmadan ara kontrol noktalarını takip et ve çıkışa (ÇIKIŞ) ulaşan yolu çiz.'
        : 'Başlangıç noktasından (GİRİŞ) başlayarak duvarlara çarpmadan çıkış noktasına (ÇIKIŞ) ulaşan yolu kaleminle çiz.',
      pedagogicalNote: `${profileNote} (${width}×${height} ızgara, ${mazePattern === 'kisa_yol' ? 'çoklu geçişli döngülü' : mazePattern === 'uzun_rota' ? 'genişletilmiş rota' : 'tek çözüm yollu'} yapı).`,
      difficulty,
      printProfile: 'worksheet',
      singlePageFit: true,
      includeTimerBox,
      includeSelfEval,
      showCoordinates,
      theme,
      items,
    },
  ];
};
