import { GeneratorOptions, SingleWorksheetData, ActivityType } from '../../types';
import { WorksheetBuilder } from '../generators/core/WorksheetBuilder';
import { getRandomItems, getRandomInt } from './helpers';

/**
 * premiumMath.ts — Premium Matematik & Mantık Offline Motorları
 *
 * 12 aktivite türü için özel offline jeneratörler.
 * Her motor A4 "dolu dolu" Premium standartlarında çıktı üretir.
 */

// ═══════════════════════════════════════════════════════════════
// MATEMATİK BULMACALARI
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumMathPuzzle(
  options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const customParams = (options.customParams || {}) as Record<string, unknown>;
  const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
  const nested = (options.mathPuzzle || customParams.mathPuzzle || optsCustomSettings.mathPuzzle || {}) as Record<string, unknown>;
  const difficulty = String(customParams.difficulty ?? options.difficulty ?? 'Orta');
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const itemCount = Number(pick('itemCount', 6));
  const count = Math.max(1, Math.min(12, itemCount || 6));
  const puzzleType = String(pick('puzzleType', 'visual'));
  const rawOperationType = String(pick('operationType', 'mixed')).toLocaleLowerCase('tr-TR');
  const numberRange = String(pick('numberRange', '1-20'));
  const storyMode = pick<boolean>('storyMode', true) !== false;
  const colorfulText = Boolean(pick('colorfulText', false));
  const compactLayout = pick<boolean>('compactLayout', true) !== false;
  const fastMode = Boolean(pick('fastMode', false));
  const showAnswerKey = Boolean(pick('showAnswerKey', false));
  const includeSelfEval = pick<boolean>('includeSelfEval', true) !== false;

  const operationType =
    rawOperationType.includes('topla') || rawOperationType.includes('add')
      ? 'addition'
      : rawOperationType.includes('çıkar') || rawOperationType.includes('cikar') || rawOperationType.includes('sub')
        ? 'subtraction'
        : rawOperationType.includes('çarp') || rawOperationType.includes('carp') || rawOperationType.includes('mult')
          ? 'multiplication'
          : 'mixed';

  const rangeParts = numberRange.split('-').map(part => Number(part.trim()));
  const rangeMin = Number.isFinite(rangeParts[0]) && rangeParts[0] > 0 ? rangeParts[0] : 1;
  const rangeMax = Number.isFinite(rangeParts[1]) && rangeParts[1] >= rangeMin ? rangeParts[1] : Math.max(rangeMin + 1, 20);
  const difficultyCap =
    difficulty === 'Başlangıç' || difficulty === 'Kolay'
      ? 5
      : difficulty === 'Zor'
        ? 12
        : difficulty === 'Uzman'
          ? rangeMax
          : 9;
  const maxVal = Math.max(rangeMin + 1, Math.min(rangeMax, difficultyCap));
  const randVal = (): number => getRandomInt(rangeMin, maxVal);

  const objectPool = [
    { name: 'Elma', icon: '🍎' }, { name: 'Armut', icon: '🍐' }, { name: 'Muz', icon: '🍌' },
    { name: 'Portakal', icon: '🍊' }, { name: 'Çilek', icon: '🍓' }, { name: 'Üzüm', icon: '🍇' },
    { name: 'Top', icon: '⚽' }, { name: 'Kitap', icon: '📚' }, { name: 'Yıldız', icon: '🌟' },
    { name: 'Kedi', icon: '🐱' }, { name: 'Köpek', icon: '🐶' }, { name: 'Tavşan', icon: '🐰' }
  ];

  type Equation = {
    leftSide: { objectName: string; multiplier: number }[];
    operator: string;
    rightSide: number;
  };

  type Puzzle = {
    id: string;
    puzzleKind: 'visual' | 'logic' | 'magic_square';
    objects: { name: string; imagePrompt: string; value: number }[];
    equations: Equation[];
    finalQuestion: string;
    answer: number;
    story?: string;
    colorfulText?: boolean;
  };

  const stories = [
    'Manavda bir kasa meyve tartılıyor. Terazideki denklemlerden her meyvenin ağırlığını bul ve soruyu yanıtla.',
    'Sınıfça düzenlediğimiz kermeste her ürünün fiyatı aynı. Denklemlerden fiyatları çıkar ve soruyu çöz.',
    'Dedem bahçedeki toplanan ürünleri paylaştırıyor. Terazinin dengesini kullanarak bilinmeyeni hesapla.'
  ];

  const kinds: Array<'visual' | 'logic' | 'magic_square'> =
    puzzleType === 'mixed'
      ? ['visual', 'logic', 'magic_square']
      : puzzleType === 'logic' || puzzleType === 'magic_square'
        ? [puzzleType]
        : ['visual'];

  const buildEquationSet = (
    kind: 'visual' | 'logic' | 'magic_square',
    a: number,
    b: number,
    c: number,
    names: [string, string, string]
  ): { equations: Equation[]; finalQuestion: string; answer: number } => {
    const [nA, nB, nC] = names;
    const pair = (x: string, y: string, xv: number, yv: number): Equation =>
      xv >= yv
        ? {
            leftSide: [{ objectName: x, multiplier: 1 }, { objectName: y, multiplier: 1 }],
            operator: '-',
            rightSide: xv - yv
          }
        : {
            leftSide: [{ objectName: y, multiplier: 1 }, { objectName: x, multiplier: 1 }],
            operator: '-',
            rightSide: yv - xv
          };
    const sum = (x: string, y: string, xv: number, yv: number): Equation => ({
      leftSide: [{ objectName: x, multiplier: 1 }, { objectName: y, multiplier: 1 }],
      operator: '+',
      rightSide: xv + yv
    });
    const multi = (x: string, mult: number, xv: number): Equation => ({
      leftSide: [{ objectName: x, multiplier: mult }, { objectName: x, multiplier: 1 }],
      operator: '+',
      rightSide: xv * (mult + 1)
    });

    if (kind === 'magic_square') {
      return {
        equations: [
          { leftSide: [{ objectName: nA, multiplier: 2 }, { objectName: nB, multiplier: 1 }], operator: '+', rightSide: 2 * a + b },
          { leftSide: [{ objectName: nB, multiplier: 1 }, { objectName: nC, multiplier: 2 }], operator: '+', rightSide: b + 2 * c },
          { leftSide: [{ objectName: nA, multiplier: 1 }, { objectName: nB, multiplier: 1 }, { objectName: nC, multiplier: 1 }], operator: '+', rightSide: a + b + c }
        ],
        finalQuestion: `${nA} + 2 × ${nC}`,
        answer: a + 2 * c
      };
    }

    const useSub = operationType === 'subtraction' || (operationType === 'mixed' && (a + b + c) % 2 === 0);
    const useMult = operationType === 'multiplication';

    if (useMult) {
      return {
        equations: [
          multi(nA, 2, a),
          multi(nB, 2, b),
          sum(nA, nB, a, b)
        ],
        finalQuestion: `${nA} × ${nB}`,
        answer: a * b
      };
    }

    if (useSub) {
      return {
        equations: [
          multi(nA, 1, a),
          pair(nA, nB, a, b),
          sum(nB, nC, b, c)
        ],
        finalQuestion: `${nA} + ${nC}`,
        answer: a + c
      };
    }

    return {
      equations: [
        multi(nA, 1, a),
        sum(nA, nB, a, b),
        sum(nB, nC, b, c)
      ],
      finalQuestion: `${nA} + ${nC}`,
      answer: a + c
    };
  };

  const puzzles: Puzzle[] = Array.from({ length: count }, (_, pIdx) => {
    const selectedObjects = getRandomItems(objectPool, 3).map(o => ({ ...o }));
    const kind = kinds[pIdx % kinds.length];
    const a = randVal();
    const b = randVal();
    const c = randVal();
    const { equations, finalQuestion, answer } = buildEquationSet(kind, a, b, c, [
      selectedObjects[0].name,
      selectedObjects[1].name,
      selectedObjects[2].name
    ]);

    const puzzle: Puzzle = {
      id: `p_${pIdx + 1}`,
      puzzleKind: kind,
      objects: [
        { name: selectedObjects[0].name, imagePrompt: `minimalist ${selectedObjects[0].name} icon, vector art style`, value: a },
        { name: selectedObjects[1].name, imagePrompt: `minimalist ${selectedObjects[1].name} icon, vector art style`, value: b },
        { name: selectedObjects[2].name, imagePrompt: `minimalist ${selectedObjects[2].name} icon, vector art style`, value: c }
      ],
      equations,
      finalQuestion,
      answer
    };
    if (storyMode) puzzle.story = stories[pIdx % stories.length];
    if (colorfulText) puzzle.colorfulText = true;
    return puzzle;
  });

  const builder = new WorksheetBuilder(ActivityType.MATH_PUZZLE, 'Premium Matematik Bulmacaları')
    .addPremiumHeader()
    .setInstruction('Aşağıdaki görsel denklemleri dikkatlice incele ve bilinmeyenleri bularak soru işaretini cevapla.')
    .addSuccessIndicator();

  return {
    ...builder.build(),
    activityType: ActivityType.MATH_PUZZLE,
    puzzles,
    showAnswerKey,
    includeSelfEval,
    settings: {
      difficulty,
      itemCount: count,
      puzzleType,
      operationType,
      numberRange,
      storyMode,
      colorfulText,
      compactLayout,
      fastMode,
      showAnswerKey,
      includeSelfEval
    },
    data: { puzzles, puzzleType, operationType, numberRange, storyMode, colorfulText, compactLayout, fastMode, showAnswerKey, includeSelfEval },
    pedagogicalNote: 'Matematik bulmacası; görsel denklem ve mantıksal çıkarım becerisini güçlendirir.'
  } as SingleWorksheetData;
}

// ═══════════════════════════════════════════════════════════════
// SAAT OKUMA
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumClockReading(
  options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const { difficulty = 'Orta' } = options;

  const clocks = Array.from({ length: 6 }, () => {
    const h = getRandomInt(1, 12);
    const mOptions = difficulty === 'Zor' ? [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]
      : difficulty === 'Orta' ? [0, 15, 30, 45] : [0, 30];
    const m = mOptions[getRandomInt(0, mOptions.length - 1)];
    return { hour: h, minute: m, digital: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` };
  });

  const timeProblems = [
    { q: 'Okul saat 08:30\'da başlıyor. 45 dakika sonra teneffüs. Teneffüs saat kaçta?', a: '09:15' },
    { q: 'Film saat 14:00\'te başladı ve 1 saat 30 dakika sürdü. Saat kaçta bitti?', a: '15:30' },
    { q: 'Akşam yemeği saat 19:00\'da. Şu an 17:30. Kaç dakika kaldı?', a: '90 dakika' },
  ];

  const builder = new WorksheetBuilder(ActivityType.CLOCK_READING, 'Saat Okuma Çalışması')
    .addPremiumHeader()
    .setInstruction('Analog saatleri oku ve dijital karşılığını yaz. Zaman problemlerini çöz.')
    .addPrimaryActivity('table', {
      title: '⏰ Bölüm 1: Saati Oku ve Yaz',
      headers: ['#', 'Analog Saat (Akrep/Yelkovan)', 'Dijital Saat'],
      rows: clocks.map((c, i) => [
        `${i + 1}`,
        `Akrep: ${c.hour} | Yelkovan: ${c.minute === 0 ? '12' : c.minute / 5}`,
        '______:______'
      ])
    })
    .addSupportingDrill('⏱️ Zaman Problemleri', {
      questions: timeProblems.map((tp, i) => `${i + 1}. ${tp.q}\nCevap: ____________`)
    });

  return builder.addSuccessIndicator().build();
}

// ═══════════════════════════════════════════════════════════════
// PARALARIMIZ (MONEY_COUNTING)
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumMoneyCounting(
  _options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const _coins = ['1 TL', '5 TL', '10 TL', '20 TL', '50 TL', '100 TL'];
  const _kuruslar = ['5 kuruş', '10 kuruş', '25 kuruş', '50 kuruş'];

  const countingProblems = [
    { items: ['10 TL', '10 TL', '5 TL', '1 TL'], total: 26 },
    { items: ['50 TL', '20 TL', '5 TL', '5 TL'], total: 80 },
    { items: ['100 TL', '50 TL', '10 TL'], total: 160 },
    { items: ['20 TL', '20 TL', '10 TL', '5 TL', '1 TL'], total: 56 },
  ];

  const shoppingProblems = [
    { item: 'Defter', price: 15, paid: 20, change: 5 },
    { item: 'Silgi + Kalem', price: 8, paid: 10, change: 2 },
    { item: 'Çikolata', price: 7, paid: 50, change: 43 },
  ];

  const builder = new WorksheetBuilder(ActivityType.MONEY_COUNTING, 'Paralarımız')
    .addPremiumHeader()
    .setInstruction('Paraları say, topla ve alışveriş hesaplarını yap.')
    .addPrimaryActivity('table', {
      title: '💰 Bölüm 1: Paraları Say ve Topla',
      headers: ['#', 'Paralar', 'Toplam'],
      rows: countingProblems.map((cp, i) => [
        `${i + 1}`, cp.items.join(' + '), '_______ TL'
      ])
    })
    .addSupportingDrill('🛒 Bölüm 2: Alışveriş ve Para Üstü', {
      questions: shoppingProblems.map((sp, i) =>
        `${i + 1}. ${sp.item} ${sp.price} TL. ${sp.paid} TL verdin. Para üstü: _______ TL`
      )
    });

  // Bonus: Bütçe Planlama
  builder.addPrimaryActivity('text', {
    content: '📋 BONUS: 50 TL bütçen var. Aşağıdakilerden hangilerini alabilirsin?\n' +
      '• Defter: 12 TL  • Kalem: 5 TL  • Silgi: 3 TL  • Boya: 18 TL  • Cetvel: 7 TL\n\n' +
      'Aldıklarım: ________________________________\nToplam: _______ TL  Kalan: _______ TL'
  });

  return builder.addSuccessIndicator().build();
}

// ═══════════════════════════════════════════════════════════════
// SAYI ÖRÜNTÜLERİ (NUMBER_PATTERN)
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumNumberPattern(
  options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const customParams = (options.customParams || {}) as Record<string, unknown>;
  const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
  const nested = (options.numberPattern || customParams.numberPattern || optsCustomSettings.numberPattern || {}) as Record<string, unknown>;
  const difficulty = String(customParams.difficulty ?? options.difficulty ?? 'Orta');
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const rawPatternKind = String(pick('patternKind', 'mixed')).toLocaleLowerCase('tr-TR');
  const patternKind =
    rawPatternKind === 'add' || rawPatternKind === 'arithmetic' || rawPatternKind === 'toplama'
      ? 'add'
      : rawPatternKind === 'subtract' || rawPatternKind === 'sub' || rawPatternKind === 'çıkarma'
        ? 'subtract'
        : rawPatternKind === 'multiply' || rawPatternKind === 'geometric' || rawPatternKind === 'çarpma'
          ? 'multiply'
          : rawPatternKind === 'fibonacci'
            ? 'fibonacci'
            : 'mixed';
  const problemCount = Math.max(1, Math.min(20, Number(pick('problemCount', 8)) || 8));
  const showRuleClue = pick<boolean>('showRuleClue', true) !== false;
  const missingCount = Math.max(1, Math.min(2, Number(pick('missingCount', 1)) || 1));

  const patterns: Array<{
    id: string;
    sequence: Array<number | null>;
    fullSequence: number[];
    missingIndices: number[];
    answer: number;
    ruleDescription: string;
    ruleType: string;
  }> = [];

  const typesToGenerate = patternKind === 'mixed'
    ? ['add', 'subtract', 'multiply', 'add', 'subtract', 'fibonacci', 'add', 'multiply']
    : [patternKind];

  for (let i = 0; i < problemCount; i++) {
    const currentType = typesToGenerate[i % typesToGenerate.length];
    let fullSeq: number[] = [];
    let ruleText = '';
    let answerVal = 0;

    if (currentType === 'add') {
      const step = difficulty === 'Zor' ? getRandomInt(5, 12) : getRandomInt(2, 6);
      const start = getRandomInt(1, 20);
      fullSeq = Array.from({ length: 7 }, (_, j) => start + step * j);
      ruleText = `Her adımda +${step} ekleniyor`;
    } else if (currentType === 'subtract') {
      const step = difficulty === 'Zor' ? getRandomInt(4, 9) : getRandomInt(2, 5);
      const start = step * 7 + getRandomInt(10, 30);
      fullSeq = Array.from({ length: 7 }, (_, j) => start - step * j);
      ruleText = `Her adımda -${step} eksiliyor`;
    } else if (currentType === 'multiply') {
      const mult = difficulty === 'Zor' ? 3 : 2;
      const start = getRandomInt(1, 4);
      fullSeq = Array.from({ length: 7 }, (_, j) => start * Math.pow(mult, j));
      ruleText = `Her adım ×${mult} ile çarpılıyor`;
    } else if (currentType === 'fibonacci') {
      const a = getRandomInt(1, 3);
      const b = getRandomInt(2, 4);
      fullSeq = [a, b];
      for (let j = 2; j < 7; j++) {
        fullSeq.push(fullSeq[j - 1] + fullSeq[j - 2]);
      }
      ruleText = 'Son iki sayının toplamı';
    } else {
      const step = getRandomInt(3, 7);
      const start = getRandomInt(5, 15);
      fullSeq = Array.from({ length: 7 }, (_, j) => start + step * j);
      ruleText = `Her adımda +${step}`;
    }

    // Pick 1 or 2 missing positions for a single unique solution
    const firstMissing = getRandomInt(2, fullSeq.length - 2);
    const missingIndices = [firstMissing];
    if (missingCount === 2 && fullSeq.length >= 5) {
      const candidates: number[] = [];
      for (let idx = 2; idx <= fullSeq.length - 2; idx++) {
        if (Math.abs(idx - firstMissing) > 1) candidates.push(idx);
      }
      if (candidates.length > 0) {
        missingIndices.push(candidates[getRandomInt(0, candidates.length - 1)]);
      } else {
        for (let idx = 2; idx <= fullSeq.length - 2; idx++) {
          if (idx !== firstMissing) {
            missingIndices.push(idx);
            break;
          }
        }
      }
    }
    missingIndices.sort((a, b) => a - b);
    answerVal = fullSeq[missingIndices[0]];

    const displaySeq = fullSeq.map((val, idx) => (missingIndices.includes(idx) ? null : val));

    patterns.push({
      id: `p-${i + 1}`,
      sequence: displaySeq,
      fullSequence: fullSeq,
      missingIndices,
      answer: answerVal,
      ruleDescription: ruleText,
      ruleType: currentType
    });
  }

  const builder = new WorksheetBuilder(ActivityType.NUMBER_PATTERN, 'Sayı Örüntüleri & Dizisel Mantık')
    .addPremiumHeader()
    .setInstruction('Sayı dizilerindeki mantıksal örüntü kuralını keşfet ve boş bırakılan kutucuklara doğru sayıları yaz.')
    .addSuccessIndicator();

  return {
    ...builder.build(),
    activityType: ActivityType.NUMBER_PATTERN,
    patterns,
    showRuleClue,
    difficulty,
    problemCount,
    settings: { difficulty, problemCount, patternKind, missingCount, showRuleClue },
    pedagogicalNote: 'Sayı örüntüsü; kural farkındalığı ve ardışık mantık çıkarımı becerisini güçlendirir.'
  };
}

// ═══════════════════════════════════════════════════════════════
// SAYI PİRAMİDİ (NUMBER_PYRAMID)
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumNumberPyramid(
  options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const customParams = (options.customParams || {}) as Record<string, unknown>;
  const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
  const nested = (options.numberPyramid || customParams.numberPyramid || optsCustomSettings.numberPyramid || {}) as Record<string, unknown>;
  const difficulty = String(customParams.difficulty ?? options.difficulty ?? 'Orta');
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };

  const rawHeight = Number(pick('pyramidHeight', 0));
  const baseSize = Math.max(2, Math.min(7, rawHeight || (difficulty === 'Zor' ? 5 : difficulty === 'Orta' ? 4 : 3)));
  const puzzleCount = Math.max(1, Math.min(8, Number(pick('puzzleCount', baseSize >= 5 ? 2 : 4)) || 4));
  const rawOperation = String(pick('operation', 'addition')).toLocaleLowerCase('tr-TR');
  const operation =
    rawOperation.includes('sub') || rawOperation.includes('çıkar') || rawOperation.includes('cikar')
      ? 'subtraction'
      : rawOperation.includes('mult') || rawOperation.includes('çarp') || rawOperation.includes('carp')
        ? 'multiplication'
        : 'addition';
  const maxBase = difficulty === 'Zor' ? 12 : difficulty === 'Orta' ? 8 : 5;

  const pyramids = Array.from({ length: puzzleCount }, (_, pIdx) => {
    let base: number[] = [];
    if (operation === 'subtraction') {
      base = Array.from({ length: baseSize }, () => getRandomInt(10, 30)).sort((a, b) => b - a);
    } else if (operation === 'multiplication') {
      base = Array.from({ length: baseSize }, () => getRandomInt(2, 4));
    } else {
      base = Array.from({ length: baseSize }, () => getRandomInt(1, maxBase));
    }

    const fullRows: number[][] = [base];
    let current = [...base];

    while (current.length > 1) {
      const next: number[] = [];
      for (let i = 0; i < current.length - 1; i++) {
        if (operation === 'subtraction') {
          next.push(Math.abs(current[i] - current[i + 1]));
        } else if (operation === 'multiplication') {
          next.push(current[i] * current[i + 1]);
        } else {
          next.push(current[i] + current[i + 1]);
        }
      }
      fullRows.push(next);
      current = next;
    }

    // Mask strategy for single unique solution
    // We reveal enough cells so that every unrevealed cell can be computed directly
    const displayRows: (number | null)[][] = fullRows.map((row, rIdx) => {
      if (rIdx === 0) {
        // Tabanda bazılarını gizle
        return row.map((val, cIdx) => (cIdx % 2 === 0 ? val : null));
      } else if (rIdx === fullRows.length - 1) {
        // En tepeyi göster veya gizle
        return row.map(() => (Math.random() > 0.5 ? row[0] : null));
      } else {
        return row.map((val, cIdx) => ((rIdx + cIdx) % 2 === 1 ? val : null));
      }
    });

    return {
      id: `pyr_${pIdx + 1}`,
      size: baseSize,
      operation,
      fullRows,
      displayRows: displayRows.reverse(), // Top to bottom order for UI
      solutionTop: fullRows[fullRows.length - 1][0]
    };
  });

  const builder = new WorksheetBuilder(ActivityType.NUMBER_PYRAMID, 'Sayı Piramitleri')
    .addPremiumHeader()
    .setInstruction('Kural: Üstteki kutu = altındaki komşu iki kutunun işlem sonucuna eşittir. Boş kutuları tamamla.')
    .addSuccessIndicator();

  return {
    ...builder.build(),
    activityType: ActivityType.NUMBER_PYRAMID,
    pyramids,
    baseSize,
    puzzleCount,
    operation,
    settings: { difficulty, pyramidHeight: baseSize, puzzleCount, operation },
    pedagogicalNote: 'Sayı piramidi; toplama/çıkarma/çarpma ilişkilerini ve ardışık akıl yürütmeyi güçlendirir.'
  };
}

// ═══════════════════════════════════════════════════════════════
// GÖRSEL ARİTMETİK
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumVisualArithmetic(
  _options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const items = ['🍎', '🍌', '⚽', '📚', '🌟', '🐱'];
  const equations = Array.from({ length: 8 }, () => {
    const a = getRandomInt(1, 5);
    const b = getRandomInt(1, 5);
    const itemA = items[getRandomInt(0, items.length - 1)];
    const itemB = items[getRandomInt(0, items.length - 1)];
    return {
      visual: `${itemA.repeat(a)} + ${itemB.repeat(b)}`,
      equation: `${a} + ${b}`,
      answer: a + b
    };
  });

  const reverseEqs = [
    { visual: '🍎🍎🍎 + ??? = 🍎🍎🍎🍎🍎', answer: '🍎🍎 (2)' },
    { visual: '⚽⚽⚽⚽ − ⚽⚽ = ???', answer: '⚽⚽ (2)' },
    { visual: '📚 × 3 = ???', answer: '📚📚📚 (3)' },
  ];

  const builder = new WorksheetBuilder(ActivityType.VISUAL_ARITHMETIC, 'Görsel Aritmetik')
    .addPremiumHeader()
    .setInstruction('Nesneleri sayarak işlemi çöz ve sonucu yaz.')
    .addPrimaryActivity('table', {
      title: '🎨 Nesnelerle Toplama',
      headers: ['#', 'Görsel İşlem', 'Sonuç'],
      rows: equations.map((eq, i) => [`${i + 1}`, eq.visual, '______'])
    })
    .addSupportingDrill('Tersine Mühendislik', {
      questions: reverseEqs.map((re, i) => `${i + 1}. ${re.visual}  →  Cevap: ____________`)
    });

  return builder.addSuccessIndicator().build();
}

// ═══════════════════════════════════════════════════════════════
// SAYI HİSSİ (NUMBER_SENSE)
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumNumberSense(
  _options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const comparisons = Array.from({ length: 10 }, () => {
    const a = getRandomInt(10, 99);
    const b = getRandomInt(10, 99);
    return { a, b, symbol: '___' };
  });

  const estimations = [
    { q: '49 + 52 ≈ ?', hint: '~50 + ~50', approx: 100 },
    { q: '98 + 103 ≈ ?', hint: '~100 + ~100', approx: 200 },
    { q: '27 × 4 ≈ ?', hint: '~25 × 4 veya ~30 × 4', approx: 108 },
    { q: '312 − 198 ≈ ?', hint: '~300 − ~200', approx: 114 },
  ];

  const builder = new WorksheetBuilder(ActivityType.NUMBER_SENSE, 'Sayı Hissi Çalışması')
    .addPremiumHeader()
    .setInstruction('Sayıları karşılaştır (<, >, =), tahmini sonuçları bul.')
    .addPrimaryActivity('table', {
      title: '⚖️ Büyük mü Küçük mü?  ( <  >  = )',
      headers: ['Sayı 1', 'Karşılaştırma', 'Sayı 2'],
      rows: comparisons.map(c => [String(c.a), '______', String(c.b)])
    })
    .addSupportingDrill('🎯 Tahmini Hesaplama', {
      questions: estimations.map((e, i) => `${i + 1}. ${e.q}   İpucu: ${e.hint}\n   Tahminin: ______`)
    });

  return builder.addSuccessIndicator().build();
}

// ═══════════════════════════════════════════════════════════════
// TAHMİN (ESTIMATION)
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumEstimation(
  _options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const jarItems = [
    { item: 'Bilye', actualCount: 47, clue: 'Kavanozun yarısı dolu' },
    { item: 'Şeker', actualCount: 82, clue: 'Kavanoz taşmak üzere' },
    { item: 'Düğme', actualCount: 23, clue: 'Kavanozun çeyreği dolu' },
    { item: 'Boncuk', actualCount: 65, clue: 'Kavanozun 2/3\'ü dolu' },
    { item: 'Fındık', actualCount: 34, clue: 'Bir avuçtan biraz fazla' },
  ];

  const lengthItems = [
    { item: 'Sınıf tahtası', approx: '3 metre' },
    { item: 'Bir kalem', approx: '18 cm' },
    { item: 'Kapı yüksekliği', approx: '2 metre' },
  ];

  const builder = new WorksheetBuilder(ActivityType.ESTIMATION, 'Tahmin Çalışması')
    .addPremiumHeader()
    .setInstruction('Her soru için önce tahminini yaz. Sonra kontrol et!')
    .addPrimaryActivity('table', {
      title: '🏺 Kaç Tane Var?',
      headers: ['#', 'Kavanozda Ne Var?', 'İpucu', 'Tahmin', 'Gerçek'],
      rows: jarItems.map((ji, i) => [`${i + 1}`, ji.item, ji.clue, '______', '______'])
    })
    .addSupportingDrill('📏 Ne Kadar Uzun?', {
      questions: lengthItems.map((li, i) => `${i + 1}. ${li.item} ne kadar uzundur?\n   Tahminim: ____________`)
    });

  return builder.addSuccessIndicator().build();
}

// ═══════════════════════════════════════════════════════════════
// KENDOKU (İŞLEM BLOKLARI)
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumKendoku(
  options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const opts = options as Record<string, unknown>;
  const customParams = (options.customParams || {}) as Record<string, unknown>;
  const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
  const nested = (options.kendoku || customParams.kendoku || optsCustomSettings.kendoku || {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested (kendoku)
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [customParams, opts, optsCustomSettings, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };
  const difficulty = String(pick('difficulty', 'Orta'));

  const rawGrid = Number(pick('gridSize', NaN));
  const size = Number.isFinite(rawGrid) && rawGrid > 0
    ? Math.min(Math.max(Math.round(rawGrid), 3), 6)
    : (difficulty === 'Zor' ? 5 : difficulty === 'Orta' ? 4 : 3);
  const rawPuzzleCount = Number(pick('puzzleCount', NaN));
  const puzzleCount = Number.isFinite(rawPuzzleCount) && rawPuzzleCount > 0
    ? Math.min(Math.round(rawPuzzleCount), 6)
    : (size >= 5 ? 2 : 4);

  // Determine available operations
  const operationSet = String(pick('operationSet', 'add_sub'));
  let operations = ['+'];
  if (operationSet === 'add_sub') operations = ['+', '-'];
  if (operationSet === 'all_ops') operations = ['+', '-', '×', '÷'];

  const cageComplexity = String(pick('cageComplexity', 'medium'));
  const rawHintRatio = Number(pick('hintRatio', 15));
  const hintRatio = Number.isFinite(rawHintRatio) ? Math.min(Math.max(rawHintRatio, 0), 100) : 15;
  const showOperators = pick<boolean>('showOperators', true) !== false;

  const puzzles = [];

  for (let pIdx = 0; pIdx < puzzleCount; pIdx++) {
    // Generate Latin Square of size N
    const baseRow = Array.from({ length: size }, (_, i) => i + 1);
    const latinSquare: number[][] = [];
    for (let r = 0; r < size; r++) {
      const shift = (r + pIdx) % size;
      latinSquare.push([...baseRow.slice(shift), ...baseRow.slice(0, shift)]);
    }

    // Partition grid into cages
    const cages: Array<{
      id: string;
      cells: Array<[number, number]>;
      target: number;
      op: string;
    }> = [];

    const visited = Array.from({ length: size }, () => Array(size).fill(false));

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (visited[r][c]) continue;

        const cageCells: Array<[number, number]> = [[r, c]];
        visited[r][c] = true;

        // Neighboring cell logic
        const neighbors: Array<[number, number]> = [];
        if (r + 1 < size && !visited[r + 1][c]) neighbors.push([r + 1, c]);
        if (c + 1 < size && !visited[r][c + 1]) neighbors.push([r, c + 1]);

        const addNeighborChance = cageComplexity === 'simple' ? 0.45 : (cageComplexity === 'complex' ? 0.85 : 0.65);
        if (neighbors.length > 0 && Math.random() < addNeighborChance) {
          const next = neighbors[getRandomInt(0, neighbors.length - 1)];
          cageCells.push(next);
          visited[next[0]][next[1]] = true;
          // Complex: occasionally extend to L-shape (3 cells)
          if (cageComplexity === 'complex' && cageCells.length === 2 && Math.random() > 0.5) {
            const extra: Array<[number, number]> = [];
            const [nr, nc] = next;
            if (nr + 1 < size && !visited[nr + 1][nc]) extra.push([nr + 1, nc]);
            if (nc + 1 < size && !visited[nr][nc + 1]) extra.push([nr, nc + 1]);
            if (extra.length > 0) {
              const ex = extra[getRandomInt(0, extra.length - 1)];
              cageCells.push(ex);
              visited[ex[0]][ex[1]] = true;
            }
          }
        }

        // Calculate target and operator
        const vals = cageCells.map(([cr, cc]) => latinSquare[cr][cc]);
        let op = operations[getRandomInt(0, operations.length - 1)] || '+';
        let target = 0;

        if (cageCells.length === 1) {
          op = '';
          target = vals[0];
        } else if (op === '+') {
          target = vals.reduce((acc, v) => acc + v, 0);
        } else if (op === '-') {
          target = Math.abs(vals[0] - vals[1]);
        } else if (op === '×') {
          target = vals.reduce((acc, v) => acc * v, 1);
        } else if (op === '÷') {
          const maxVal = Math.max(vals[0], vals[1]);
          const minVal = Math.min(vals[0], vals[1]);
          if (maxVal % minVal === 0) {
            target = maxVal / minVal;
          } else {
            op = '+';
            target = vals[0] + vals[1];
          }
        }

        cages.push({
          id: `c_${r}_${c}`,
          cells: cageCells,
          target,
          op: showOperators ? op : ''
        });
      }
    }

    // Pre-filled hint cells based on hintRatio
    const initialGrid = latinSquare.map((row) =>
      row.map((val) => (Math.random() * 100 < hintRatio ? val : null))
    );

    puzzles.push({
      id: `puz_${pIdx + 1}`,
      size,
      solution: latinSquare,
      initialGrid,
      cages
    });
  }

  const builder = new WorksheetBuilder(ActivityType.KENDOKU, 'Kendoku Bulmacaları')
    .addPremiumHeader()
    .setInstruction('Her satır ve sütunda 1-N arası sayılar birer kez bulunur. Kafeslerdeki işlem sonuçlarına göre boşlukları doldur.')
    .addSuccessIndicator();

  return {
    ...builder.build(),
    puzzles,
    gridSize: size,
    puzzleCount,
    showOperators,
    settings: { difficulty, gridSize: size, puzzleCount, operationSet, cageComplexity, hintRatio, showOperators },
    pedagogicalNote: 'Kendoku; işlem bloklarıyla mantıksal çıkarım ve sayı yerleşimi becerisini güçlendirir.'
  };
}

// ═══════════════════════════════════════════════════════════════
// MATEMATİK STÜDYOSU (MATH_STUDIO) — Temel Dril
// ═══════════════════════════════════════════════════════════════
export async function generateOfflinePremiumMathStudio(
  options: GeneratorOptions
): Promise<SingleWorksheetData> {
  const { difficulty = 'Orta' } = options;
  const maxNum = difficulty === 'Zor' ? 100 : difficulty === 'Orta' ? 50 : 20;

  const drills = {
    toplama: Array.from({ length: 5 }, () => {
      const a = getRandomInt(1, maxNum); const b = getRandomInt(1, maxNum);
      return `${a} + ${b} = ______`;
    }),
    cikarma: Array.from({ length: 5 }, () => {
      const a = getRandomInt(10, maxNum); const b = getRandomInt(1, a);
      return `${a} − ${b} = ______`;
    }),
    carpma: Array.from({ length: 5 }, () => {
      const a = getRandomInt(2, 12); const b = getRandomInt(2, 9);
      return `${a} × ${b} = ______`;
    }),
    bolme: Array.from({ length: 5 }, () => {
      const b = getRandomInt(2, 9); const result = getRandomInt(2, 10); const a = b * result;
      return `${a} ÷ ${b} = ______`;
    }),
  };

  const wordProblems = [
    'Bahçede 15 kırmızı ve 8 sarı gül var. Toplam kaç gül vardır?',
    'Ali\'nin 42 bilyesi var. 17 tanesini arkadaşına verdi. Kaç bilyesi kaldı?',
    'Her kutuda 6 kalem var. 4 kutu alırsan kaç kalemin olur?',
  ];

  const builder = new WorksheetBuilder(ActivityType.MATH_STUDIO, 'Matematik Drili')
    .addPremiumHeader()
    .setInstruction('Her bölümdeki işlemleri çöz. Süre tutabilirsin!')
    .addPrimaryActivity('dual_column', {
      left: {
        title: '➕ Toplama',
        items: drills.toplama
      },
      right: {
        title: '➖ Çıkarma',
        items: drills.cikarma
      }
    });

  builder.addPrimaryActivity('dual_column', {
    left: {
      title: '✖️ Çarpma',
      items: drills.carpma
    },
    right: {
      title: '➗ Bölme',
      items: drills.bolme
    }
  });

  builder.addSupportingDrill('📝 Sözel Problemler', {
    questions: wordProblems.map((p, i) => `${i + 1}. ${p}\n   İşlem: _________ Cevap: _________`)
  });

  return builder.addSuccessIndicator().build();
}
