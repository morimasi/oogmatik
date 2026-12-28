import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export type CellCoord = [number, number];
export type RotationAngle = 90 | 180 | 270;

export interface RotationOptionItem {
  label: 'A' | 'B' | 'C' | 'D';
  cells: CellCoord[];
  isCorrect: boolean;
  isMirrorTrap?: boolean;
}

export interface MentalRotationQuestion {
  index: number;
  shapeName: string;
  targetAngle: RotationAngle;
  referenceCells: CellCoord[];
  accentColor: string;
  hasMirrorTrap: boolean;
  options: RotationOptionItem[];
  correctLabel: 'A' | 'B' | 'C' | 'D';
}

export interface MentalRotationPayload {
  rotationAngle: string;
  blockComplexity: 'simple' | 'medium' | 'mixed';
  colorMode: 'accent' | 'mono';
  includeMirrorTrap: boolean;
  showRotationArrow: boolean;
  showAnswerKey: boolean;
  includeSelfEval: boolean;
  questions: MentalRotationQuestion[];
}

interface PolyominoTemplate {
  name: string;
  tier: 'simple' | 'medium';
  cells: CellCoord[];
  color: string;
}

const POLYOMINO_TEMPLATES: PolyominoTemplate[] = [
  { name: 'L-Blok', tier: 'simple', cells: [[0, 0], [0, 1], [0, 2], [1, 2]], color: '#4F46E5' },
  { name: 'J-Blok', tier: 'simple', cells: [[1, 0], [1, 1], [1, 2], [0, 2]], color: '#0284C7' },
  { name: 'T-Blok', tier: 'simple', cells: [[0, 0], [1, 0], [2, 0], [1, 1]], color: '#0D9488' },
  { name: 'Z-Blok', tier: 'simple', cells: [[0, 0], [1, 0], [1, 1], [2, 1]], color: '#D97706' },
  { name: 'F-Blok', tier: 'medium', cells: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], color: '#7C3AED' },
  { name: 'P-Blok', tier: 'medium', cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], color: '#BE123C' },
  { name: 'U-Blok', tier: 'medium', cells: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]], color: '#059669' },
  { name: 'L+-Blok', tier: 'medium', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]], color: '#2563EB' },
];

export function normalizeCells(cells: CellCoord[]): CellCoord[] {
  const minX = Math.min(...cells.map((c) => c[0]));
  const minY = Math.min(...cells.map((c) => c[1]));
  return cells
    .map(([x, y]): CellCoord => [x - minX, y - minY])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

export function rotateCellsCW(cells: CellCoord[], angle: RotationAngle | 0): CellCoord[] {
  if (angle === 0) return normalizeCells(cells);
  let out: CellCoord[] = cells.map(([x, y]) => [x, y]);
  const steps = angle / 90;
  for (let i = 0; i < steps; i++) {
    out = out.map(([x, y]) => [-y, x]);
  }
  return normalizeCells(out);
}

export function mirrorCellsX(cells: CellCoord[]): CellCoord[] {
  return normalizeCells(cells.map(([x, y]) => [-x, y]));
}

function cellsSignature(cells: CellCoord[]): string {
  return normalizeCells(cells).map(([x, y]) => `${x},${y}`).join('|');
}

export const generateOfflineMentalRotationBlocks = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const count = resolveCompactCount(options, 6);
  const rotationAngle = String(cp.rotationAngle || 'mixed');
  const rawComplexity = String(cp.blockComplexity || 'mixed');
  const blockComplexity: 'simple' | 'medium' | 'mixed' =
    rawComplexity === 'simple' || rawComplexity === 'medium' ? rawComplexity : 'mixed';
  const colorMode: 'accent' | 'mono' = cp.colorMode === 'mono' ? 'mono' : 'accent';
  const includeMirrorTrap = cp.includeMirrorTrap !== false && difficulty !== 'Kolay';
  const showRotationArrow = cp.showRotationArrow !== undefined ? Boolean(cp.showRotationArrow) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = typeof cp.customTitle === 'string' && cp.customTitle.trim() ? cp.customTitle.trim() : '';

  const templatePool =
    blockComplexity === 'mixed'
      ? POLYOMINO_TEMPLATES
      : POLYOMINO_TEMPLATES.filter((t) => t.tier === blockComplexity);

  const angleFor = (idx: number): RotationAngle => {
    if (rotationAngle === '90') return 90;
    if (rotationAngle === '180') return 180;
    if (rotationAngle === '270') return 270;
    const mixed: RotationAngle[] = [90, 180, 270];
    return mixed[idx % mixed.length];
  };

  const labels: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

  const questions: MentalRotationQuestion[] = Array.from({ length: count }, (_, idx) => {
    const tpl = templatePool[idx % templatePool.length];
    const targetAngle = angleFor(idx);
    const refCells = normalizeCells(tpl.cells);
    const correctCells = rotateCellsCW(refCells, targetAngle);
    const correctSig = cellsSignature(correctCells);

    const usedSigs = new Set<string>([correctSig]);
    const distractorCandidates: Array<{ cells: CellCoord[]; isMirrorTrap?: boolean }> = [];

    if (includeMirrorTrap) {
      const mirrored = mirrorCellsX(correctCells);
      const mirSig = cellsSignature(mirrored);
      if (!usedSigs.has(mirSig)) {
        usedSigs.add(mirSig);
        distractorCandidates.push({ cells: mirrored, isMirrorTrap: true });
      }
    }

    const otherAngles: Array<RotationAngle | 0> = [0, 90, 180, 270].filter((a) => a !== targetAngle) as Array<RotationAngle | 0>;
    for (const a of otherAngles) {
      if (distractorCandidates.length >= 3) break;
      const cand = rotateCellsCW(refCells, a);
      const sig = cellsSignature(cand);
      if (!usedSigs.has(sig)) {
        usedSigs.add(sig);
        distractorCandidates.push({ cells: cand });
      }
    }

    // Fallback mirrored rotations if shape has symmetry (like T/U)
    for (const a of [0, 90, 180, 270] as Array<RotationAngle | 0>) {
      if (distractorCandidates.length >= 3) break;
      const cand = mirrorCellsX(rotateCellsCW(refCells, a));
      const sig = cellsSignature(cand);
      if (!usedSigs.has(sig)) {
        usedSigs.add(sig);
        distractorCandidates.push({ cells: cand, isMirrorTrap: true });
      }
    }

    while (distractorCandidates.length < 3) {
      distractorCandidates.push({ cells: refCells.slice(0, -1).concat([[refCells[0][0] + 1, refCells[0][1]]]) });
    }

    const rawOptions: Array<{ cells: CellCoord[]; isCorrect: boolean; isMirrorTrap?: boolean }> = [
      { cells: correctCells, isCorrect: true },
      ...distractorCandidates.slice(0, 3).map((d) => ({ ...d, isCorrect: false })),
    ];

    // Deterministic rotation of options so correct answer isn't always A
    const shift = (idx * 3 + 1) % 4;
    const rotatedOptions: RotationOptionItem[] = labels.map((label, i) => {
      const pick = rawOptions[(i + shift) % 4];
      return {
        label,
        cells: pick.cells,
        isCorrect: pick.isCorrect,
        isMirrorTrap: pick.isMirrorTrap,
      };
    });

    const correctOpt = rotatedOptions.find((o) => o.isCorrect)!;

    return {
      index: idx + 1,
      shapeName: tpl.name,
      targetAngle,
      referenceCells: refCells,
      accentColor: colorMode === 'mono' ? '#1E293B' : tpl.color,
      hasMirrorTrap: rotatedOptions.some((o) => o.isMirrorTrap),
      options: rotatedOptions,
      correctLabel: correctOpt.label,
    };
  });

  const rows = questions.map((q) => [
    `Soru ${q.index}: [ ${q.shapeName} ]`,
    q.hasMirrorTrap ? `${q.targetAngle}° Saat Yönü + Ayna Tuzağı` : `${q.targetAngle}° Saat Yönü`,
    'A   B   C   D',
  ]);

  const title = customTitle || 'Zihinsel Döndürme & Blok Perspektifi';
  const worksheet = buildCompactWorksheet({
    title,
    instruction: 'Soldaki referans bloğu zihninde belirtilen açıda saat yönünde (↻) döndür. Doğru eşleşen seçeneği (A, B, C veya D) yuvarlak içine al.',
    pedagogicalNote: 'Zihinsel döndürme görevleri görsel-mekansal çalışma belleğini, sağ-sol ayırt etme becerisini ve geometri algısını doğrudan geliştirir.',
    difficulty,
    targetSkills: ['Görsel-Mekansal Algı', 'Zihinsel Döndürme', 'Geometri'],
    blocks: [
      { type: 'header', content: { title, subtitle: `Zorluk: ${difficulty} · Açı: ${rotationAngle}` } },
      { type: 'table', content: { headers: ['Referans Blok', 'Döndürme Kuralı', 'Seçenekler'], rows } },
    ],
  });

  const payload: MentalRotationPayload = {
    rotationAngle,
    blockComplexity,
    colorMode,
    includeMirrorTrap,
    showRotationArrow,
    showAnswerKey,
    includeSelfEval,
    questions,
  };

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    mentalRotationData: MentalRotationPayload;
  };
  enriched.activityType = ActivityType.MENTAL_ROTATION_BLOCKS;
  enriched.mentalRotationData = payload;

  return [enriched];
};
