import { ActivityType, GeneratorOptions, SingleWorksheetData } from '../../types';
import { buildCompactWorksheet, resolveCompactCount } from './compactSheetHelper';

export type DualTaskType = 'math-symbol' | 'word-color' | 'syllable-digit';
export type DualTaskRecallOrder = 'forward' | 'reverse';

export interface DualTaskItem {
  order: number;
  prompt: string;
  answerHint?: string;
  memoryToken: string;
  memoryColor?: string;
  memoryShape?: 'star' | 'triangle' | 'circle' | 'square' | 'diamond' | 'heart';
}

export interface DualTaskSet {
  setNumber: number;
  label: string;
  items: DualTaskItem[];
  distractorQuestion?: string;
}

export interface DualTaskPayload {
  taskType: DualTaskType;
  recallOrder: DualTaskRecallOrder;
  foldLine: boolean;
  includeDistractor: boolean;
  includeTimerBox: boolean;
  includeSelfEval: boolean;
  itemCount: number;
  setCount: number;
  sets: DualTaskSet[];
}

const SYMBOLS: Array<{ char: string; shape: DualTaskItem['memoryShape']; color: string }> = [
  { char: '★', shape: 'star', color: '#D97706' },
  { char: '▲', shape: 'triangle', color: '#0284C7' },
  { char: '●', shape: 'circle', color: '#0D9488' },
  { char: '■', shape: 'square', color: '#4F46E5' },
  { char: '◆', shape: 'diamond', color: '#BE123C' },
  { char: '♥', shape: 'heart', color: '#9333EA' },
  { char: '★', shape: 'star', color: '#0F766E' },
  { char: '▲', shape: 'triangle', color: '#B45309' },
];

const COLORS: Array<{ name: string; hex: string }> = [
  { name: 'MAVİ', hex: '#2563EB' },
  { name: 'SARI', hex: '#CA8A04' },
  { name: 'YEŞİL', hex: '#16A34A' },
  { name: 'TURUNCU', hex: '#EA580C' },
  { name: 'MOR', hex: '#7C3AED' },
  { name: 'KIRMIZI', hex: '#DC2626' },
  { name: 'PEMBE', hex: '#DB2777' },
  { name: 'TURKUAZ', hex: '#0891B2' },
];

const MATH_POOLS: Record<string, string[][]> = {
  Kolay: [
    ['2 + 3 = ____', '4 + 1 = ____', '5 - 2 = ____', '3 + 3 = ____', '6 - 1 = ____', '2 + 5 = ____', '7 - 3 = ____', '4 + 2 = ____'],
    ['3 + 1 = ____', '5 + 2 = ____', '6 - 2 = ____', '1 + 4 = ____', '8 - 4 = ____', '3 + 4 = ____', '9 - 5 = ____', '2 + 2 = ____'],
  ],
  Orta: [
    ['4 + 3 = ____', '6 + 2 = ____', '9 - 4 = ____', '5 + 5 = ____', '8 - 3 = ____', '7 + 2 = ____', '10 - 6 = ____', '3 + 6 = ____'],
    ['7 + 4 = ____', '12 - 5 = ____', '6 + 6 = ____', '11 - 3 = ____', '8 + 5 = ____', '14 - 6 = ____', '9 + 3 = ____', '15 - 7 = ____'],
  ],
  Zor: [
    ['14 + 8 = ____', '27 - 9 = ____', '6 × 3 = ____', '32 - 15 = ____', '9 × 2 = ____', '19 + 13 = ____', '24 - 8 = ____', '4 × 6 = ____'],
    ['17 + 15 = ____', '35 - 18 = ____', '7 × 4 = ____', '40 - 17 = ____', '16 + 19 = ____', '5 × 6 = ____', '28 - 13 = ____', '8 × 3 = ____'],
  ],
};

const WORD_POOLS: string[][] = [
  [
    'ELMA (Meyve mi?)  [E] / [H]',
    'MASA (Canlı mı?)  [E] / [H]',
    'KEDİ (Hayvan mı?)  [E] / [H]',
    'BULUT (Yenilir mi?)  [E] / [H]',
    'KALEM (Yazılır mı?)  [E] / [H]',
    'TAŞ (Yumuşak mı?)  [E] / [H]',
    'KİTAP (Okunur mu?)  [E] / [H]',
    'KUŞ (Uçar mı?)  [E] / [H]',
  ],
  [
    'BALIK (Suda yaşar mı?)  [E] / [H]',
    'SANDALYE (Uçar mı?)  [E] / [H]',
    'GÜNEŞ (Sıcak mı?)  [E] / [H]',
    'AĞAÇ (Konuşur mu?)  [E] / [H]',
    'EKMEK (Yenilir mi?)  [E] / [H]',
    'KUTUP (Sıcak mı?)  [E] / [H]',
    'KAŞIK (İçinde su taşır mı?)  [E] / [H]',
    'ARABA (Yürür mü?)  [E] / [H]',
  ],
];

const SYLLABLE_POOLS: string[][] = [
  [
    'KA-LEM  (Kaç hece?)  ____',
    'O-KUL  (Kaç hece?)  ____',
    'AR-KA-DAŞ  (Kaç hece?)  ____',
    'Kİ-TAP  (Kaç hece?)  ____',
    'KE-LE-BEK  (Kaç hece?)  ____',
    'E-V  (Kaç hece?)  ____',
    'MA-SA  (Kaç hece?)  ____',
    'A-RA-BA  (Kaç hece?)  ____',
  ],
  [
    'BİL-Gİ-SA-YAR  (Kaç hece?)  ____',
    'DE-NİZ  (Kaç hece?)  ____',
    'OR-MAN  (Kaç hece?)  ____',
    'Çİ-ÇEK  (Kaç hece?)  ____',
    'GÜ-NEŞ  (Kaç hece?)  ____',
    'U-ÇAK  (Kaç hece?)  ____',
    'PA-PA-TYA  (Kaç hece?)  ____',
    'KÜ-TÜP-HA-NE  (Kaç hece?)  ____',
  ],
];

const DISTRACTOR_QUESTIONS = [
  'Kısa Mola: Bugün haftanın hangi günü? → ______________',
  'Kısa Mola: Masanın üzerinde gördüğün 1 mavi nesne yaz → ______________',
  'Kısa Mola: 10’dan geriye 2’şer say: 10, __, __, __',
  'Kısa Mola: Adının ilk harfiyle başlayan bir meyve yaz → ______________',
];

function normalizeDifficultyKey(difficulty: string): 'Kolay' | 'Orta' | 'Zor' {
  if (difficulty === 'Çok Kolay' || difficulty === 'Başlangıç' || difficulty === 'Kolay') return 'Kolay';
  if (difficulty === 'Zor' || difficulty === 'Uzman') return 'Zor';
  return 'Orta';
}

export const generateOfflineDualTaskMemory = async (options: GeneratorOptions): Promise<SingleWorksheetData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const difficulty = options.difficulty || 'Orta';
  const diffKey = normalizeDifficultyKey(difficulty);
  const count = resolveCompactCount(options, 4);
  const rawTaskType = String(cp.taskType || 'math-symbol');
  const taskType: DualTaskType =
    rawTaskType === 'word-color' || rawTaskType === 'syllable-digit' ? rawTaskType : 'math-symbol';
  const recallOrder: DualTaskRecallOrder = cp.recallOrder === 'reverse' ? 'reverse' : 'forward';
  const setCount = Math.min(Math.max(Number(cp.setCount) || 2, 1), 2);
  const foldLine = cp.foldLine !== undefined ? Boolean(cp.foldLine) : true;
  const includeDistractor = cp.includeDistractor !== undefined ? Boolean(cp.includeDistractor) : true;
  const includeTimerBox = cp.includeTimerBox !== undefined ? Boolean(cp.includeTimerBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = typeof cp.customTitle === 'string' && cp.customTitle.trim() ? cp.customTitle.trim() : '';

  const sets: DualTaskSet[] = Array.from({ length: setCount }, (_, sIdx) => {
    const mathPool = MATH_POOLS[diffKey][sIdx % MATH_POOLS[diffKey].length];
    const wordPool = WORD_POOLS[sIdx % WORD_POOLS.length];
    const syllablePool = SYLLABLE_POOLS[sIdx % SYLLABLE_POOLS.length];

    const items: DualTaskItem[] = Array.from({ length: count }, (_, idx) => {
      const sym = SYMBOLS[(idx + sIdx * 2) % SYMBOLS.length];
      const col = COLORS[(idx + sIdx * 3) % COLORS.length];
      const digit = String(((idx * 3 + sIdx * 4 + 2) % 9) + 1);

      if (taskType === 'word-color') {
        return {
          order: idx + 1,
          prompt: wordPool[idx % wordPool.length],
          memoryToken: col.name,
          memoryColor: col.hex,
        };
      }
      if (taskType === 'syllable-digit') {
        return {
          order: idx + 1,
          prompt: syllablePool[idx % syllablePool.length],
          memoryToken: digit,
          memoryColor: col.hex,
        };
      }
      return {
        order: idx + 1,
        prompt: mathPool[idx % mathPool.length],
        memoryToken: sym.char,
        memoryColor: sym.color,
        memoryShape: sym.shape,
      };
    });

    return {
      setNumber: sIdx + 1,
      label: setCount > 1 ? `${sIdx + 1}. Tur — Bellek Görevi` : 'Bellek Görevi',
      items,
      distractorQuestion: includeDistractor ? DISTRACTOR_QUESTIONS[sIdx % DISTRACTOR_QUESTIONS.length] : undefined,
    };
  });

  const firstSetRows = sets[0].items.map((item) => [item.prompt, item.memoryToken]);
  const recallBoxes = Array.from({ length: count }, () => '[    ]').join('   ');

  const taskHeaderLabel =
    taskType === 'word-color'
      ? '1. Görev: Soruyu Yanıtla'
      : taskType === 'syllable-digit'
      ? '1. Görev: Heceleri Say'
      : '1. Görev: İşlemi Çöz';

  const memoryHeaderLabel =
    taskType === 'word-color'
      ? '2. Görev: Rengi Aklında Tut'
      : taskType === 'syllable-digit'
      ? '2. Görev: Rakamı Aklında Tut'
      : '2. Görev: Sembolü Aklında Tut';

  const profileObj = options.studentProfile as { learningDisabilityProfile?: string } | undefined;
  const profileNote =
    profileObj?.learningDisabilityProfile === 'adhd'
      ? 'DEHB desteği odaklı çift görevli (dual-task) çalışma belleği egzersizi, bölünmüş dikkati ve odak sürekliliğini güçlendirir.'
      : profileObj?.learningDisabilityProfile === 'dyslexia'
      ? 'Disleksi desteği odaklı net kontrastlı kartlar ve ritmik sıra kutularıyla sözel-görsel çalışma belleğini destekler.'
      : 'Çift görevli (dual-task) çalışma belleği egzersizi, bölünmüş dikkat, yürütücü kontrol ve kısa süreli bellek kapasitesini güçlendirir.';

  const payload: DualTaskPayload = {
    taskType,
    recallOrder,
    foldLine,
    includeDistractor,
    includeTimerBox,
    includeSelfEval,
    itemCount: count,
    setCount,
    sets,
  };

  const title = customTitle || 'Çift Görevli Çalışma Belleği';
  const orderText = recallOrder === 'reverse' ? 'TERS SIRAYLA (sondan başa)' : 'SIRAYLA (baştan sona)';

  const worksheet = buildCompactWorksheet({
    title,
    instruction:
      taskType === 'word-color'
        ? `1. Soruları yanıtlayın. 2. Her satırın sonundaki rengi aklınızda tutup en alttaki kutulara ${orderText} yazın.`
        : taskType === 'syllable-digit'
        ? `1. Kelimelerin hece sayısını yazın. 2. Her satırın sonundaki rakamı aklınızda tutup en alttaki kutulara ${orderText} yazın.`
        : `1. İşlemleri çözün. 2. Her satırın sonundaki sembolü aklınızda tutup en alttaki kutulara ${orderText} çizin.`,
    pedagogicalNote: `${profileNote} (${recallOrder === 'reverse' ? 'Ters sıra modu zihinsel manipülasyon gerektirir.' : 'Düz sıra modu temel bellek kodlamasını destekler.'})`,
    difficulty,
    targetSkills: ['Çalışma Belleği', 'Bölünmüş Dikkat', 'İşlem Akıcılığı'],
    blocks: [
      {
        type: 'header',
        content: {
          title,
          subtitle: `Zorluk: ${difficulty} · Bellek Yükü: ${count} Öğe · ${recallOrder === 'reverse' ? 'Ters Sıra' : 'Düz Sıra'}`,
        },
      },
      {
        type: 'table',
        content: {
          headers: [taskHeaderLabel, memoryHeaderLabel],
          rows: firstSetRows,
        },
      },
      {
        type: 'text',
        content: {
          text: `Hatırlanan Sıra (${count} Öğe):   ${recallBoxes}`,
        },
      },
    ],
  });

  const enriched = worksheet[0] as SingleWorksheetData & {
    activityType: ActivityType;
    dualTaskData: DualTaskPayload;
  };
  enriched.activityType = ActivityType.DUAL_TASK_MEMORY;
  enriched.dualTaskData = payload;

  return [enriched];
};
