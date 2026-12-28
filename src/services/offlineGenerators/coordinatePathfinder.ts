import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export type PathfinderTheme = 'hazine' | 'uzay' | 'orman' | 'klasik';
export type PathfinderArrow = '↑' | '↓' | '←' | '→';

export interface GridCoord {
  x: number;
  y: number;
  label: string;
}

export interface GridLandmark extends GridCoord {
  icon: string;
  name: string;
}

export interface PathfinderTask {
  index: number;
  start: GridCoord;
  end: GridCoord;
  arrows: PathfinderArrow[];
  arrowText: string;
  startIcon?: string;
  endIcon?: string;
}

export interface CoordinatePathfinderPayload {
  gridSize: number;
  mode: 'follow-code' | 'write-code';
  theme: PathfinderTheme;
  includeObstacles: boolean;
  includeCollectibles: boolean;
  showAnswerKey: boolean;
  includeSelfEval: boolean;
  obstacles: GridCoord[];
  landmarks: GridLandmark[];
  tasks: PathfinderTask[];
}

const COLS = 'ABCDEFGH';

const THEME_ICONS: Record<PathfinderTheme, Array<{ icon: string; name: string }>> = {
  hazine: [
    { icon: '💎', name: 'Elmas' },
    { icon: '🗝', name: 'Anahtar' },
    { icon: '🧭', name: 'Pusula' },
    { icon: '🏴', name: 'Bayrak' },
    { icon: '🪙', name: 'Altın' },
    { icon: '⛵', name: 'Gemi' },
  ],
  uzay: [
    { icon: '🚀', name: 'Roket' },
    { icon: '🪐', name: 'Gezegen' },
    { icon: '🛰', name: 'Uydu' },
    { icon: '⭐', name: 'Yıldız' },
    { icon: '🌙', name: 'Ay' },
    { icon: '☄', name: 'Kuyruklu Yıldız' },
  ],
  orman: [
    { icon: '⛺', name: 'Çadır' },
    { icon: '🌲', name: 'Çam' },
    { icon: '🦊', name: 'Tilki' },
    { icon: '🍄', name: 'Mantar' },
    { icon: '🦉', name: 'Baykuş' },
    { icon: '🔥', name: 'Kamp Ateşi' },
  ],
  klasik: [
    { icon: '★', name: 'Yıldız' },
    { icon: '◆', name: 'Elmas' },
    { icon: '●', name: 'Daire' },
    { icon: '▲', name: 'Üçgen' },
    { icon: '■', name: 'Kare' },
    { icon: '♥', name: 'Kalp' },
  ],
};

function toCoord(x: number, y: number): GridCoord {
  return { x, y, label: `${COLS[x] || x + 1}${y + 1}` };
}

function createValidPath(
  startX: number,
  startY: number,
  gridSize: number,
  steps: number,
  blocked: Set<string>,
  seed: number
): { endX: number; endY: number; arrows: PathfinderArrow[] } {
  const dirs: Array<{ dx: number; dy: number; arrow: PathfinderArrow }> = [
    { dx: 1, dy: 0, arrow: '→' },
    { dx: 0, dy: 1, arrow: '↓' },
    { dx: -1, dy: 0, arrow: '←' },
    { dx: 0, dy: -1, arrow: '↑' },
  ];

  let x = startX;
  let y = startY;
  let lastArrow: PathfinderArrow | null = null;
  const arrows: PathfinderArrow[] = [];

  const opposite: Record<PathfinderArrow, PathfinderArrow> = {
    '→': '←',
    '←': '→',
    '↓': '↑',
    '↑': '↓',
  };

  for (let s = 0; s < steps; s++) {
    const valid = dirs.filter((d) => {
      const nx = x + d.dx;
      const ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= gridSize || ny >= gridSize) return false;
      if (blocked.has(`${nx},${ny}`)) return false;
      if (lastArrow && d.arrow === opposite[lastArrow]) return false;
      return true;
    });

    if (valid.length === 0) break;
    const pick = valid[(seed + s * 3 + x + y) % valid.length];
    x += pick.dx;
    y += pick.dy;
    arrows.push(pick.arrow);
    lastArrow = pick.arrow;
  }

  return { endX: x, endY: y, arrows };
}

export const generateOfflineCoordinatePathfinder = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const rawGrid = Number(cp.gridSize);
  const gridSize = rawGrid === 5 ? 5 : rawGrid === 8 ? 8 : difficulty === 'Zor' ? 8 : 6;
  const mode: 'follow-code' | 'write-code' = cp.mode === 'write-code' ? 'write-code' : 'follow-code';
  const rawTheme = String(cp.theme || 'hazine');
  const theme: PathfinderTheme = (
    ['hazine', 'uzay', 'orman', 'klasik'].includes(rawTheme) ? rawTheme : 'hazine'
  ) as PathfinderTheme;
  const itemCount = Math.min(Math.max(resolveCompactCount(options, difficulty === 'Kolay' ? 4 : 5), 3), 6);
  const includeObstacles = cp.includeObstacles !== undefined ? Boolean(cp.includeObstacles) : true;
  const includeCollectibles = cp.includeCollectibles !== undefined ? Boolean(cp.includeCollectibles) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = typeof cp.customTitle === 'string' && cp.customTitle.trim() ? cp.customTitle.trim() : '';

  const obstacleCandidates: Array<[number, number]> = [
    [2, 1],
    [gridSize - 2, 2],
    [1, gridSize - 2],
    [Math.floor(gridSize / 2), Math.floor(gridSize / 2)],
  ];
  const obstacleCount = includeObstacles ? (gridSize >= 8 ? 4 : gridSize >= 6 ? 3 : 2) : 0;
  const obstacles: GridCoord[] = obstacleCandidates
    .slice(0, obstacleCount)
    .filter(([x, y]) => x >= 0 && y >= 0 && x < gridSize && y < gridSize)
    .map(([x, y]) => toCoord(x, y));

  const blockedSet = new Set(obstacles.map((o) => `${o.x},${o.y}`));
  const iconPool = THEME_ICONS[theme];
  const stepLength = difficulty === 'Kolay' ? 3 : difficulty === 'Zor' ? 6 : 5;

  const startPositions: Array<[number, number]> = [
    [0, 0],
    [1, 1],
    [gridSize - 1, 0],
    [0, gridSize - 1],
    [2, 2],
    [gridSize - 2, gridSize - 2],
  ];

  const tasks: PathfinderTask[] = [];
  const landmarks: GridLandmark[] = [];
  const usedLandmarkCoords = new Set<string>();

  for (let i = 0; i < itemCount; i++) {
    let [sx, sy] = startPositions[i % startPositions.length];
    if (blockedSet.has(`${sx},${sy}`)) {
      sx = 0;
      sy = Math.min(i, gridSize - 1);
    }

    const { endX, endY, arrows } = createValidPath(sx, sy, gridSize, stepLength, blockedSet, i * 7 + 1);
    const start = toCoord(sx, sy);
    const end = toCoord(endX, endY);
    const endIcon = iconPool[i % iconPool.length];

    if (includeCollectibles && !usedLandmarkCoords.has(`${end.x},${end.y}`)) {
      usedLandmarkCoords.add(`${end.x},${end.y}`);
      landmarks.push({ ...end, icon: endIcon.icon, name: endIcon.name });
    }

    tasks.push({
      index: i + 1,
      start,
      end,
      arrows,
      arrowText: arrows.join(' '),
      endIcon: includeCollectibles ? endIcon.icon : undefined,
    });
  }

  const rows =
    mode === 'write-code'
      ? tasks.map((t) => [t.start.label, t.end.label, '____________________'])
      : tasks.map((t) => [t.start.label, t.arrowText, '____']);

  const title = customTitle || 'Koordinat & Yönlü Yol Bulucu';
  const worksheet = buildCompactWorksheet({
    title,
    instruction:
      mode === 'write-code'
        ? `${gridSize}×${gridSize} koordinat düzleminde başlangıç karesinden hedefe ulaşmak için yön oklarını (↑ ↓ ← →) sırayla yazın.`
        : `${gridSize}×${gridSize} koordinat düzleminde başlangıç karesinden yön oklarını takip edin ve ulaştığınız hedef koordinatı yazın.`,
    pedagogicalNote: 'Koordinat ve yön takibi, görsel-mekansal yönelim, dikkat sürdürme ve algoritmik adım planlama becerilerini pekiştirir.',
    difficulty,
    targetSkills: ['Koordinat Okuma', 'Yön Takibi', 'Algoritmik Düşünme'],
    blocks: [
      {
        type: 'header',
        content: {
          title,
          subtitle: `Zorluk: ${difficulty} · ${gridSize}×${gridSize} · ${mode === 'write-code' ? 'Rota Yaz' : 'Rota İzle'}`,
        },
      },
      {
        type: 'table',
        content: {
          headers:
            mode === 'write-code'
              ? ['Başlangıç', 'Hedef', 'Senin Rota Kodun']
              : ['Başlangıç', 'Rota Kodu', 'Hedef Koordinat'],
          rows,
        },
      },
    ],
  });

  const payload: CoordinatePathfinderPayload = {
    gridSize,
    mode,
    theme,
    includeObstacles,
    includeCollectibles,
    showAnswerKey,
    includeSelfEval,
    obstacles,
    landmarks,
    tasks,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    coordinatePathfinderData: CoordinatePathfinderPayload;
  };
  enriched.activityType = ActivityType.COORDINATE_PATHFINDER;
  enriched.coordinatePathfinderData = payload;

  return [enriched];
};
