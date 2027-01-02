import { GeneratorOptions, ClockReadingData } from '../../types';
import { getRandomInt, shuffle } from './helpers';

type ClockVariant = 'analog-to-digital' | 'digital-to-analog' | 'verbal-match';

const VARIANTS: ClockVariant[] = ['analog-to-digital', 'digital-to-analog', 'verbal-match'];

const SUB_VARIANT_VALUES: Record<ClockVariant, { fallback: string; values: string[] }> = {
  'analog-to-digital': { fallback: 'standard', values: ['standard', 'no-minute', 'no-hour'] },
  'digital-to-analog': { fallback: 'full', values: ['full', 'numbers-only', 'blank'] },
  'verbal-match': { fallback: '4-options', values: ['4-options', '6-options'] },
};

const ELAPSED_STEPS = [5, 10, 15, 20, 30, 45, 60];

const ROUTINE_SLOTS = [
  { time: '07:30', activity: 'Kahvaltı ve hazırlık' },
  { time: '08:30', activity: 'Okul başlangıcı' },
  { time: '12:00', activity: 'Öğle yemeği' },
  { time: '16:00', activity: 'Ödev ve tekrar' },
  { time: '21:00', activity: 'Uyku hazırlığı' },
];

const hourWords = ['', 'Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı', 'Yedi', 'Sekiz', 'Dokuz', 'On', 'On Bir', 'On İki'];

const pad = (value: number): string => String(value).padStart(2, '0');

const getVerbalTime = (hour: number, minute: number): string => {
  const h = hour % 12 || 12;
  const nextH = (h % 12) + 1;

  if (minute === 0) return `Saat tam ${hourWords[h]}`;
  if (minute === 15) return `${hourWords[h]}ı çeyrek geçiyor`;
  if (minute === 30) return `${hourWords[h]} buçuk`;
  if (minute === 45) return `${hourWords[nextH]}e çeyrek var`;

  const suffixMap: Record<number, string> = { 1: 'ü', 3: 'ü', 4: 'ü', 9: 'ü', 2: 'yi', 7: 'yi', 12: 'yi', 5: 'i', 8: 'i', 10: 'i', 11: 'i', 6: 'yı' };
  const s = suffixMap[h] || 'ı';
  if (minute < 30) return `${hourWords[h]}${s} ${minute} geçiyor`;

  const remaining = 60 - minute;
  const nextSuffixMap: Record<number, string> = { 2: 'ye', 7: 'ye', 12: 'ye', 1: 'e', 3: 'e', 4: 'e', 5: 'e', 8: 'e', 9: 'e', 10: 'e', 11: 'e', 6: 'a' };
  const ns = nextSuffixMap[nextH] || 'e';
  return `${hourWords[nextH]}${ns} ${remaining} var`;
};

const normalizeVariant = (raw: string): ClockVariant =>
  VARIANTS.includes(raw as ClockVariant) ? (raw as ClockVariant) : 'analog-to-digital';

const resolveSubVariant = (variant: ClockVariant, rawSubVariant: string): string => {
  const meta = SUB_VARIANT_VALUES[variant];
  return meta.values.includes(rawSubVariant) ? rawSubVariant : meta.fallback;
};

const pickMinute = (precision: string): number => {
  switch (precision) {
    case 'hour':
      return 0;
    case '30-min':
      return [0, 30][getRandomInt(0, 1)];
    case '15-min':
      return [0, 15, 30, 45][getRandomInt(0, 3)];
    case '5-min':
      return getRandomInt(0, 11) * 5;
    case '1-min':
    default:
      return getRandomInt(0, 59);
  }
};

const formatClockTime = (hour: number, minute: number, is24Hour: boolean): string => {
  const displayHour = is24Hour && hour < 12 ? hour + 12 : hour;
  return `${pad(displayHour)}:${pad(minute)}`;
};

const addMinutesToTime = (hour: number, minute: number, delta: number, is24Hour: boolean): string => {
  const totalMinutes = hour * 60 + minute + delta;
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  if (is24Hour) return `${pad(h24)}:${pad(m)}`;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${pad(h12)}:${pad(m)}`;
};

const generateTime = (precision: string, is24Hour: boolean) => {
  const hour = getRandomInt(1, 12);
  const minute = pickMinute(precision);
  return {
    hour,
    minute,
    timeString: formatClockTime(hour, minute, is24Hour),
  };
};

const generateDistractors = (
  correct: string,
  precision: string,
  is24Hour: boolean,
  count: number
): string[] => {
  const set = new Set<string>([correct]);
  let guard = 0;
  while (set.size < count + 1 && guard < 80) {
    guard++;
    set.add(generateTime(precision, is24Hour).timeString);
  }
  set.delete(correct);
  return shuffle(Array.from(set)).slice(0, count);
};

const INSTRUCTIONS: Record<ClockVariant | 'mixed', string> = {
  'analog-to-digital': 'Analog saatlerde gösterilen zamanı altındaki dijital kutucuklara yazın.',
  'digital-to-analog': 'Dijital saate bakarak akrep ve yelkovanı boş kadrana çizin.',
  'verbal-match': 'Sözel saat ifadesini doğru saat görseliyle eşleştirin.',
  mixed: 'Her kutudaki görevi dikkatlice okuyun: saati yazın, çizin veya eşleştirin.',
};

const normalizeDifficulty = (raw: string): 'Kolay' | 'Orta' | 'Zor' => {
  const value = raw.trim().toLowerCase();
  if (value === 'başlangıç' || value === 'baslangic' || value === 'kolay') return 'Kolay';
  if (value === 'zor' || value === 'karmaşık' || value === 'karmasik') return 'Zor';
  return 'Orta';
};

export const generateOfflineClockReading = async (options: GeneratorOptions): Promise<ClockReadingData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.clockReading && typeof opts.clockReading === 'object' ? opts.clockReading : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const variantRoot = normalizeVariant(String(pick('variant', 'analog-to-digital')));
  const rawSubVariant = String(pick('subVariant', ''));
  const subVariantRoot = resolveSubVariant(
    variantRoot,
    rawSubVariant || SUB_VARIANT_VALUES[variantRoot].fallback
  );
  const precisionRaw = String(pick('precision', '15-min'));
  const precision = ['hour', '30-min', '15-min', '5-min', '1-min'].includes(precisionRaw)
    ? precisionRaw
    : '15-min';

  const rawItemCount = Number(pick('itemCount', 12));
  const itemCount = Number.isFinite(rawItemCount) && rawItemCount > 0
    ? Math.min(Math.max(Math.round(rawItemCount), 6), 16)
    : 12;

  const rawWorksheetCount = Number(pick('worksheetCount', 1));
  const worksheetCount = Number.isFinite(rawWorksheetCount) && rawWorksheetCount > 0
    ? Math.min(Math.round(rawWorksheetCount), 3)
    : 1;

  const mixedMode = pick<boolean>('mixedMode', false) === true;
  const includeElapsed = pick<boolean>('includeElapsed', false) === true;
  const includeRoutine = pick<boolean>('includeRoutine', false) === true;
  const is24Hour = pick<boolean>('is24Hour', false) === true;
  const showNumbers = pick<boolean>('showNumbers', true) !== false;
  const showTicks = pick<boolean>('showTicks', true) !== false;
  const includeSelfEval = pick<boolean>('includeSelfEval', true) !== false;
  const showAnswerKey = Boolean(pick('showAnswerKey', false));
  const difficulty = normalizeDifficulty(String(pick('difficulty', 'Orta')));

  const elapsedItemCount = includeElapsed ? Math.ceil(itemCount * 0.3) : 0;
  const results: ClockReadingData[] = [];

  for (let p = 0; p < worksheetCount; p++) {
    const clocks: ClockReadingData['clocks'] = [];
    const seen = new Set<string>();

    for (let i = 0; i < itemCount; i++) {
      let generated = generateTime(precision, is24Hour);
      let guard = 0;
      while (seen.has(`${generated.hour}:${generated.minute}`) && guard < 40) {
        guard++;
        generated = generateTime(precision, is24Hour);
      }
      seen.add(`${generated.hour}:${generated.minute}`);

      const { hour, minute, timeString } = generated;
      const itemVariant: ClockVariant = mixedMode ? VARIANTS[i % VARIANTS.length] : variantRoot;
      const itemSubVariant = itemVariant === variantRoot
        ? subVariantRoot
        : SUB_VARIANT_VALUES[itemVariant].fallback;

      const verbalTime = getVerbalTime(hour, minute);

      let problemText: string | undefined;
      let answerText = timeString;
      if (itemVariant !== 'verbal-match' && i < elapsedItemCount) {
        const delta = ELAPSED_STEPS[(i + p) % ELAPSED_STEPS.length];
        problemText = `${timeString} — ${delta} dakika sonra saat kaç olur?`;
        answerText = addMinutesToTime(hour, minute, delta, is24Hour);
      }

      let optionList: string[] | undefined;
      if (itemVariant === 'verbal-match') {
        const optionCount = itemSubVariant === '6-options' ? 6 : 4;
        optionList = shuffle([
          timeString,
          ...generateDistractors(timeString, precision, is24Hour, optionCount - 1),
        ]);
      }

      clocks.push({
        hour,
        minute,
        timeString,
        verbalTime,
        problemText,
        options: optionList,
        variant: itemVariant,
        subVariant: itemSubVariant,
        answerText,
      });
    }

    const instructionKey: ClockVariant | 'mixed' = mixedMode ? 'mixed' : variantRoot;

    results.push({
      title: mixedMode ? 'Saat Okuma Atölyesi — Karışık' : 'Saat Okuma Atölyesi',
      instruction: INSTRUCTIONS[instructionKey],
      variant: variantRoot,
      subVariant: subVariantRoot,
      clocks,
      routine: includeRoutine ? ROUTINE_SLOTS.map((slot) => ({ ...slot })) : undefined,
      settings: {
        showNumbers,
        showTicks,
        showHands: true,
        showOptions: mixedMode || variantRoot === 'verbal-match',
        difficulty,
        precision,
        itemCount,
        mixedMode,
        includeElapsed,
        includeRoutine,
        is24Hour,
        includeSelfEval,
        showAnswerKey,
        variant: variantRoot,
        subVariant: subVariantRoot,
      },
      pedagogicalNote:
        'Saat okuma etkinliği, analog-dijital saat dönüşümünü ve zaman aralığı hesaplamayı görsel modellerle destekler; düzenli tekrar zaman algısını ve planlama becerisini güçlendirir.',
      targetSkills: ['Zaman Algısı', 'Analog-Dijital Dönüşüm', 'Çalışma Belleği'],
      difficultyLevel: difficulty,
    } as ClockReadingData);
  }

  return results;
};
