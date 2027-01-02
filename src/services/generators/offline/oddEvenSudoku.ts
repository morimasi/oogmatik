import { OddEvenSudokuData, GeneratorOptions } from '../../../types';

const boxLayoutFor = (size: number): { boxRows: number; boxCols: number } => {
    if (size === 6) return { boxRows: 2, boxCols: 3 };
    if (size === 9) return { boxRows: 3, boxCols: 3 };
    return { boxRows: 2, boxCols: 2 };
};

export const generateOfflineOddEvenSudoku = async (options: GeneratorOptions): Promise<OddEvenSudokuData[]> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.oddEvenSudoku || customParams.oddEvenSudoku || optsCustomSettings.oddEvenSudoku || {}) as Record<string, unknown>;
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
    const rawSize = Number(pick('gridSize', 0));
    let size = [4, 6, 9].includes(rawSize) ? rawSize : 0;
    if (!size) {
        if (difficulty === 'Zor' || difficulty === 'Uzman') size = 6;
        else size = 4;
    }
    const density = String(pick('density', 'medium'));
    const puzzleCount = Math.max(
        1,
        Number(pick('puzzleCount', size === 9 ? 1 : size === 6 ? 4 : 6)) || (size === 9 ? 1 : 4)
    );
    const aestheticMode = String(pick('aestheticMode', 'premium'));
    const showPositionNumbers = pick<boolean>('showPositionNumbers', true) !== false;

    const { boxRows, boxCols } = boxLayoutFor(size);

    const isSafe = (board: (number | null)[][], row: number, col: number, num: number, s: number): boolean => {
        for (let x = 0; x < s; x++) {
            if (board[row][x] === num || board[x][col] === num) return false;
        }
        const startRow = row - (row % boxRows);
        const startCol = col - (col % boxCols);
        for (let i = 0; i < boxRows; i++) {
            for (let j = 0; j < boxCols; j++) {
                if (board[i + startRow][j + startCol] === num) return false;
            }
        }
        return true;
    };

    const solve = (board: (number | null)[][], s: number): boolean => {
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

        for (let num = 1; num <= s; num++) {
            if (isSafe(board, row, col, num, s)) {
                board[row][col] = num;
                if (solve(board, s)) return true;
                board[row][col] = null;
            }
        }
        return false;
    };

    const activities: OddEvenSudokuData[] = [];

    for (let c = 0; c < worksheetCount; c++) {
        const pagePuzzles: OddEvenSudokuData['puzzles'] = [];

        for (let p = 0; p < puzzleCount; p++) {
            const board: (number | null)[][] = Array.from({ length: size }, () => Array<number | null>(size).fill(null));
            const firstRow = Array.from({ length: size }, (_, i) => i + 1);
            for (let i = firstRow.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [firstRow[i], firstRow[j]] = [firstRow[j], firstRow[i]];
            }
            board[0] = firstRow;
            solve(board, size);

            const mask: ('odd' | 'even' | null)[][] = Array.from({ length: size }, () => Array<'odd' | 'even' | null>(size).fill(null));
            const puzzleGrid: (number | null)[][] = Array.from({ length: size }, () => Array<number | null>(size).fill(null));

            const densityBias = density === 'high' ? 0.1 : density === 'low' ? -0.1 : 0;
            const emptyRatio =
                difficulty === 'Başlangıç' || difficulty === 'Kolay'
                    ? Math.max(0.25, 0.4 - densityBias)
                    : difficulty === 'Orta'
                        ? Math.max(0.3, 0.5 - densityBias)
                        : Math.max(0.4, 0.65 - densityBias);
            const maskRatio = density === 'high' ? 0.6 : density === 'low' ? 0.3 : 0.45;

            for (let i = 0; i < size; i++) {
                for (let j = 0; j < size; j++) {
                    const val = board[i][j];
                    if (val === null) continue;
                    if (Math.random() < maskRatio) mask[i][j] = val % 2 === 0 ? 'even' : 'odd';
                    if (Math.random() > emptyRatio) puzzleGrid[i][j] = val;
                }
            }
            pagePuzzles.push({
                size,
                grid: puzzleGrid,
                oddEvenMask: mask,
            });
        }

        const activity = {
            title: `Tek / Çift Sudoku (${size}x${size})`,
            instruction: `Sudoku kurallarına ek olarak; yeşil renkli kutulara sadece TEK, mavi renkli kutulara sadece ÇİFT sayılar gelmelidir.`,
            activityType: 'ODD_EVEN_SUDOKU',
            puzzles: pagePuzzles,
            settings: {
                difficulty,
                gridSize: size,
                density,
                puzzleCount: pagePuzzles.length,
                aestheticMode,
                showPositionNumbers,
            },
            pedagogicalNote: 'Tek/çift sudoku; parite ve mantıksal kısıt becerisini güçlendirir.',
            targetSkills: ['Mantıksal Çıkarım', 'Parite Farkındalığı', 'Görsel Dikkat'],
        } as unknown as OddEvenSudokuData;
        activities.push(activity);
    }

    return activities;
};
