import { ActivityType, GeneratorOptions, MoneyCountingData } from '../../types';
import { getRandomInt, shuffle } from './helpers';

export type MoneyVariant = 'Karışık' | 'Sadece Kağıt' | 'Sadece Madeni';

interface MoneyDenomination {
  value: number;
  cents: number;
}

const NOTE_DENOMINATIONS: MoneyDenomination[] = [
  { value: 200, cents: 20000 },
  { value: 100, cents: 10000 },
  { value: 50, cents: 5000 },
  { value: 20, cents: 2000 },
  { value: 10, cents: 1000 },
  { value: 5, cents: 500 },
];

const COIN_DENOMINATIONS: MoneyDenomination[] = [
  { value: 1, cents: 100 },
  { value: 0.5, cents: 50 },
  { value: 0.25, cents: 25 },
  { value: 0.1, cents: 10 },
  { value: 0.05, cents: 5 },
];

const formatCents = (cents: number): string => (cents / 100).toFixed(2);

const normalizeVariant = (raw: string): MoneyVariant => {
  const value = raw.trim().toLowerCase();
  if (value.includes('madeni')) return 'Sadece Madeni';
  if (value.includes('kağıt') || value.includes('kagit')) return 'Sadece Kağıt';
  return 'Karışık';
};

const normalizeRange = (raw: string): '1-20' | '1-100' | '1-500' => {
  if (raw === '1-20') return '1-20';
  if (raw === '1-500') return '1-500';
  return '1-100';
};

const maxTypesForDifficulty = (raw: string): number => {
  const value = raw.trim().toLowerCase();
  if (value === 'başlangıç' || value === 'baslangic' || value === 'kolay') return 1;
  if (value === 'zor') return 3;
  return 2;
};

export const generateOfflineMoneyCounting = async (
  options: GeneratorOptions
): Promise<MoneyCountingData[]> => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.moneyCounting && typeof opts.moneyCounting === 'object' ? opts.moneyCounting : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [cp, opts, legacy, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const rawVariant = String(pick('variant', 'Karışık'));
  const variant = normalizeVariant(rawVariant);
  const rawRange = String(pick('numberRange', '1-100'));
  const numberRange = normalizeRange(rawRange);
  const rawDifficulty = String(pick('difficulty', 'Orta'));
  const maxTypes = maxTypesForDifficulty(rawDifficulty);

  const rawItemCount = Number(pick('itemCount', 8));
  const itemCount = Number.isFinite(rawItemCount) && rawItemCount > 0
    ? Math.min(Math.max(Math.round(rawItemCount), 4), 10)
    : 8;

  const rawWorksheetCount = Number(pick('worksheetCount', 1));
  const worksheetCount = Number.isFinite(rawWorksheetCount) && rawWorksheetCount > 0
    ? Math.min(Math.round(rawWorksheetCount), 3)
    : 1;

  const maxTotalCents = numberRange === '1-20' ? 2000 : numberRange === '1-500' ? 50000 : 10000;
  const useNotes = variant === 'Sadece Kağıt' || variant === 'Karışık';
  const useCoins = variant === 'Sadece Madeni' || variant === 'Karışık';

  const includeSelfEval = pick<boolean>('includeSelfEval', true) !== false;
  const showAnswerKey = Boolean(pick('showAnswerKey', false));

  const results: MoneyCountingData[] = [];

  for (let p = 0; p < worksheetCount; p++) {
    const puzzles: MoneyCountingData['puzzles'] = Array.from({ length: itemCount }, () => {
      const selectedNotes: { value: number; count: number }[] = [];
      const selectedCoins: { value: number; count: number }[] = [];
      let totalCents = 0;

      // Karışık modda madeni paralara da yer kalması için kağıt bütçesi sınırlandırılır.
      const notesBudgetCents = useNotes && useCoins ? Math.max(500, maxTotalCents - 500) : maxTotalCents;

      const pickDenominations = (
        pool: MoneyDenomination[],
        budgetCents: number,
        target: { value: number; count: number }[]
      ) => {
        const usedValues = new Set<number>();
        for (let i = 0; i < maxTypes; i++) {
          const candidates = pool.filter((denom) => !usedValues.has(denom.value) && totalCents + denom.cents <= budgetCents);
          if (candidates.length === 0) break;
          const chosen = candidates[getRandomInt(0, candidates.length - 1)];
          const canDouble = totalCents + chosen.cents * 2 <= budgetCents;
          const count = canDouble ? getRandomInt(1, 2) : 1;
          usedValues.add(chosen.value);
          target.push({ value: chosen.value, count });
          totalCents += chosen.cents * count;
        }
      };

      if (useNotes) {
        const availableNotes = NOTE_DENOMINATIONS.filter((denom) => denom.cents <= notesBudgetCents);
        pickDenominations(availableNotes, notesBudgetCents, selectedNotes);
      }
      if (useCoins) {
        const availableCoins = COIN_DENOMINATIONS.filter((denom) => totalCents + denom.cents <= maxTotalCents);
        pickDenominations(availableCoins, maxTotalCents, selectedCoins);
      }

      // Güvenli taban: her durumda en az bir para birimi bulunur.
      if (selectedNotes.length === 0 && selectedCoins.length === 0) {
        const fallback = useCoins
          ? { value: 1, cents: 100 }
          : { value: Math.min(10, maxTotalCents / 100), cents: Math.min(1000, maxTotalCents) };
        selectedNotes.push({ value: fallback.value, count: 1 });
        totalCents = fallback.cents;
      }

      const answerText = `${formatCents(totalCents)} TL`;
      const distractorModifiers = useCoins
        ? [50, 100, 25, 500, 1000, -50, -100, -500]
        : [500, 1000, 2000, 5000, -500, -1000, -2000];

      const distractors = new Set<string>();
      let guard = 0;
      while (distractors.size < 3 && guard < 40) {
        guard++;
        const modifier = distractorModifiers[getRandomInt(0, distractorModifiers.length - 1)];
        let candidate = totalCents + modifier;
        if (candidate <= 0) candidate = totalCents + Math.abs(modifier) + 100;
        const candidateText = `${formatCents(candidate)} TL`;
        if (candidateText !== answerText) distractors.add(candidateText);
      }

      return {
        notes: selectedNotes,
        coins: selectedCoins,
        question: 'Cüzdandaki toplam para ne kadardır?',
        options: shuffle([answerText, ...Array.from(distractors)]),
        answer: answerText,
      };
    });

    results.push({
      title: 'Paralarımız Atölyesi',
      instruction: `${numberRange === '1-20' ? '20 TL' : numberRange === '1-500' ? '500 TL' : '100 TL'} sınırına kadar olan ${variant === 'Karışık' ? 'kağıt ve madeni paraları' : variant === 'Sadece Kağıt' ? 'kağıt paraları' : 'madeni paraları'} sayarak cüzdandaki toplam tutarı bulun.`,
      puzzles,
      settings: {
        variant,
        numberRange,
        difficulty: rawDifficulty,
        itemCount,
        includeSelfEval,
        showAnswerKey,
      },
      pedagogicalNote:
        'Para sayma etkinliği, lira-kuruş ilişkisini ve toplama becerisini günlük finansal durumlarla ilişkilendirir; cüzdan görselindeki paraları gruplayarak saymak çalışma belleğini destekler.',
      targetSkills: ['Para Tanıma', 'Toplama', 'Finansal Okuryazarlık'],
      difficultyLevel: rawDifficulty,
      activityType: ActivityType.MONEY_COUNTING,
    } as MoneyCountingData);
  }

  return results;
};
