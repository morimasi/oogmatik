import { NumberCapsuleData, GeneratorOptions } from '../../../types';

export const generateOfflineCapsuleGame = async (options: GeneratorOptions): Promise<NumberCapsuleData[]> => {
  const customParams = (options.customParams || {}) as Record<string, unknown>;
  const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
  const nested = (options.capsuleGame || customParams.capsuleGame || optsCustomSettings.capsuleGame || {}) as Record<string, unknown>;
  const difficulty = String(customParams.difficulty ?? options.difficulty ?? optsCustomSettings.difficulty ?? 'Orta');
  const pick = <T,>(key: string, fallback: T): T => {
    const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
    for (const src of sources) {
      const val = src[key];
      if (val !== undefined && val !== null && val !== '') return val as T;
    }
    return fallback;
  };
  const worksheetCount = Math.max(1, Number(pick('worksheetCount', 1)) || 1);

  let size = Number(pick('gridSize', 0));
  if (![3, 4, 5].includes(size)) {
    size = difficulty === 'Kolay' || difficulty === 'Başlangıç' ? 3 : (difficulty === 'Zor' || difficulty === 'Uzman') ? 5 : 4;
  }

  const defaultPuzzleCount = size <= 4 ? 4 : 2;
  const puzzleCount = Math.max(1, Math.min(6, Number(pick('puzzleCount', defaultPuzzleCount)) || defaultPuzzleCount));
  const operation = String(pick('operation', 'addition'));
  const aestheticMode = String(pick('aestheticMode', 'crystal'));
  const numberSet = String(pick('numberSet', 'mixed'));

  const activities: NumberCapsuleData[] = [];

  const opSymbols: Record<string, string> = {
    addition: '+',
    subtraction: '-',
    multiplication: '×',
    division: '÷'
  };

  const opInstruction: Record<string, string> = {
    addition: 'TOPLAYARAK',
    subtraction: 'ÇIKARARAK',
    multiplication: 'ÇARPARAK',
    division: 'BÖLEREK'
  };

  const buildBaseNumbers = (): number[] => {
    if (numberSet === 'odd') return [1, 3, 5, 7, 9, 11, 13];
    if (numberSet === 'even') return [2, 4, 6, 8, 10, 12, 14];
    if (numberSet === 'prime') return [2, 3, 5, 7, 11, 13, 17, 19];
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  };

  for (let c = 0; c < worksheetCount; c++) {
    const pagePuzzles: NonNullable<NumberCapsuleData['puzzles']> = [];

    for (let p = 0; p < puzzleCount; p++) {
      const baseNumbers = buildBaseNumbers();
      const solutionGrid: number[][] = Array.from({ length: size }, () =>
        Array.from({ length: size }, () => baseNumbers[Math.floor(Math.random() * baseNumbers.length)])
      );

      // Kapsül bölgeleri (en fazla 3 hücre; bölmede hücre sayısı 2 ile sınırlı)
      const capsuleCells: Array<{ id: string; cells: { x: number; y: number }[] }> = [];
      const usedCells = new Set<string>();

      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          if (usedCells.has(`${i},${j}`)) continue;

          const cellsInCapsule = [{ x: j, y: i }];
          usedCells.add(`${i},${j}`);

          const goRight = Math.random() > 0.5;

          if (goRight && j + 1 < size && !usedCells.has(`${i},${j + 1}`)) {
            cellsInCapsule.push({ x: j + 1, y: i });
            usedCells.add(`${i},${j + 1}`);
            if (operation !== 'division' && Math.random() > 0.7 && j + 2 < size && !usedCells.has(`${i},${j + 2}`)) {
              cellsInCapsule.push({ x: j + 2, y: i });
              usedCells.add(`${i},${j + 2}`);
            }
          } else if (!goRight && i + 1 < size && !usedCells.has(`${i + 1},${j}`)) {
            cellsInCapsule.push({ x: j, y: i + 1 });
            usedCells.add(`${i + 1},${j}`);
            if (operation !== 'division' && Math.random() > 0.7 && i + 2 < size && !usedCells.has(`${i + 2},${j}`)) {
              cellsInCapsule.push({ x: j, y: i + 2 });
              usedCells.add(`${i + 2},${j}`);
            }
          }

          capsuleCells.push({ id: `capsule_${capsuleCells.length + 1}`, cells: cellsInCapsule });
        }
      }

      // Bölme kapsüllerinde tam bölünebilirliği garanti et (çözüm ızgarasını düzelt)
      if (operation === 'division') {
        capsuleCells.forEach(cap => {
          if (cap.cells.length !== 2) return;
          const [a, b] = cap.cells;
          const maxVal = solutionGrid[a.y][a.x];
          const minVal = solutionGrid[b.y][b.x];
          if (minVal === 0 || maxVal % minVal !== 0) {
            const divisor = Math.max(1, Math.min(9, minVal));
            solutionGrid[a.y][a.x] = divisor * (Math.ceil(maxVal / divisor));
            solutionGrid[b.y][b.x] = divisor;
          }
        });
      }

      const capsules = capsuleCells.map(cap => {
        const vals = cap.cells.map(cell => solutionGrid[cell.y][cell.x]);
        let target = 0;
        if (operation === 'multiplication') {
          target = vals.reduce((acc, v) => acc * v, 1);
        } else if (operation === 'subtraction') {
          const sorted = [...vals].sort((a, b) => b - a);
          target = sorted.reduce((acc, val, idx) => (idx === 0 ? val : acc - val), 0);
        } else if (operation === 'division') {
          const sorted = [...vals].sort((a, b) => b - a);
          target = sorted.length >= 2 ? Math.floor(sorted[0] / Math.max(1, sorted[1])) : sorted[0];
        } else {
          target = vals.reduce((acc, v) => acc + v, 0);
        }
        return {
          id: `${target}${opSymbols[operation] || ''}`,
          target,
          cells: cap.cells,
        };
      });

      const puzzleGrid: (number | null)[][] = Array.from({ length: size }, () => Array<number | null>(size).fill(null));
      const rowTargets: number[] = [];
      const colTargets: number[] = [];

      for (let i = 0; i < size; i++) {
        let rSum = 0;
        let cSum = 0;
        for (let j = 0; j < size; j++) {
          rSum += solutionGrid[i][j];
          cSum += solutionGrid[j][i];
        }
        rowTargets.push(rSum);
        colTargets.push(cSum);
      }

      pagePuzzles.push({
        id: `capsule_puzzle_${p + 1}`,
        grid: puzzleGrid,
        capsules,
        rowTargets,
        colTargets,
      });
    }

    const activity = {
      title: `Kapsül Matris Oyunu (${size}x${size}) - ${opInstruction[operation] || 'TOPLAMA'}`,
      instruction: `Boşlukları uygun sayılarla doldurun. Kapsül içi sayılar ${opInstruction[operation] || 'TOPLANDIĞINDA'} kapsül hedef sayıya ulaşmalı. Satır ve sütun toplamları kenardaki hedeflere eşit olmalıdır.`,
      activityType: 'CAPSULE_GAME',
      puzzles: pagePuzzles,
      settings: {
        difficulty,
        gridSize: size,
        puzzleCount,
        numberSet,
        operation: operation as 'addition' | 'subtraction' | 'multiplication' | 'division',
        aestheticMode: aestheticMode as 'standard' | 'space' | 'premium' | 'hazine' | 'ultra-compact' | 'crystal' | 'galaxy' | 'antique',
      },
      pedagogicalNote: 'Kapsül matris; dört işlem, hedef sayı mantığı ve alan paylaşımı becerisini güçlendirir.',
      targetSkills: ['Dört İşlem', 'Mantıksal Çıkarım', 'Sayı Yerleştirme'],
    } as unknown as NumberCapsuleData;
    activities.push(activity);
  }

  return activities;
};

// Aliases for compatibility
export const generateCapsuleGameActivity = (difficulty: string, count: number) =>
    generateOfflineCapsuleGame({ difficulty, worksheetCount: count } as Record<string, unknown>);
