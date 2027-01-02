import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet } from './compactSheetHelper';

export interface LogicalDeductionSolutionRow {
  entity: string;
  lesson: string;
  color: string;
}

export interface LogicalDeductionPayload {
  matrixSize: '3x3' | '4x4';
  entities: string[];
  lessons: string[];
  colors: string[];
  clues: string[];
  solution: LogicalDeductionSolutionRow[];
  includeEliminationGrid: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  difficulty: string;
}

const PROBLEMS: Record<'3x3' | '4x4', Omit<LogicalDeductionPayload, 'matrixSize' | 'includeEliminationGrid' | 'includeSelfEval' | 'showAnswerKey' | 'difficulty'>> = {
  '3x3': {
    entities: ['Ali', 'Ayşe', 'Can'],
    lessons: ['Matematik', 'Fen', 'Türkçe'],
    colors: ['Mavi', 'Kırmızı', 'Sarı'],
    clues: [
      "1) Ayşe Fen dersini seçer.",
      "2) Ayşe'nin en sevdiği renk Mavi'dir.",
      "3) Ali Matematik dersini seçmez.",
      "4) Can'ın sevdiği renk Sarı değildir.",
    ],
    solution: [
      { entity: 'Ali', lesson: 'Türkçe', color: 'Sarı' },
      { entity: 'Ayşe', lesson: 'Fen', color: 'Mavi' },
      { entity: 'Can', lesson: 'Matematik', color: 'Kırmızı' },
    ],
  },
  '4x4': {
    entities: ['Ali', 'Ayşe', 'Can', 'Deniz'],
    lessons: ['Matematik', 'Fen', 'Türkçe', 'Müzik'],
    colors: ['Mavi', 'Kırmızı', 'Sarı', 'Yeşil'],
    clues: [
      '1) Ayşe Fen dersini seçer.',
      "2) Ayşe'nin en sevdiği renk Mavi'dir.",
      '3) Deniz Müzik dersini seçer.',
      "4) Deniz'in en sevdiği renk Yeşil'dir.",
      "5) Can'ın en sevdiği renk Kırmızı'dır.",
      '6) Ali Türkçe dersini seçer.',
    ],
    solution: [
      { entity: 'Ali', lesson: 'Türkçe', color: 'Sarı' },
      { entity: 'Ayşe', lesson: 'Fen', color: 'Mavi' },
      { entity: 'Can', lesson: 'Matematik', color: 'Kırmızı' },
      { entity: 'Deniz', lesson: 'Müzik', color: 'Yeşil' },
    ],
  },
};

export const generateOfflineLogicalDeductionMatrix = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.logicalDeductionMatrix && typeof opts.logicalDeductionMatrix === 'object' ? opts.logicalDeductionMatrix : {}) as Record<string, unknown>;
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };
  const difficulty = String(pick('difficulty', 'Orta'));
  const rawSize = String(pick('matrixSize', difficulty === 'Zor' ? '4x4' : '3x3'));
  const matrixSize: '3x3' | '4x4' = rawSize === '4x4' ? '4x4' : '3x3';
  const problem = PROBLEMS[matrixSize];
  const rows = problem.entities.map((entity) => [entity, '________', '________']);
  const clueText = `İpuçları: ${problem.clues.join(' ')}`;

  const worksheet = buildCompactWorksheet({
    title: 'Çoklu İpucu Mantık Matrisi',
    instruction: 'İpuçlarını okuyarak her öğrencinin sevdiği dersi ve rengi eşleştirin.',
    pedagogicalNote:
      'Eleme matrisi, çoklu bilgiyi aynı anda tutup sistematik çıkarım yapma (yürütücü işlev) becerisini geliştirir.',
    difficulty,
    targetSkills: ['Mantıksal Çıkarım', 'Eleme Stratejisi', 'Dikkat'],
    options,
    blocks: [
      {
        type: 'header',
        content: { title: 'Çoklu İpucu Mantık Matrisi', subtitle: `Zorluk: ${difficulty} · Matris: ${matrixSize}` },
      },
      { type: 'text', content: { text: clueText } },
      {
        type: 'table',
        content: { headers: ['Öğrenci', 'Sevdiği Ders', 'Sevdiği Renk'], rows },
      },
    ],
  });

  const payload: LogicalDeductionPayload = {
    matrixSize,
    ...problem,
    includeEliminationGrid: pick<boolean>('includeEliminationGrid', true) !== false,
    includeSelfEval: pick<boolean>('includeSelfEval', true) !== false,
    showAnswerKey: Boolean(pick('showAnswerKey', false)),
    difficulty,
  };

  const page = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    logicalDeductionData: LogicalDeductionPayload;
  };
  page.activityType = ActivityType.LOGICAL_DEDUCTION_MATRIX;
  page.logicalDeductionData = payload;

  return [page];
};
