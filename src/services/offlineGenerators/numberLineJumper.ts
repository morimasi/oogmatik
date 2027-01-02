import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export interface NumberLineJumpItem {
  id: string;
  start: number;
  jumps: number[];
  end: number;
}

export interface NumberLineJumperPayload {
  range: string;
  min: number;
  max: number;
  items: NumberLineJumpItem[];
  showGuideTicks: boolean;
  includeHints: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  difficulty: string;
}

const RANGE_ROWS: Record<string, string[][]> = {
  '0-20': [
    ['3', '+2, +2', '____'],
    ['5', '+5, +3', '____'],
    ['12', '-2, -3', '____'],
    ['8', '+4, +4', '____'],
    ['19', '-5, -4', '____'],
    ['6', '+5, +5', '____'],
    ['15', '-3, -2', '____'],
    ['2', '+6, +4', '____'],
  ],
  '0-100': [
    ['24', '+10, +10', '____'],
    ['35', '+10, +5', '____'],
    ['48', '+10, +10, +10', '____'],
    ['62', '-10, -10', '____'],
    ['80', '-10, -5', '____'],
    ['15', '+20, +5', '____'],
    ['90', '-20, -10', '____'],
    ['42', '+10, +8', '____'],
  ],
  '0-1000': [
    ['150', '+100, +50', '____'],
    ['240', '+100, +100', '____'],
    ['520', '-100, -20', '____'],
    ['380', '+200, +50', '____'],
    ['860', '-200, -60', '____'],
    ['410', '+150, +40', '____'],
    ['700', '-150, -50', '____'],
    ['625', '+100, +75', '____'],
  ],
};

const parseJumps = (text: string): number[] =>
  text
    .split(',')
    .map((part) => Number(part.trim().replace('−', '-')))
    .filter((n) => Number.isFinite(n) && n !== 0);

export const generateOfflineNumberLineJumper = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.numberLineJumper && typeof opts.numberLineJumper === 'object' ? opts.numberLineJumper : {}) as Record<string, unknown>;
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };
  const difficulty = String(pick('difficulty', 'Orta'));
  const rawRange = String(pick('range', '0-100'));
  const range = RANGE_ROWS[rawRange] ? rawRange : '0-100';
  const rawCount = Number(pick('itemCount', NaN));
  const count = Number.isFinite(rawCount) && rawCount > 0
    ? Math.min(Math.max(Math.round(rawCount), 1), 8)
    : resolveCompactCount(options, 5);
  const rows = (RANGE_ROWS[range] || RANGE_ROWS['0-100']).slice(0, count).map((row) => [...row]);
  const [min, max] = range.split('-').map(Number);

  const items: NumberLineJumpItem[] = rows.map((row, index) => {
    const start = Number(row[0]) || min;
    const jumps = parseJumps(row[1]);
    return {
      id: `nlj_${index + 1}`,
      start,
      jumps,
      end: start + jumps.reduce((sum, jump) => sum + jump, 0),
    };
  });

  const showGuideTicks = pick<boolean>('showGuideTicks', true) !== false;
  const includeHints = pick<boolean>('includeHints', true) !== false;
  const includeSelfEval = pick<boolean>('includeSelfEval', true) !== false;
  const showAnswerKey = Boolean(pick('showAnswerKey', false));

  const worksheet = buildCompactWorksheet({
    title: 'Sayı Doğrusu Zıplama & Tahmin',
    instruction: `Sayı doğrusu (${range}) üzerinde başlangıç sayısından verilen zıplamaları yaparak hedef sayıyı bulun.`,
    pedagogicalNote:
      'Sayı doğrusu üzerinde zıplama, diskalkuli desteğine ihtiyacı olan öğrencilerde sayı hissini ve onluk geçişlerini somutlaştırır.',
    difficulty,
    targetSkills: ['Sayı Hissi', 'Zihinden Toplama/Çıkarma', 'Tahmin'],
    options,
    blocks: [
      {
        type: 'header',
        content: {
          title: 'Sayı Doğrusu Zıplama & Tahmin',
          subtitle: `Zorluk: ${difficulty} · Aralık: ${range}`,
        },
      },
      {
        type: 'table',
        content: { headers: ['Başlangıç Sayısı', 'Zıplama Adımları', 'Ulaşılan Sayı'], rows },
      },
    ],
  });

  const payload: NumberLineJumperPayload = {
    range,
    min,
    max,
    items,
    showGuideTicks,
    includeHints,
    includeSelfEval,
    showAnswerKey,
    difficulty,
  };

  const page = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    numberLineJumperData: NumberLineJumperPayload;
  };
  page.activityType = ActivityType.NUMBER_LINE_JUMPER;
  page.numberLineJumperData = payload;

  return [page];
};
