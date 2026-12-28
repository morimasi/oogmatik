import { GeneratorOptions } from '../../types';
import { ActivityType } from '../../types/activity';

export interface LetterMazeCoord {
  r: number;
  c: number;
}

export interface LetterMazeTestData {
  id: string;
  activityType: ActivityType;
  title: string;
  instruction: string;
  grid: string[][];
  rows: number;
  cols: number;
  targetLetter: string;
  start: LetterMazeCoord;
  end: LetterMazeCoord;
  path: LetterMazeCoord[];
  showAnswerKey: boolean;
  includeSelfEval: boolean;
  letterSet: 'turkish' | 'confusable';
  pedagogicalNote: string;
  targetSkills: string[];
  difficulty: string;
  printProfile: 'worksheet';
  singlePageFit: boolean;
  settings?: GeneratorOptions;
}

const TURKISH_LETTERS = ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'H', 'I', 'İ', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P', 'R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z'];
const CONFUSABLE_LETTERS = ['B', 'D', 'P', 'M', 'N', 'R', 'E', 'F', 'T', 'L', 'H', 'K'];
const TARGET_CANDIDATES = ['A', 'E', 'M', 'T', 'K', 'L', 'S', 'Y'];

const makeRng = (seed: number) => {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
};

const parseGridSize = (raw: string): number => {
  const match = /^(\d+)\s*[xX×]\s*(\d+)$/.exec(raw.trim());
  if (match) {
    const rows = Math.min(Math.max(parseInt(match[1], 10), 3), 8);
    return rows;
  }
  return 5;
};

export const generateOfflineLetterMazeTest = async (
  options: GeneratorOptions
): Promise<LetterMazeTestData[]> => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const legacy = (options.customSettings || {}) as Record<string, unknown>;
  const cfg: Record<string, unknown> = { ...legacy, ...cp };
  const difficulty = options.difficulty || 'Orta';
  const size = parseGridSize(String(cfg.gridSize || (difficulty === 'Zor' ? '7x7' : difficulty === 'Kolay' ? '4x4' : '5x5')));
  const letterSet: 'turkish' | 'confusable' = cfg.letterSet === 'confusable' ? 'confusable' : 'turkish';
  const pool = [...(letterSet === 'confusable' ? CONFUSABLE_LETTERS : TURKISH_LETTERS)];
  const requestedTarget = String(cfg.targetLetter || '').trim().toLocaleUpperCase('tr-TR').slice(0, 1);
  const seed = Number(options.seed) || 7 + size * 13;
  const rng = makeRng(seed);

  const targetLetter =
    requestedTarget && /^[A-ZÇĞİÖŞÜ]$/.test(requestedTarget)
      ? requestedTarget
      : TARGET_CANDIDATES[Math.floor(rng() * TARGET_CANDIDATES.length) % TARGET_CANDIDATES.length];
  const distractors = (pool.length > 1 ? pool : TURKISH_LETTERS).filter((l) => l !== targetLetter);

  // Monoton sağ/aşağı hareketlerle her zaman çözülebilir tek bir yol üretilir.
  const moves: Array<'R' | 'D'> = [
    ...Array.from({ length: size - 1 }, () => 'R' as const),
    ...Array.from({ length: size - 1 }, () => 'D' as const),
  ];
  for (let i = moves.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [moves[i], moves[j]] = [moves[j], moves[i]];
  }

  const path: LetterMazeCoord[] = [{ r: 0, c: 0 }];
  let r = 0;
  let c = 0;
  for (const move of moves) {
    if (move === 'R') c += 1;
    else r += 1;
    path.push({ r, c });
  }
  const pathKeys = new Set(path.map((p) => `${p.r},${p.c}`));

  const grid: string[][] = Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => {
      if (pathKeys.has(`${row},${col}`)) return targetLetter;
      return distractors[Math.floor(rng() * distractors.length) % distractors.length];
    })
  );

  const start = path[0];
  const end = path[path.length - 1];
  const showAnswerKey = Boolean(cfg.showAnswerKey);
  const includeSelfEval = cfg.includeSelfEval !== false;

  return [
    {
      id: `letter_maze_${Date.now()}`,
      activityType: ActivityType.LETTER_MAZE_TEST,
      title: 'Harf Labirenti Testi',
      instruction: `Sol üstteki başlangıçtan başlayıp sağ alttaki çıkışa ulaşmak için sadece "${targetLetter}" harflerini takip edin. Sağa ve aşağı hareket edin.`,
      grid,
      rows: size,
      cols: size,
      targetLetter,
      start,
      end,
      path,
      showAnswerKey,
      includeSelfEval,
      letterSet,
      pedagogicalNote:
        'Harf labirenti, görsel tarama, harf ayrımsama ve yön takibi becerilerini birlikte çalıştırır. Öğrenciyi parmakla takip etmeye teşvik edin.',
      targetSkills: ['Görsel Tarama', 'Harf Ayrımsama', 'Yön Takibi'],
      difficulty,
      printProfile: 'worksheet',
      singlePageFit: true,
      settings: options,
    },
  ];
};
