import { GeneratorOptions, NumberSenseData, VisualArithmeticData, MathMemoryCardsData, MathMemoryCard, MoneyCountingData, ClockReadingData } from '../../types';
import { getRandomInt, shuffle } from './helpers';

/**
 * Saat Okuma Yerel Üretici (Hızlı Mod)
 */
export const generateOfflineClockReading = async (options: GeneratorOptions): Promise<ClockReadingData[]> => {
    // Moved to clockReading.ts to avoid duplication.
    const { generateOfflineClockReading: realGenerator } = await import('./clockReading');
    return realGenerator(options);
};

export const generateOfflineNumberSense = async (options: GeneratorOptions): Promise<NumberSenseData[]> => {
    const { worksheetCount, difficulty } = options as Record<string, unknown>;
    return Array.from({ length: (worksheetCount as number) ?? 1 }, () => {
        const exercises: NumberSenseData['exercises'] = [];
        const start = getRandomInt(0, 5);
        exercises.push({ type: 'missing', values: [start, start + 1, start + 2, start + 3], target: start + 2, visualType: 'number-line-advanced' });
        return { title: `Sayı Hissi (${difficulty})`, instruction: 'Eksiği bul.', exercises };
    });
};

export const generateOfflineMoneyCounting = async (options: GeneratorOptions): Promise<MoneyCountingData[]> => {
    // Moved to financialMath.ts
    const { generateOfflineMoneyCounting: realGenerator } = await import('./financialMath');
    return realGenerator(options);
};

export const generateOfflineVisualArithmetic = async (options: GeneratorOptions): Promise<VisualArithmeticData[]> => {
    const { worksheetCount } = options as Record<string, unknown>;
    return Array.from({ length: (worksheetCount as number) ?? 1 }, () => ({
        title: 'Görsel Aritmetik',
        instruction: 'İşlemleri tamamla.',
        problems: [{ num1: 5, num2: 3, operator: '+', answer: 8, visualType: 'ten-frame' }]
    }));
};

/**
 * Matematik Hafıza Kartları — tüm ayarları dinler:
 * variant ('op-res' | 'vis-num' | 'eq-eq'), selectedOperations, visualStyle,
 * itemCount, difficulty, showNumbers, fastMode.
 */
export const generateOfflineMathMemoryCards = async (options: GeneratorOptions): Promise<MathMemoryCardsData[]> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.mathMemoryCards || customParams.mathMemoryCards || optsCustomSettings.mathMemoryCards || {}) as Record<string, unknown>;
    const difficulty = String(customParams.difficulty ?? options.difficulty ?? 'Orta');
    const pick = <T,>(key: string, fallback: T): T => {
        const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
        for (const src of sources) {
            const val = src[key];
            if (val !== undefined && val !== null && val !== '') return val as T;
        }
        return fallback;
    };

    const worksheetCount = Math.max(1, Number(pick('worksheetCount', 1)) || 1);
    const rawVariant = String(pick('variant', 'op-res')).toLocaleLowerCase('tr-TR');
    const variant = rawVariant === 'vis-num' ? 'vis-num' : rawVariant === 'eq-eq' ? 'eq-eq' : 'op-res';
    const rawOps = customParams.selectedOperations ?? options.selectedOperations ?? optsCustomSettings.selectedOperations ?? nested.selectedOperations;
    const selectedOperations: string[] = Array.isArray(rawOps) && (rawOps as string[]).length > 0
        ? (rawOps as string[]).map(op => {
            const v = String(op).toLocaleLowerCase('tr-TR');
            if (v === 'add' || v === 'toplama' || v === '+') return 'add';
            if (v === 'sub' || v === 'subtract' || v === 'çıkarma' || v === '-') return 'sub';
            if (v === 'mul' || v === 'multiply' || v === 'çarpma' || v === '×' || v === '*') return 'mul';
            if (v === 'div' || v === 'divide' || v === 'bölme' || v === '÷' || v === '/') return 'div';
            return v;
        })
        : ['add'];

    const itemCount = Math.max(8, Math.min(32, Number(pick('itemCount', 16)) || 16));
    const visualStyle = String(pick('visualStyle', 'ten-frame'));
    const showNumbers = pick<boolean>('showNumbers', true) !== false;
    const fastMode = Boolean(pick('fastMode', false));
    const worksheetCountSafe = Math.max(1, worksheetCount);

    const determineRange = (): { min: number; max: number } => {
        if (difficulty === 'Başlangıç' || difficulty === 'Kolay') return { min: 3, max: 12 };
        if (difficulty === 'Zor' || difficulty === 'Uzman') return { min: 10, max: 40 };
        return { min: 5, max: 20 };
    };

    const { min, max } = determineRange();
    const pages: MathMemoryCardsData[] = [];

    const buildOperationExpression = (target: number, forcedOp?: string): { text: string; usedOp: string } => {
        const op = forcedOp || selectedOperations[getRandomInt(0, selectedOperations.length - 1)];
        if (op === 'sub') {
            const start = target + getRandomInt(1, Math.max(2, Math.floor(max / 4)));
            return { text: `${start} - ${start - target}`, usedOp: 'sub' };
        }
        if (op === 'mul') {
            const factors: number[] = [];
            for (let f = 2; f <= 9; f++) {
                if (target % f === 0 && target / f >= 1 && target / f <= 9) factors.push(f);
            }
            if (factors.length > 0) {
                const f = factors[getRandomInt(0, factors.length - 1)];
                return { text: `${target / f} × ${f}`, usedOp: 'mul' };
            }
            return { text: `${Math.max(1, target - 3)} + 3`, usedOp: 'add' };
        }
        if (op === 'div') {
            const divisors: number[] = [];
            for (let d = 2; d <= 9; d++) {
                if (target % d === 0 && target / d >= 1 && target / d <= 9) divisors.push(d);
            }
            if (divisors.length > 0) {
                const d = divisors[getRandomInt(0, divisors.length - 1)];
                return { text: `${target} ÷ ${d}`, usedOp: 'div' };
            }
            return { text: `${Math.max(1, target - 2)} + 2`, usedOp: 'add' };
        }
        const addend = getRandomInt(1, Math.max(1, target - 1));
        return { text: `${addend} + ${target - addend}`, usedOp: 'add' };
    };

    const numberWords = ['Sıfır', 'Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı', 'Yedi', 'Sekiz', 'Dokuz', 'On',
        'On Bir', 'On İki', 'On Üç', 'On Dört', 'On Beş', 'On Altı', 'On Yedi', 'On Sekiz', 'On Dokuz', 'Yirmi',
        'Yirmi Bir', 'Yirmi İki', 'Yirmi Üç', 'Yirmi Dört', 'Yirmi Beş', 'Yirmi Altı', 'Yirmi Yedi', 'Yirmi Sekiz', 'Yirmi Dokuz', 'Otuz',
        'Otuz Bir', 'Otuz İki', 'Otuz Üç', 'Otuz Dört', 'Otuz Beş', 'Otuz Altı', 'Otuz Yedi', 'Otuz Sekiz', 'Otuz Dokuz', 'Kırk'];

    const visualStyles = ['ten-frame', 'dice', 'blocks'];

    for (let p = 0; p < worksheetCountSafe; p++) {
        const cards: MathMemoryCard[] = [];
        const pairCount = Math.max(4, Math.floor(itemCount / 2));
        const usedNumbers = new Set<number>();

        for (let i = 0; i < pairCount; i++) {
            let target = getRandomInt(min, max);
            let guard = 0;
            while (usedNumbers.has(target) && guard < 100) {
                target = getRandomInt(min, max + 10);
                guard++;
            }
            usedNumbers.add(target);
            const pairId = `p${i}`;

            if (variant === 'vis-num') {
                const chosenVisual = visualStyles.includes(visualStyle) ? visualStyle : visualStyles[getRandomInt(0, visualStyles.length - 1)];
                cards.push({ id: `c${i}a`, pairId, type: 'number', content: String(target), numValue: target });
                cards.push({ id: `c${i}b`, pairId, type: 'visual', content: '', numValue: target, visualType: chosenVisual });
            } else if (variant === 'eq-eq') {
                // İki farklı işlem ifadesi aynı sayıya ulaşır (eşitlik eşleştirme)
                const firstOp = selectedOperations[i % selectedOperations.length];
                const secondOp = selectedOperations[(i + 1) % selectedOperations.length];
                const first = buildOperationExpression(target, firstOp);
                let second = buildOperationExpression(target, secondOp);
                let attempts = 0;
                while (second.text === first.text && attempts < 20) {
                    second = buildOperationExpression(target, selectedOperations[(i + attempts + 2) % selectedOperations.length]);
                    attempts++;
                }
                cards.push({ id: `c${i}a`, pairId, type: 'operation', content: first.text, numValue: target });
                cards.push({ id: `c${i}b`, pairId, type: 'operation', content: second.text, numValue: target });
            } else {
                // 'op-res': Sayı kartı + işlem (veya fastMode'da sadece işlem) eşleşmesi
                cards.push({ id: `c${i}a`, pairId, type: 'number', content: String(target), numValue: target });
                const expr = buildOperationExpression(target);
                cards.push({ id: `c${i}b`, pairId, type: 'operation', content: expr.text, numValue: target });
            }
        }

        pages.push({
            activityType: 'MATH_MEMORY_CARDS',
            title: 'Gelişmiş Matematik Hafıza Kartları',
            instruction: 'Kartları dış çerçevelerinden kesin. Ters çevirip eşlerini bularak hafıza oyununu oynayın.',
            settings: {
                showNumbers,
                difficulty,
                gridCols: 4,
                cardCount: cards.length,
                variant,
                fastMode,
                selectedOperations,
                visualStyle,
                itemCount: cards.length,
            },
            cards: shuffle(cards),
            pedagogicalNote: 'Matematik hafıza kartları; sayı-görsel eşleştirme ve çalışma belleği becerisini güçlendirir.'
        } as MathMemoryCardsData & { activityType: string });
    }
    return pages;
};
