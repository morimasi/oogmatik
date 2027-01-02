import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export type ScaleShape = 'circle' | 'triangle' | 'square';

export interface VisualEquationScaleItem {
  id: string;
  display: string;
  symbols: ScaleShape[];
  knownValues: Partial<Record<ScaleShape, number>>;
  total: number;
  unknownShape: ScaleShape | null;
  answer: number;
  isInequality: boolean;
  inequalityText?: string;
}

export interface VisualEquationScalePayload {
  maxWeight: number;
  includeInequality: boolean;
  includeBalanceVisuals: boolean;
  showStepHints: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  items: VisualEquationScaleItem[];
  difficulty: string;
}

const SHAPE_LABEL: Record<ScaleShape, string> = {
  circle: '●',
  triangle: '▲',
  square: '■',
};

const SHAPE_NAME: Record<ScaleShape, string> = {
  circle: 'Daire',
  triangle: 'Üçgen',
  square: 'Kare',
};

export const shapeLabel = (shape: ScaleShape): string => SHAPE_LABEL[shape];
export const shapeName = (shape: ScaleShape): string => SHAPE_NAME[shape];

interface BaseTemplate {
  symbols: ScaleShape[];
  totalBase: number;
  knownBase?: Partial<Record<ScaleShape, number>>;
  unknownShape: ScaleShape;
  answerBase: number;
  isMultiply?: boolean;
}

const BASE_TEMPLATES: BaseTemplate[] = [
  { symbols: ['circle', 'circle'], totalBase: 8, unknownShape: 'circle', answerBase: 4 },
  { symbols: ['circle', 'triangle'], totalBase: 11, knownBase: { circle: 4 }, unknownShape: 'triangle', answerBase: 7 },
  { symbols: ['square', 'square', 'square'], totalBase: 9, unknownShape: 'square', answerBase: 3 },
  { symbols: ['triangle', 'square'], totalBase: 10, knownBase: { square: 3 }, unknownShape: 'triangle', answerBase: 7 },
  { symbols: ['circle', 'circle', 'triangle'], totalBase: 15, knownBase: { circle: 4 }, unknownShape: 'triangle', answerBase: 7 },
  { symbols: ['triangle', 'square'], totalBase: 10, knownBase: { triangle: 7 }, unknownShape: 'square', answerBase: 3 },
  { symbols: ['circle', 'circle'], totalBase: 8, unknownShape: 'circle', answerBase: 4, isMultiply: true },
  { symbols: ['circle', 'triangle', 'square'], totalBase: 14, knownBase: { circle: 4, triangle: 7 }, unknownShape: 'square', answerBase: 3 },
];

export const generateOfflineVisualEquationScale = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.visualEquationScale && typeof opts.visualEquationScale === 'object' ? opts.visualEquationScale : {}) as Record<string, unknown>;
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
  const rawMax = Number(pick('maxWeight', NaN));
  const maxWeight = rawMax === 10 || rawMax === 20 || rawMax === 50 ? rawMax : 20;
  const includeInequality = pick<boolean>('includeInequality', false) === true;
  const multiplier = maxWeight >= 50 ? 3 : maxWeight >= 30 ? 2 : 1;
  // Maksimum ağırlık sınırını aşan şablonlar kullanılmaz
  const eligibleTemplates = BASE_TEMPLATES.filter((tpl) => tpl.totalBase * multiplier <= maxWeight);
  const templatePool = eligibleTemplates.length >= 3 ? eligibleTemplates : BASE_TEMPLATES;
  const rawItemCount = Number(pick('itemCount', NaN));
  const requestedCount = Number.isFinite(rawItemCount) && rawItemCount > 0
    ? Math.round(rawItemCount)
    : resolveCompactCount(options, 6);
  const count = Math.min(Math.max(requestedCount, 3), templatePool.length);

  const items: VisualEquationScaleItem[] = templatePool.slice(0, count).map((tpl, index) => {
    const scale = (value: number) => value * multiplier;
    const symbols = tpl.symbols;
    const knownValues: Partial<Record<ScaleShape, number>> = {};
    Object.entries(tpl.knownBase || {}).forEach(([key, value]) => {
      knownValues[key as ScaleShape] = scale(Number(value));
    });
    const parts = symbols.map((shape) => `${SHAPE_LABEL[shape]} (${knownValues[shape]})`);
    const knownSuffix = symbols
      .filter((shape) => knownValues[shape] !== undefined)
      .map((shape) => `${SHAPE_LABEL[shape]} = ${knownValues[shape]}`)
      .join(', ');
    const total = scale(tpl.totalBase);
    const display = tpl.isMultiply
      ? `2 × ${SHAPE_LABEL.circle} = ${total}`
      : `${parts.join(' + ')} = ${total}${knownSuffix ? `  (${knownSuffix})` : ''}`;

    return {
      id: `scale_${index + 1}`,
      display,
      symbols: tpl.isMultiply ? ['circle', 'circle'] : symbols,
      knownValues,
      total,
      unknownShape: tpl.unknownShape,
      answer: scale(tpl.answerBase),
      isInequality: false,
    };
  });

  if (includeInequality && items.length > 0) {
    const last = items[items.length - 1];
    const known = Math.min(2 * multiplier, Math.max(1, maxWeight - 2));
    const threshold = Math.min(9 * multiplier, maxWeight - 1);
    const answer = Math.max(1, Math.min(maxWeight - known, threshold - known + 1));
    last.isInequality = true;
    last.unknownShape = 'circle';
    last.knownValues = {};
    last.symbols = ['circle'];
    last.total = threshold;
    last.answer = answer;
    last.inequalityText = `${SHAPE_LABEL.circle} + ${known} > ${threshold}  (En küçük tam sayı)`;
    last.display = last.inequalityText;
  }

  const rows = items.map((item) => [item.display, '____']);

  const worksheet = buildCompactWorksheet({
    title: 'Görsel Terazi & Denklem Dengesi',
    instruction: 'Terazilerin dengede kalması için her geometrik şeklin temsil ettiği sayıyı bulun.',
    pedagogicalNote:
      'Görsel terazi modeli, soyut cebirsel denklem kavramını somut denge mantığıyla öğretir.',
    difficulty,
    targetSkills: ['Cebirsel Düşünme', 'Eşitlik Kavramı', 'Mantıksal Çıkarım'],
    options,
    blocks: [
      {
        type: 'header',
        content: { title: 'Görsel Terazi & Denklem Dengesi', subtitle: `Zorluk: ${difficulty} · Maks: ${maxWeight}` },
      },
      {
        type: 'table',
        content: { headers: ['Denge Denklemi', 'Bilinmeyen Değer'], rows },
      },
    ],
  });

  const payload: VisualEquationScalePayload = {
    maxWeight,
    includeInequality,
    includeBalanceVisuals: pick<boolean>('includeBalanceVisuals', true) !== false,
    showStepHints: pick<boolean>('showStepHints', true) !== false,
    includeSelfEval: pick<boolean>('includeSelfEval', true) !== false,
    showAnswerKey: pick<boolean>('showAnswerKey', false) === true,
    items,
    difficulty,
  };

  const page = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    visualEquationScaleData: VisualEquationScalePayload;
  };
  page.activityType = ActivityType.VISUAL_EQUATION_SCALE;
  page.visualEquationScaleData = payload;

  return [page];
};
