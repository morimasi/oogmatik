import { AbcConnectData, GeneratorOptions } from '../../../types';

/**
 * ABC Bağlama Ultra-Profesyonel Yerel Üretici
 * Çoklu modlar (Romen, Harf, Nokta, İşlem) ve akıllı yerleşim içerir.
 */
export const generateOfflineAbcConnect = async (options: GeneratorOptions): Promise<AbcConnectData[]> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.abcConnect || customParams.abcConnect || optsCustomSettings.abcConnect || {}) as Record<string, unknown>;
    const settings = { ...nested, ...customParams, ...optsCustomSettings };

    const _difficulty = String(options.difficulty ?? customParams.difficulty ?? 'Orta');
    const worksheetCount = Number(options.worksheetCount ?? settings.worksheetCount ?? 1);
    const gridSize = Number(options.gridSize ?? settings.gridSize ?? 5);
    const variant = String(options.variant ?? settings.variant ?? 'roman') as 'roman' | 'case' | 'dots' | 'math';
    const density = String(options.density ?? settings.density ?? 'medium');

    const romanMap: Record<number, string> = {
        1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII', 8: 'VIII', 9: 'IX', 10: 'X',
        11: 'XI', 12: 'XII', 13: 'XIII', 14: 'XIV', 15: 'XV', 16: 'XVI'
    };

    const activities: AbcConnectData[] = [];

    for (let c = 0; c < worksheetCount; c++) {
        const dim = gridSize;
        const pairCount = Math.floor(dim * (density === 'high' ? 2 : (density === 'low' ? 1.2 : 1.5)));
        const paths: AbcConnectData['paths'] = [];
        const usedCells = new Set<string>();

        const getRandomEmptyCell = () => {
            let x, y, key;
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

        activities.push({
            title: `ABC Bağlama (${dim}x${dim})`,
            instruction: 'Sayıları karşılık gelen değerleriyle, çizgiler birbirini kesmeden birleştir.',
            gridDim: dim,
            variant,
            paths
        });
    }

    // pedagogical note
    for (const a of activities) (a as unknown as Record<string, unknown>).pedagogicalNote = 'ABC bağlama; eşleştirme ve görsel-mantıksal ilişki becerisini güçlendirir.';
    return activities;
};

// Aliases for compatibility
export const generateAbcConnectActivity = (difficulty: string, count: number) =>
    generateOfflineAbcConnect({ difficulty, worksheetCount: count } as GeneratorOptions);
