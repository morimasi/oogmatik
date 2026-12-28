import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';

export type MultiplicationTableSize = 5 | 10 | 12;

export interface MultiplicationBlankCell {
  r: number;
  c: number;
  answer: number;
}

export interface InfographicMultiplicationMapPayload {
  size: MultiplicationTableSize;
  tableMode: 'filled' | 'practice';
  highlightMode: 'row' | 'diagonal' | 'none';
  includeRhythmPattern: boolean;
  rhythmTargets: number[];
  blankCells: MultiplicationBlankCell[];
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  difficulty: string;
}

const normalizeSize = (raw: unknown): MultiplicationTableSize => {
  if (raw === '5x5' || raw === 5) return 5;
  if (raw === '12x12' || raw === 12) return 12;
  if (raw === '10x10' || raw === 10) return 10;
  return 10;
};

const normalizeLayout = (raw: unknown): InfographicMultiplicationMapPayload['layoutStyle'] =>
  raw === 'modern' || raw === 'minimal' ? raw : 'dyslexic-high-contrast';

const buildBlankCells = (size: number): MultiplicationBlankCell[] => {
  const cells: MultiplicationBlankCell[] = [];
  const seen = new Set<string>();
  for (let r = 2; r <= size; r++) {
    const anti = size - r + 1;
    const candidates: Array<[number, number]> = [
      [r, anti],
      [r, r],
    ];
    for (const [row, col] of candidates) {
      if (row >= 2 && col >= 2 && row <= size && col <= size && !seen.has(`${row},${col}`)) {
        seen.add(`${row},${col}`);
        cells.push({ r: row, c: col, answer: row * col });
      }
    }
  }
  return cells;
};

export const generateOfflineInfographicMultiplicationMap = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const size = normalizeSize(cp.tableSize);
  const tableMode: 'filled' | 'practice' = cp.tableMode === 'practice' ? 'practice' : 'filled';
  const rawHighlight = String(cp.highlightMode || 'row');
  const highlightMode: 'row' | 'diagonal' | 'none' = ['row', 'diagonal', 'none'].includes(rawHighlight)
    ? (rawHighlight as 'row' | 'diagonal' | 'none')
    : 'row';
  const layoutStyle = normalizeLayout(cp.layoutStyle);
  const rhythmCount = Math.min(Math.max(Number(options.itemCount) || 3, 2), 4);
  const rhythmTargets = [2, 3, 4, 5].slice(0, rhythmCount);

  const payload: InfographicMultiplicationMapPayload = {
    size,
    tableMode,
    highlightMode,
    includeRhythmPattern: cp.includeRhythmPattern !== false,
    rhythmTargets,
    blankCells: tableMode === 'practice' ? buildBlankCells(size) : [],
    layoutStyle,
    includeSummaryBox: cp.includeSummaryBox !== false,
    includeSelfEval: cp.includeSelfEval !== false,
    showAnswerKey: Boolean(cp.showAnswerKey),
    difficulty,
  };

  return [
    {
      id: `infographic_mult_map_${Date.now()}`,
      activityType: ActivityType.INFOGRAPHIC_MULTIPLICATION_MAP,
      title: `Çarpım Tablosu Haritası (${size} × ${size})`,
      instruction: 'Çarpım tablosunu inceleyin; ritmik sayma şeritlerindeki eksik sayıları tamamlayın.',
      difficulty,
      pedagogicalNote:
        'Renk kodlu çarpım tablosu, çarpma örüntülerini görsel olarak sunar ve işlem ezberi yerine anlamsal kavrayışı destekler.',
      targetSkills: ['Çarpma Kavramı', 'Örüntü Fark Etme', 'Ritmik Sayma'],
      printProfile: 'worksheet',
      singlePageFit: true,
      settings: { ...options },
      infographicMultiplicationMapData: payload,
    },
  ];
};
