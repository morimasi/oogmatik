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
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.infographicMultiplicationMap && typeof opts.infographicMultiplicationMap === 'object' ? opts.infographicMultiplicationMap : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };
  const difficulty = String(pick('difficulty', 'Orta'));
  const size = normalizeSize(pick('tableSize', '10x10'));
  const rawTableMode = String(pick('tableMode', 'filled'));
  const tableMode: 'filled' | 'practice' = rawTableMode === 'practice' ? 'practice' : 'filled';
  const rawHighlight = String(pick('highlightMode', 'row'));
  const highlightMode: 'row' | 'diagonal' | 'none' = ['row', 'diagonal', 'none'].includes(rawHighlight)
    ? (rawHighlight as 'row' | 'diagonal' | 'none')
    : 'row';
  const layoutStyle = normalizeLayout(pick('layoutStyle', 'dyslexic-high-contrast'));
  const rawRhythm = Number(pick('itemCount', 3));
  const rhythmCount = Math.min(Math.max(Number.isFinite(rawRhythm) && rawRhythm > 0 ? Math.round(rawRhythm) : 3, 2), 4);
  const includeRhythmPattern = pick<boolean>('includeRhythmPattern', true) !== false;
  const rhythmTargets = includeRhythmPattern ? [2, 3, 4, 5].slice(0, rhythmCount) : [];

  const payload: InfographicMultiplicationMapPayload = {
    size,
    tableMode,
    highlightMode,
    includeRhythmPattern,
    rhythmTargets,
    blankCells: tableMode === 'practice' ? buildBlankCells(size) : [],
    layoutStyle,
    includeSummaryBox: pick<boolean>('includeSummaryBox', true) !== false,
    includeSelfEval: pick<boolean>('includeSelfEval', true) !== false,
    showAnswerKey: Boolean(pick('showAnswerKey', false)),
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
