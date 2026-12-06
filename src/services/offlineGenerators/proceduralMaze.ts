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

export interface ProceduralMazeItem {
  id: string;
  title: string;
  width: number;
  height: number;
  theme: 'uzay' | 'orman' | 'hazine' | 'klasik';
  wallThickness: 'ince' | 'normal' | 'kalin';
  showSolutionHint: boolean;
  seed: number;
  cells: MazeCell[][];
  solutionPath: MazePoint[];
}

export interface ProceduralMazeData {
  id: string;
  activityType: ActivityType;
  title: string;
  instruction: string;
  pedagogicalNote: string;
  difficulty: string;
  items: ProceduralMazeItem[];
}

const THEME_LABELS: Record<ProceduralMazeItem['theme'], string> = {
  uzay: 'Uzay İstasyonuna Ulaş',
  orman: 'Orman Patikasından Çık',
  hazine: 'Hazine Sandığını Bul',
  klasik: 'Çıkış Kapısına Ulaş',
};

function solveMazeBFS(cells: MazeCell[][], width: number, height: number): MazePoint[] {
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

export const generateOfflineProceduralMaze = async (
  options: GeneratorOptions
): Promise<ProceduralMazeData[]> => {
  const difficulty = options.difficulty || 'Orta';
  const count = Math.min(Math.max(Number(options.itemCount) || 2, 1), 4);
  const theme = (options.mazeTheme as ProceduralMazeItem['theme']) || 'hazine';
  const wallThickness = (options.wallThickness as ProceduralMazeItem['wallThickness']) || 'normal';
  const showSolutionHint = Boolean(options.showSolutionHint);

  const sizeMap: Record<string, { w: number; h: number }> = {
    'Çok Kolay': { w: 7, h: 7 },
    Kolay: { w: 9, h: 9 },
    Orta: { w: 12, h: 12 },
    Zor: { w: 16, h: 16 },
    Uzman: { w: 20, h: 20 },
  };

  const baseSize = sizeMap[difficulty] || { w: 12, h: 12 };
  const width = Math.min(Math.max(Number(options.mazeWidth) || baseSize.w, 5), 24);
  const height = Math.min(Math.max(Number(options.mazeHeight) || baseSize.h, 5), 24);
  const seedBase = Number(options.seed) || Math.floor(Math.random() * 100000);

  const items: ProceduralMazeItem[] = Array.from({ length: count }, (_, idx) => {
    const itemSeed = seedBase + idx * 37;
    const cells = generateMaze(width, height, true, itemSeed) as MazeCell[][];
    const solutionPath = showSolutionHint ? solveMazeBFS(cells, width, height) : [];
    return {
      id: `maze-${idx + 1}`,
      title: `${idx + 1}. ${THEME_LABELS[theme]}`,
      width,
      height,
      theme,
      wallThickness,
      showSolutionHint,
      seed: itemSeed,
      cells,
      solutionPath,
    };
  });

  return [
    {
      id: `procedural-maze-${Date.now()}`,
      activityType: ActivityType.PROCEDURAL_MAZE,
      title: 'Prosedürel Labirent — Görsel Tarama ve Planlama',
      instruction:
        'Başlangıç noktasından (GİRİŞ) başlayarak duvarlara çarpmadan çıkış noktasına (ÇIKIŞ) ulaşan yolu kaleminle çiz.',
      pedagogicalNote:
        'Prosedürel labirentler görsel-mekansal çalışma belleğini, ince motor kontrolü (grafomotor) ve yürütücü işlevlerden planlama becerisini destekler.',
      difficulty,
      items,
    },
  ];
};
