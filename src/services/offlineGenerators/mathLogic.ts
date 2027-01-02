
import { GeneratorOptions, NumberPathLogicData, MathPuzzleData } from '../../types';
import { getRandomInt, getRandomItems } from './helpers';

/**
 * Matematik Bulmacaları (Meyve Denklemleri) Yerel Üretici
 */
export const generateOfflineMathPuzzle = async (options: GeneratorOptions): Promise<MathPuzzleData[]> => {
    const { worksheetCount = 1 } = options;
    const itemCount = (options.itemCount || 6) as number;
    const operationType = (options.operationType || 'mixed') as string;
    const numberRange = (options.numberRange || '1-20') as string;
    const _puzzleType = (options.puzzleType || 'visual') as string;
    const wc = worksheetCount as number || 1;
    const ic = itemCount as number || 6;

    const pages: MathPuzzleData[] = [];

    const objects = [
        { name: 'Elma', prompt: 'apple' }, { name: 'Armut', prompt: 'pear' },
        { name: 'Muz', prompt: 'banana' }, { name: 'Çilek', prompt: 'strawberry' },
        { name: 'Karpuz', prompt: 'watermelon' }, { name: 'Portakal', prompt: 'orange' },
        { name: 'Üzüm', prompt: 'grape' }, { name: 'Kiraz', prompt: 'cherry' },
        { name: 'Limon', prompt: 'lemon' }, { name: 'Şeftali', prompt: 'peach' }
    ];

    let [rangeMin, rangeMax] = numberRange.split('-').map(Number);
    if (isNaN(rangeMin)) rangeMin = 1;
    if (isNaN(rangeMax)) rangeMax = 20;

    const pickValues = (opType: string) => {
        let a: number, b: number, c: number;
        switch (opType) {
            case 'add':
                a = getRandomInt(rangeMin, rangeMax / 2);
                b = getRandomInt(rangeMin, rangeMax / 2);
                c = getRandomInt(rangeMin, rangeMax / 2);
                break;
            case 'mult':
                a = getRandomInt(2, Math.min(10, rangeMax / 2));
                b = getRandomInt(2, Math.min(10, rangeMax / 2));
                c = getRandomInt(2, Math.min(10, rangeMax / 2));
                break;
            case 'expert':
                a = getRandomInt(rangeMin, rangeMax);
                b = getRandomInt(rangeMin, rangeMax);
                c = getRandomInt(rangeMin, rangeMax);
                break;
            default:
                a = getRandomInt(rangeMin, rangeMax / 2);
                b = getRandomInt(rangeMin, rangeMax / 2);
                c = getRandomInt(rangeMin, rangeMax / 2);
        }
        return { a: Math.max(a, 1), b: Math.max(b, 1), c: Math.max(c, 1) };
    };

    const makeObjects = (objs: typeof objects, vals: { a: number; b: number; c: number }) => [
        { name: objs[0].name, value: vals.a, imagePrompt: objs[0].prompt },
        { name: objs[1].name, value: vals.b, imagePrompt: objs[1].prompt },
        { name: objs[2].name, value: vals.c, imagePrompt: objs[2].prompt }
    ];

    const makeAddEquations = (objs: typeof objects, vals: { a: number; b: number; c: number }) => [
        {
            leftSide: [{ objectName: objs[0].name, multiplier: 2 }],
            operator: '+',
            rightSide: vals.a * 2
        },
        {
            leftSide: [{ objectName: objs[1].name, multiplier: 3 }],
            operator: '+',
            rightSide: vals.b * 3
        },
        {
            leftSide: [
                { objectName: objs[0].name, multiplier: 1 },
                { objectName: objs[1].name, multiplier: 1 },
                { objectName: objs[2].name, multiplier: 1 }
            ],
            operator: '+',
            rightSide: vals.a + vals.b + vals.c
        }
    ];

    const makeMixedEquations = (objs: typeof objects, vals: { a: number; b: number; c: number }) => {
        const eqs: { leftSide: { objectName: string; multiplier: number }[]; operator: string; rightSide: number }[] = [];
        const { a, b, c } = vals;
        const useAdd = Math.random() > 0.5;

        eqs.push({
            leftSide: [{ objectName: objs[0].name, multiplier: 2 }],
            operator: '+',
            rightSide: a * 2
        });

        if (useAdd) {
            eqs.push({
                leftSide: [
                    { objectName: objs[0].name, multiplier: 1 },
                    { objectName: objs[1].name, multiplier: 2 }
                ],
                operator: '+',
                rightSide: a + b * 2
            });
            const [bigger, smaller] = b >= c ? [objs[1].name, objs[2].name] : [objs[2].name, objs[1].name];
            const diff = Math.abs(b - c);
            eqs.push({
                leftSide: [
                    { objectName: bigger, multiplier: 1 },
                    { objectName: smaller, multiplier: 1 }
                ],
                operator: '-',
                rightSide: diff
            });
        } else {
            eqs.push({
                leftSide: [
                    { objectName: objs[0].name, multiplier: 1 },
                    { objectName: objs[1].name, multiplier: 1 }
                ],
                operator: '+',
                rightSide: a + b
            });
            eqs.push({
                leftSide: [
                    { objectName: objs[1].name, multiplier: 1 },
                    { objectName: objs[2].name, multiplier: 1 }
                ],
                operator: '+',
                rightSide: b + c
            });
        }
        return eqs;
    };

    const makeFinalQuestion = (objs: typeof objects, vals: { a: number; b: number; c: number }, opType: string): { question: string; answer: number } => {
        const { a, b, c } = vals;
        const patterns: { question: string; answer: number }[] = [
            { question: `${objs[0].name} + ${objs[1].name} + ${objs[2].name} = ?`, answer: a + b + c },
            { question: `${objs[0].name} + ${objs[1].name} - ${objs[2].name} = ?`, answer: Math.max(a + b - c, 1) },
            { question: `${objs[0].name} × 2 + ${objs[1].name} = ?`, answer: a * 2 + b },
            { question: `${objs[0].name} + ${objs[1].name} × 2 = ?`, answer: a + b * 2 }
        ];

        if (opType === 'add') return patterns[0];
        if (opType === 'mult') return { question: `${objs[0].name} × ${objs[1].name} = ?`, answer: a * b };

        return patterns[getRandomInt(0, patterns.length - 1)];
    };

    for (let p = 0; p < wc; p++) {
        const puzzles = [];
        for (let i = 0; i < ic; i++) {
            const selectedObjs = getRandomItems(objects, 3);
            const vals = pickValues(operationType);
            const eqs = operationType === 'add' ? makeAddEquations(selectedObjs, vals)
                : makeMixedEquations(selectedObjs, vals);
            const { question, answer } = makeFinalQuestion(selectedObjs, vals, operationType);
            const puzzleObjects = makeObjects(selectedObjs, vals);

            puzzles.push({
                id: `puzzle-${i}`,
                objects: puzzleObjects,
                equations: eqs,
                finalQuestion: question,
                answer: answer.toString()
            });
        }

        pages.push({
            title: "Matematiksel Mantık Bulmacası",
            instruction: "Tablodaki nesnelerin sayısal değerlerini denklemleri çözerek bul ve son işlemi tamamla!",
            puzzles
        });
    }
    return pages;
};



export const generateOfflineNumberPathLogic = async (options: GeneratorOptions): Promise<NumberPathLogicData[]> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.numberPathLogic || customParams.numberPathLogic || optsCustomSettings.numberPathLogic || {}) as Record<string, unknown>;
    // Öncelik: customParams > options (üst düzey) > customSettings > nested
    const merged = { ...nested, ...optsCustomSettings, ...options, ...customParams };

    const difficulty = String(customParams.difficulty ?? options.difficulty ?? optsCustomSettings.difficulty ?? 'Orta');
    const codeLength = Math.max(2, Math.min(6, Number(merged.codeLength ?? options.codeLength ?? 4) || 4));
    const itemCount = Math.max(1, Math.min(12, Number(merged.itemCount ?? options.itemCount ?? 8) || 8));
    const worksheetCount = Math.max(1, Number(merged.worksheetCount ?? options.worksheetCount ?? 1) || 1);

    const isExpert = difficulty === 'Uzman';
    const isHard = difficulty === 'Zor' || isExpert;
    const isEasy = difficulty === 'Başlangıç' || difficulty === 'Kolay';

    const operations = isEasy ? ['+', '-'] : (difficulty === 'Orta' ? ['+', '-', '*'] : ['+', '-', '*']);
    const valueMin = isEasy ? 2 : (isHard ? 3 : 2);
    const valueMax = isEasy ? 5 : (isExpert ? 9 : (isHard ? 7 : 6));
    const startMin = isEasy ? 1 : (isHard ? (isExpert ? 10 : 5) : 2);
    const startMax = isEasy ? 10 : (isExpert ? 30 : (isHard ? 25 : 15));

    const pages: NumberPathLogicData[] = [];
    const SYMBOLS = ['circle', 'square', 'triangle', 'hexagon', 'star'];
    const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
    for (let p = 0; p < worksheetCount; p++) {
        const legend = SYMBOLS.map((s, i) => {
            const op = operations[i % operations.length];
            const value = op === '*' ? getRandomInt(valueMin, Math.max(valueMin, valueMax - 2)) : getRandomInt(valueMin, valueMax);
            return { symbol: s, operation: op, value, color: COLORS[i] };
        });
        const chains = Array.from({ length: itemCount }, () => {
            const startNumber = getRandomInt(startMin, startMax);
            const steps = [];
            let currentVal = startNumber;
            const stepsCount = codeLength;
            for (let s = 0; s < stepsCount; s++) {
                const leg = legend[getRandomInt(0, legend.length - 1)];
                let stepVal = currentVal;
                if (leg.operation === '+') stepVal += leg.value;
                else if (leg.operation === '-') stepVal -= leg.value;
                else if (leg.operation === '*') stepVal *= leg.value;

                if (stepVal < 0) {
                    stepVal = currentVal + leg.value;
                    steps.push({ symbol: leg.symbol, expectedValue: stepVal, fallbackOperation: '+' });
                } else {
                    steps.push({ symbol: leg.symbol, expectedValue: stepVal });
                }
                currentVal = stepVal;
            }
            return { startNumber, steps };
        });
        pages.push({
            title: "Ultra Sembolik İşlem Zinciri",
            instruction: "Sembollerin kurallarını keşfet ve işlem zincirlerini adım adım çözerek sonuca ulaş.",
            legend,
            chains,
            settings: { difficulty, codeLength, itemCount, worksheetCount },
            pedagogicalNote: 'Sembolik zincir; işlem örüntüsü farkındalığı ve ardışık işlem takibi becerisini güçlendirir.'
        } as unknown as NumberPathLogicData);
    }
    return pages;
};
