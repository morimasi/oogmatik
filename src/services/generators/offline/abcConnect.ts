import { AbcConnectData, GeneratorOptions } from '../../../types';

/**
 * ABC Bağlama Ultra-Profesyonel Yerel Üretici
 * Çoklu modlar (Romen, Harf, Nokta, İşlem) ve akıllı yerleşim içerir.
 */
export const generateOfflineAbcConnect = async (options: GeneratorOptions): Promise<AbcConnectData[]> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.abcConnect || customParams.abcConnect || optsCustomSettings.abcConnect || {}) as Record<string, unknown>;
    const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
    const pick = <T,>(key: string, fallback: T): T => {
        for (const src of sources) {
            const val = src[key];
            if (val !== undefined && val !== null && val !== '') return val as T;
        }
        return fallback;
    };

    const difficulty = String(pick('difficulty', 'Orta'));
    const worksheetCount = Math.max(1, Number(pick('worksheetCount', 1)) || 1);
    const rawGrid = Number(pick('gridSize', 5));
    const gridSize = Number.isFinite(rawGrid) ? Math.min(Math.max(Math.round(rawGrid), 4), 8) : 5;
    const variant = String(pick('variant', 'roman')) as 'roman' | 'case' | 'dots' | 'math';
    const density = String(pick('density', 'medium'));
    const pairCountRaw = Number(pick('pairCount', NaN));

    const romanMap: Record<number, string> = {
        1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X',
        11: 'XI', 12: 'XII', 13: 'XIII', 14: 'XIV', 15: 'XV', 16: 'XVI'
    };

    const activities: AbcConnectData[] = [];

    for (let c = 0; c < worksheetCount; c++) {
        const dim = gridSize;
        const maxPairs = Math.floor((dim * dim) / 2);
        const difficultyBias = difficulty === 'Kolay' || difficulty === 'Başlangıç' ? -1 : (difficulty === 'Zor' || difficulty === 'Uzman' ? 1 : 0);
        const densityFactor = density === 'high' ? 2 : (density === 'low' ? 1.2 : 1.5);
        const autoPairs = Math.max(2, Math.floor(dim * densityFactor) + difficultyBias);
        const pairCount = Number.isFinite(pairCountRaw) && pairCountRaw > 0
            ? Math.min(Math.max(Math.round(pairCountRaw), 2), maxPairs)
            : Math.min(Math.max(autoPairs, 2), maxPairs);
        const paths: AbcConnectData['paths'] = [];
        const usedCells = new Set<string>();

        const getRandomEmptyCell = () => {
            let x = 0;
            let y = 0;
            let key = '';
            let attempts = 0;
            do {
                x = Math.floor(Math.random() * dim);
                y = Math.floor(Math.random() * dim);
                key = `${x},${y}`;
                attempts++;
            } while (usedCells.has(key) && attempts < 100);
            return { x, y, key };
        };

        const startValueIndex = Math.floor(Math.random() * 5) + 1;

        for (let i = 0; i < pairCount; i++) {
            const val = startValueIndex + i;
            const startCell = getRandomEmptyCell();
            usedCells.add(startCell.key);
            const endCell = getRandomEmptyCell();
            usedCells.add(endCell.key);

            let value: string | number = val;
            let matchValue: string | number = romanMap[val] || val.toString();
            if (variant === 'case') {
                const letter = String.fromCharCode(64 + ((val - 1) % 26) + 1);
                value = letter;
                matchValue = letter.toLowerCase();
            } else if (variant === 'dots') {
                matchValue = `dots-${val}`;
            } else if (variant === 'math') {
                matchValue = val + 1;
            } else {
                matchValue = romanMap[val] || val.toString();
            }

            paths.push({
                id: `path_${i}`,
                start: { x: startCell.x, y: startCell.y },
                end: { x: endCell.x, y: endCell.y },
                value,
                matchValue
            });
        }

        const andMatch =
            variant === 'roman' ? 'Romen rakamı'
                : variant === 'case' ? 'büyük/küçük harf eşi'
                    : variant === 'dots' ? 'nokta sayısı'
                        : 'toplama sonucu';

        const activity = {
            title: `ABC Bağlama (${dim}x${dim})`,
            instruction: `Sayıları karşılık gelen ${andMatch} ile, çizgiler birbirini kesmeden birleştir.`,
            activityType: 'ABC_CONNECT',
            gridDim: dim,
            variant,
            density,
            difficulty,
            pairCount,
            settings: { gridSize: dim, variant, density, difficulty, pairCount, showAnswerKey: false, includeSelfEval: true },
            paths,
            pedagogicalNote: 'ABC bağlama; eşleştirme, görsel-mantıksal ilişki ve ince motor planlama becerisini güçlendirir.',
            targetSkills: ['Görsel Eşleştirme', 'Mantıksal İlişki', 'İnce Motor Planlama'],
        } as unknown as AbcConnectData;

        activities.push(activity);
    }

    return activities;
};

// Aliases for compatibility
export const generateAbcConnectActivity = (difficulty: string, count: number) =>
    generateOfflineAbcConnect({ difficulty, worksheetCount: count } as GeneratorOptions);
