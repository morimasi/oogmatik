import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';

export type InfographicNumberLineType = 'integer' | 'fraction' | 'decimal';

export interface InfographicNumberLineItem {
  id: string;
  prompt: string;
  min: number;
  max: number;
  divisions: number;
  tickLabels: string[];
  missingIndex: number;
  answerLabel: string;
}

export interface InfographicNumberLinePayload {
  numberType: InfographicNumberLineType;
  range: string;
  layoutStyle: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  items: InfographicNumberLineItem[];
  includeSummaryBox: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
  difficulty: string;
}

const normalizeType = (raw: unknown): InfographicNumberLineType =>
  raw === 'fraction' || raw === 'decimal' ? raw : 'integer';

const normalizeLayout = (raw: unknown): InfographicNumberLinePayload['layoutStyle'] =>
  raw === 'modern' || raw === 'minimal' ? raw : 'dyslexic-high-contrast';

const formatDecimal = (value: number, digits: number): string =>
  value.toFixed(digits).replace('.', ',');

const buildIntegerItem = (
  index: number,
  range: string
): InfographicNumberLineItem => {
  let min = 0;
  let max = 20;
  let divisions = 10;
  if (range === '0-100') {
    max = 100;
    divisions = 10;
  } else if (range === 'negatif') {
    min = -20;
    max = 20;
    divisions = 8;
  }
  const step = (max - min) / divisions;
  const tickLabels = Array.from({ length: divisions + 1 }, (_, i) => String(min + i * step));
  // Uç noktalar dışından deterministik eksik gösterim
  const candidates = Array.from({ length: Math.max(divisions - 1, 1) }, (_, i) => i + 1);
  const missingIndex = candidates[(index * 3 + 1) % candidates.length];
  const answerLabel = String(min + missingIndex * step);
  return {
    id: `nl_info_${index + 1}`,
    prompt: 'Sayı doğrusunda “?” ile gösterilen sayıyı yazın.',
    min,
    max,
    divisions,
    tickLabels,
    missingIndex,
    answerLabel,
  };
};

const buildFractionItem = (index: number): InfographicNumberLineItem => {
  const den = [4, 5, 6][index % 3];
  const tickLabels = Array.from({ length: den + 1 }, (_, i) => {
    if (i === 0) return '0';
    if (i === den) return '1';
    return `${i}/${den}`;
  });
  const candidates = Array.from({ length: Math.max(den - 1, 1) }, (_, i) => i + 1);
  const missingIndex = candidates[(index * 2 + 1) % candidates.length];
  return {
    id: `nl_info_${index + 1}`,
    prompt: 'Bütünün eşit parçalara ayrıldığı sayı doğrusunda “?” kesrini yazın.',
    min: 0,
    max: 1,
    divisions: den,
    tickLabels,
    missingIndex,
    answerLabel: `${missingIndex}/${den}`,
  };
};

const buildDecimalItem = (index: number): InfographicNumberLineItem => {
  const useTwo = index % 2 === 1;
  const max = useTwo ? 2 : 1;
  const divisions = useTwo ? 8 : 10;
  const step = max / divisions;
  const digits = useTwo && divisions === 8 ? 2 : 1;
  const tickLabels = Array.from({ length: divisions + 1 }, (_, i) =>
    formatDecimal(i * step, digits)
  );
  const candidates = Array.from({ length: Math.max(divisions - 1, 1) }, (_, i) => i + 1);
  const missingIndex = candidates[(index * 3 + 2) % candidates.length];
  return {
    id: `nl_info_${index + 1}`,
    prompt: 'Ondalık sayı doğrusunda “?” ile gösterilen değeri yazın.',
    min: 0,
    max,
    divisions,
    tickLabels,
    missingIndex,
    answerLabel: formatDecimal(missingIndex * step, digits),
  };
};

export const generateOfflineInfographicNumberLine = async (
  options: GeneratorOptions
): Promise<SingleWorksheetData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.infographicNumberLine && typeof opts.infographicNumberLine === 'object' ? opts.infographicNumberLine : {}) as Record<string, unknown>;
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
  const numberType = normalizeType(pick('numberType', 'integer'));
  const layoutStyle = normalizeLayout(pick('layoutStyle', 'dyslexic-high-contrast'));
  const rawRange = String(pick('range', '0-20'));
  const range = ['0-20', '0-100', 'negatif'].includes(rawRange) ? rawRange : '0-20';
  const rawCount = Number(pick('itemCount', 4));
  const count = Math.min(Math.max(Number.isFinite(rawCount) && rawCount > 0 ? Math.round(rawCount) : 4, 2), 6);

  const items = Array.from({ length: count }, (_, index) => {
    if (numberType === 'fraction') return buildFractionItem(index);
    if (numberType === 'decimal') return buildDecimalItem(index);
    return buildIntegerItem(index, range);
  });

  const payload: InfographicNumberLinePayload = {
    numberType,
    range,
    layoutStyle,
    items,
    includeSummaryBox: pick<boolean>('includeSummaryBox', true) !== false,
    includeSelfEval: pick<boolean>('includeSelfEval', true) !== false,
    showAnswerKey: Boolean(pick('showAnswerKey', false)),
    difficulty,
  };

  const typeLabels: Record<InfographicNumberLineType, string> = {
    integer: 'Tam Sayılar',
    fraction: 'Kesirler',
    decimal: 'Ondalık Sayılar',
  };

  return [
    {
      id: `infographic_number_line_${Date.now()}`,
      activityType: ActivityType.INFOGRAPHIC_NUMBER_LINE,
      title: `Sayı Doğrusu İnfografiği · ${typeLabels[numberType]}`,
      instruction: 'Her sayı doğrusunda eksik bırakılan değeri bulup kutuya yazın.',
      difficulty,
      pedagogicalNote:
        'Sayı doğrusu, sayıların büyüklük sırasını ve aralıklarını görsel olarak görmeyi sağlar; kesir ve ondalık kavramlarını somutlaştırır.',
      targetSkills: ['Sayı Hissi', 'Kesir/Ondalık Gösterimi', 'Ölçek Okuma'],
      printProfile: 'worksheet',
      singlePageFit: true,
      settings: { ...options },
      infographicNumberLineData: payload,
    },
  ];
};
