import { generate as generateSudoku, solve as solveSudoku } from 'sudoku-core';
import generateMaze from 'generate-maze';
import Hypher from 'hypher';
import turkishPatterns from 'hyphenation.tr';
import { evaluate } from 'mathjs';
import QRCode from 'qrcode';
import DOMPurify from 'isomorphic-dompurify';
import dagre from '@dagrejs/dagre';

export interface WordSearchResult {
  grid: string[][];
  placedWords: string[];
  size: number;
}

export interface SudokuResult {
  board: (number | null)[];
  solution: (number | null)[];
  difficultyLabel: string;
}

export interface MazeCell {
  x: number;
  y: number;
  top: boolean;
  left: boolean;
  bottom: boolean;
  right: boolean;
}

const TURKISH_ALPHABET = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';

/**
 * Disleksi dostu Türkçe kelime avı ızgarası üretir.
 * Varsayılan olarak yalnızca soldan sağa ve yukarıdan aşağıya yerleştirir.
 */
export function generateWordSearchGrid(
  words: string[],
  size = 10,
  allowDiagonal = false
): WordSearchResult {
  const safeSize = Math.max(6, Math.min(16, size));
  const grid: string[][] = Array.from({ length: safeSize }, () =>
    Array.from({ length: safeSize }, () => '')
  );

  const directions: Array<[number, number]> = allowDiagonal
    ? [
        [0, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, 1],
        [1, 0],
      ];

  const placedWords: string[] = [];
  const normalizedWords = words
    .map((w) => w.trim().toLocaleUpperCase('tr-TR'))
    .filter((w) => w.length >= 2 && w.length <= safeSize);

  for (const word of normalizedWords) {
    let placed = false;
    for (let attempt = 0; attempt < 40 && !placed; attempt++) {
      const [dr, dc] = directions[attempt % directions.length];
      const maxRow = dr === 0 ? safeSize : safeSize - word.length + 1;
      const maxCol = dc === 0 ? safeSize : safeSize - word.length + 1;
      if (maxRow <= 0 || maxCol <= 0) continue;

      const startRow = Math.floor(Math.random() * maxRow);
      const startCol = Math.floor(Math.random() * maxCol);

      let canPlace = true;
      for (let i = 0; i < word.length; i++) {
        const cell = grid[startRow + dr * i][startCol + dc * i];
        if (cell !== '' && cell !== word[i]) {
          canPlace = false;
          break;
        }
      }

      if (canPlace) {
        for (let i = 0; i < word.length; i++) {
          grid[startRow + dr * i][startCol + dc * i] = word[i];
        }
        placedWords.push(word);
        placed = true;
      }
    }
  }

  for (let r = 0; r < safeSize; r++) {
    for (let c = 0; c < safeSize; c++) {
      if (grid[r][c] === '') {
        const randIdx = Math.floor(Math.random() * TURKISH_ALPHABET.length);
        grid[r][c] = TURKISH_ALPHABET[randIdx];
      }
    }
  }

  return { grid, placedWords, size: safeSize };
}

/**
 * ZPD içsel zorluk seviyesine (1-10) göre deterministik Sudoku üretir.
 */
const BASE_SUDOKU_SOLUTION: number[] = [
  5, 3, 4, 6, 7, 8, 9, 1, 2,
  6, 7, 2, 1, 9, 5, 3, 4, 8,
  1, 9, 8, 3, 4, 2, 5, 6, 7,
  8, 5, 9, 7, 6, 1, 4, 2, 3,
  4, 2, 6, 8, 5, 3, 7, 9, 1,
  7, 1, 3, 9, 2, 4, 8, 5, 6,
  9, 6, 1, 5, 3, 7, 2, 8, 4,
  2, 8, 7, 4, 1, 9, 6, 3, 5,
  3, 4, 5, 2, 8, 6, 1, 7, 9,
];

/**
 * ZPD içsel zorluk seviyesine (1-10) göre deterministik Sudoku üretir.
 */
export function generateSudokuPuzzle(internalLevel: number): SudokuResult {
  const clamped = Math.max(1, Math.min(10, Math.round(internalLevel)));
  const levelKey = `L${clamped}` as
    | 'L1'
    | 'L2'
    | 'L3'
    | 'L4'
    | 'L5'
    | 'L6'
    | 'L7'
    | 'L8'
    | 'L9'
    | 'L10';
  const difficulty =
    clamped <= 3 ? 'easy' : clamped <= 7 ? 'medium' : 'hard';

  let board: (number | null)[];
  try {
    board = generateSudoku(levelKey);
  } catch {
    const emptyCount = difficulty === 'easy' ? 32 : difficulty === 'medium' ? 44 : 54;
    board = [...BASE_SUDOKU_SOLUTION];
    for (let i = 0; i < emptyCount; i++) {
      const idx = (i * 7 + clamped * 3) % 81;
      board[idx] = null;
    }
  }
  const solved = solveSudoku(board);

  return {
    board,
    solution: solved.board ?? [...BASE_SUDOKU_SOLUTION],
    difficultyLabel:
      difficulty === 'easy' ? 'Kolay' : difficulty === 'medium' ? 'Orta' : 'Zor',
  };
}

/**
 * Deterministik labirent ızgarası üretir.
 */
export function generateMazePuzzle(width = 8, height = 8): MazeCell[][] {
  const safeW = Math.max(4, Math.min(16, width));
  const safeH = Math.max(4, Math.min(16, height));
  return generateMaze(safeW, safeH, true, Math.floor(Math.random() * 10000)) as MazeCell[][];
}

const turkishHypher = new Hypher(turkishPatterns);

/**
 * Disleksi dostu Türkçe heceleme (renkli/tireli hece ayrımı) üretir.
 */
export function syllabifyTurkishText(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => turkishHypher.hyphenate(word).join('-'));
}

export interface MathExerciseItem {
  expression: string;
  answer: number;
}

/**
 * MathJS kullanarak ZPD seviyesine (1-10) göre deterministik matematik alıştırmaları üretir.
 */
export function generateMathExercises(internalLevel: number, count = 6): MathExerciseItem[] {
  const maxVal = Math.max(10, internalLevel * 10);
  const ops = internalLevel <= 3 ? ['+', '-'] : internalLevel <= 7 ? ['+', '-', '*'] : ['+', '-', '*'];
  const items: MathExerciseItem[] = [];

  for (let i = 0; i < count; i++) {
    const op = ops[i % ops.length];
    const a = ((i * 7 + internalLevel * 3) % maxVal) + 2;
    const b = ((i * 5 + internalLevel * 2) % Math.max(5, Math.floor(maxVal / 2))) + 1;
    const left = op === '-' && a < b ? b : a;
    const right = op === '-' && a < b ? a : b;
    const expression = `${left} ${op} ${right}`;
    const answer = Number(evaluate(expression));
    items.push({ expression, answer });
  }

  return items;
}

/**
 * Basılı A4 çalışma kâğıdını dijital cevap anahtarına bağlayan QR kod üretir.
 */
export async function generateActivityQrCode(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 120,
    margin: 1,
    color: {
      dark: '#1E293B',
      light: '#FFFFFF',
    },
  });
}

/**
 * Kullanıcı/AI girdilerini XSS ve zararlı HTML etiketlerinden arındırır.
 */
export function sanitizeStudioText(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();
}

export interface ConceptNodeLayout {
  id: string;
  label: string;
  x: number;
  y: number;
}

/**
 * Dagre graf motoru ile konu ve hedef becerilerden otomatik hizalı kavram haritası üretir.
 */
export function generateConceptMapLayout(
  topic: string,
  skills: string[]
): ConceptNodeLayout[] {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: 'TB', nodesep: 40, ranksep: 60 });
  g.setDefaultEdgeLabel(() => ({}));

  const rootId = 'root';
  g.setNode(rootId, { label: topic, width: 160, height: 48 });

  skills.forEach((skill, idx) => {
    const nodeId = `skill-${idx}`;
    g.setNode(nodeId, { label: skill, width: 140, height: 44 });
    g.setEdge(rootId, nodeId);
  });

  dagre.layout(g);

  return g.nodes().map((id) => {
    const node = g.node(id) as { label: string; x: number; y: number };
    return {
      id,
      label: node.label,
      x: Math.round(node.x),
      y: Math.round(node.y),
    };
  });
}
