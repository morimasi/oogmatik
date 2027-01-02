import { FutoshikiData, GeneratorOptions } from '../../../types';

/**
 * Futoşhiki Ultra-Profesyonel Yerel Üretici
 * 4x4'ten 7x7'ye kadar dinamik boyut, yoğunluk, ipucu düzeyi ve bulmaca sayısı desteği.
 */
export const generateOfflineFutoshiki = async (options: GeneratorOptions): Promise<FutoshikiData[]> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.futoshiki || customParams.futoshiki || optsCustomSettings.futoshiki || {}) as Record<string, unknown>;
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
    const rawGrid = Number(pick('gridSize', 0));
    let size = [4, 5, 6, 7].includes(rawGrid) ? rawGrid : 0;
    if (!size) {
        if (difficulty === 'Başlangıç' || difficulty === 'Kolay') size = 4;
        else if (difficulty === 'Orta') size = 5;
        else if (difficulty === 'Zor') size = 6;
        else size = 7;
    }
    const density = String(pick('density', 'medium'));
    const hintLevel = String(pick('hintLevel', 'medium'));
    const defaultPuzzleCount = size >= 7 ? 1 : size >= 6 ? 2 : size === 5 ? 2 : 4;
    const puzzleCount = Math.max(1, Math.min(6, Number(pick('puzzleCount', defaultPuzzleCount)) || defaultPuzzleCount));

    const activities: FutoshikiData[] = [];

    const solveLatinSquare = (board: (number | null)[][], s: number): boolean => {
        let row = -1;
        let col = -1;
        let isEmpty = false;
        for (let i = 0; i < s && !isEmpty; i++) {
            for (let j = 0; j < s; j++) {
                if (board[i][j] === null) {
                    row = i;
                    col = j;
                    isEmpty = true;
                    break;
                }
            }
        }
        if (!isEmpty) return true;

        const numbers = Array.from({ length: s }, (_, i) => i + 1).sort(() => Math.random() - 0.5);

        for (const num of numbers) {
            let isSafe = true;
            for (let x = 0; x < s; x++) {
                if (board[row][x] === num || board[x][col] === num) {
                    isSafe = false;
                    break;
                }
            }
            if (isSafe) {
                board[row][col] = num;
                if (solveLatinSquare(board, s)) return true;
                board[row][col] = null;
            }
        }
        return false;
    };

    for (let c = 0; c < worksheetCount; c++) {
        const puzzles: FutoshikiData['puzzles'] = [];

        for (let pi = 0; pi < puzzleCount; pi++) {
            const board: (number | null)[][] = Array.from({ length: size }, () => Array<number | null>(size).fill(null));
            solveLatinSquare(board, size);

            const constraints: { r1: number; c1: number; r2: number; c2: number; type: 'greater' | 'less' }[] = [];
            let activityDensity = 0.5;
            if (density === 'low') activityDensity = 0.3;
            else if (density === 'high') activityDensity = 0.8;
            else {
                activityDensity = difficulty === 'Başlangıç' ? 0.35 : (difficulty === 'Orta' ? 0.5 : 0.7);
            }

            const maxConstraints = Math.floor(size * size * activityDensity);

            let attempts = 0;
            while (constraints.length < maxConstraints && attempts < 300) {
                attempts++;
                const isHorizontal = Math.random() > 0.5;
                const r = Math.floor(Math.random() * (isHorizontal ? size : size - 1));
                const col = Math.floor(Math.random() * (isHorizontal ? size - 1 : size));

                const val1 = board[r][col] as number;
                const val2 = isHorizontal ? (board[r][col + 1] as number) : (board[r + 1][col] as number);

                const exists = constraints.find(cst =>
                    (cst.r1 === r && cst.c1 === col && cst.r2 === (isHorizontal ? r : r + 1) && cst.c2 === (isHorizontal ? col + 1 : col))
                );

                if (!exists) {
                    constraints.push({
                        r1: r,
                        c1: col,
                        r2: isHorizontal ? r : r + 1,
                        c2: isHorizontal ? col + 1 : col,
                        type: val1 > val2 ? 'greater' : 'less'
                    });
                }
            }

            const puzzleGrid: (number | null)[][] = Array.from({ length: size }, () => Array<number | null>(size).fill(null));
            let emptyRatio = 0.6;
            if (hintLevel === 'low') emptyRatio = 0.85;
            else if (hintLevel === 'high') emptyRatio = 0.3;
            else {
                emptyRatio = difficulty === 'Başlangıç' ? 0.4 : (difficulty === 'Orta' ? 0.6 : (difficulty === 'Zor' ? 0.8 : 0.9));
            }

            let givenCount = 0;
            for (let i = 0; i < size; i++) {
                for (let j = 0; j < size; j++) {
                    if (Math.random() > emptyRatio) {
                        puzzleGrid[i][j] = board[i][j];
                        givenCount++;
                    }
                }
            }

            // Çözülebilirlik için en az 2 ipucu sayı garanti et
            if (givenCount < Math.min(2, size)) {
                const r1 = Math.floor(Math.random() * size);
                const c1 = Math.floor(Math.random() * size);
                puzzleGrid[r1][c1] = board[r1][c1];
                const r2 = (r1 + 1) % size;
                const c2 = (c1 + 1) % size;
                if (puzzleGrid[r2][c2] === null) puzzleGrid[r2][c2] = board[r2][c2];
            }

            puzzles.push({
                size,
                grid: puzzleGrid,
                constraints
            });
        }

        const activity = {
            title: `Ultra-Futoşhiki (${size}x${size})`,
            instruction: `Her satır ve sütunda 1'den ${size}'e kadar olan rakamlar birer kez kullanılmalıdır. Kutular arasındaki 'Büyüktür' ve 'Küçüktür' işaretlerine dikkat et!`,
            activityType: 'FUTOSHIKI',
            puzzles,
            settings: {
                difficulty,
                gridSize: size,
                density,
                hintLevel,
                puzzleCount,
            },
            pedagogicalNote: 'Futoşhiki; karşılaştırma işaretlerini kullanarak mantıksal eleme ve sayı yerleştirme becerisini güçlendirir.',
            targetSkills: ['Mantıksal Çıkarım', 'Karşılaştırma', 'Görsel Dikkat'],
        } as unknown as FutoshikiData;
        activities.push(activity);
    }

    return activities;
};
