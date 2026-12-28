import { describe, it, expect } from 'vitest';
import {
  generateOfflineNumberLineJumper,
  generateOfflineBudgetPlannerLab,
  generateOfflineVisualEquationScale,
  generateOfflineLogicalDeductionMatrix,
  generateOfflineInfographicMathStep,
  generateOfflineInfographicNumberLine,
  generateOfflineInfographicMultiplicationMap,
  generateOfflineKavramHaritasi,
  generateOfflineLetterMazeTest,
  generateOfflineSariKitapStudio,
  generateOfflineGizemliSayilar,
} from '../src/services/offlineGenerators/index';
import { getDefaultOptionsForActivity } from '../src/registry';
import { ActivityType } from '../src/types/activity';

type AnyRecord = Record<string, unknown>;
const pageOf = async (
  fn: (opts: AnyRecord) => Promise<unknown[]>,
  opts: AnyRecord
): Promise<AnyRecord> => {
  const pages = await fn(opts);
  expect(pages).toHaveLength(1);
  return pages[0] as AnyRecord;
};

describe('7 activities A4 pack — generator payloads', () => {
  it('NUMBER_LINE_JUMPER produces consistent payload and math answers', async () => {
    const page = await pageOf(
      generateOfflineNumberLineJumper as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      { difficulty: 'Kolay', itemCount: 3, customParams: { range: '0-20', showAnswerKey: true } }
    );
    const data = page.numberLineJumperData as {
      range: string;
      min: number;
      max: number;
      showAnswerKey: boolean;
      items: Array<{ start: number; jumps: number[]; end: number }>;
    };
    expect(data.range).toBe('0-20');
    expect(data.max).toBe(20);
    expect(data.showAnswerKey).toBe(true);
    expect(data.items).toHaveLength(3);
    for (const item of data.items) {
      const sum = item.jumps.reduce((acc, j) => acc + j, 0);
      expect(item.start + sum).toBe(item.end);
      expect(item.end).toBeGreaterThanOrEqual(data.min);
      expect(item.end).toBeLessThanOrEqual(data.max);
    }
  });

  it('BUDGET_PLANNER_LAB applies theme, discount and computes totals', async () => {
    const page = await pageOf(
      generateOfflineBudgetPlannerLab as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      {
        difficulty: 'Orta',
        customParams: { budgetLimit: 200, discountRate: 25, theme: 'bookfair', itemCount: 4 },
      }
    );
    const data = page.budgetPlannerData as {
      theme: string;
      budgetLimit: number;
      discountRate: number;
      items: Array<{ name: string; price: number }>;
      allTotal: number;
      allAfterDiscount: number;
      allRemaining: number;
    };
    expect(data.theme).toBe('bookfair');
    expect(data.budgetLimit).toBe(200);
    expect(data.discountRate).toBe(25);
    expect(data.items).toHaveLength(4);
    expect(data.items.some((i) => i.name === 'Hikaye Kitabı')).toBe(true);
    expect(data.allAfterDiscount).toBe(Math.round(data.allTotal * 0.75));
    expect(data.allRemaining).toBe(data.budgetLimit - data.allAfterDiscount);
  });

  it('VISUAL_EQUATION_SCALE keeps answers consistent and supports inequality', async () => {
    const page = await pageOf(
      generateOfflineVisualEquationScale as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      { difficulty: 'Zor', itemCount: 4, customParams: { maxWeight: 50, includeInequality: true } }
    );
    const data = page.visualEquationScaleData as {
      includeInequality: boolean;
      items: Array<{ symbols: string[]; knownValues: Record<string, number>; total: number; unknownShape: string; answer: number; isInequality: boolean; inequalityText?: string }>;
    };
    expect(data.includeInequality).toBe(true);
    expect(data.items).toHaveLength(4);
    const inequalityItems = data.items.filter((item) => item.isInequality);
    expect(inequalityItems).toHaveLength(1);
    expect(inequalityItems[0].inequalityText).toContain('>');
    const knownForIneq = 2 * 3;
    expect(inequalityItems[0].answer! + knownForIneq).toBeGreaterThan(inequalityItems[0].total);
    expect(inequalityItems[0].answer! - 1 + knownForIneq).toBe(inequalityItems[0].total);
    for (const item of data.items.filter((entry) => !entry.isInequality)) {
      const knownSum = item.symbols.reduce((acc, s) => acc + (item.knownValues[s] ?? 0), 0);
      const unknownCount = item.symbols.filter((s) => s === item.unknownShape).length;
      expect(knownSum + unknownCount * item.answer).toBe(item.total);
    }
  });

  it('LOGICAL_DEDUCTION_MATRIX supports 3x3 and 4x4 sizes', async () => {
    const page3 = await pageOf(
      generateOfflineLogicalDeductionMatrix as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      { difficulty: 'Orta', customParams: { matrixSize: '3x3' } }
    );
    const data3 = page3.logicalDeductionData as { matrixSize: string; solution: unknown[] };
    expect(data3.matrixSize).toBe('3x3');
    expect(data3.solution).toHaveLength(3);

    const page4 = await pageOf(
      generateOfflineLogicalDeductionMatrix as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      { difficulty: 'Zor', customParams: { matrixSize: '4x4' } }
    );
    const data4 = page4.logicalDeductionData as { matrixSize: string; solution: unknown[] };
    expect(data4.matrixSize).toBe('4x4');
    expect(data4.solution).toHaveLength(4);
  });

  it('INFOGRAPHIC_MATH_STEPS produces 4-step solutions and item count', async () => {
    const page = await pageOf(
      generateOfflineInfographicMathStep as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      { difficulty: 'Orta', itemCount: 4, customParams: { problemType: 'toplama-cikarma', layoutStyle: 'modern' } }
    );
    const data = page.infographicMathStepData as {
      problemType: string;
      layoutStyle: string;
      items: Array<{ problem: string; answer: string; prompts: Record<string, string>; solution: Record<string, string> }>;
    };
    expect(data.problemType).toBe('toplama-cikarma');
    expect(data.layoutStyle).toBe('modern');
    expect(data.items).toHaveLength(4);
    for (const item of data.items) {
      expect(item.problem.length).toBeGreaterThan(10);
      expect(item.answer.length).toBeGreaterThan(0);
      expect(Object.keys(item.prompts)).toEqual(['understand', 'plan', 'solve', 'check']);
      expect(Object.keys(item.solution)).toEqual(['understand', 'plan', 'solve', 'check']);
    }
  });

  it('INFOGRAPHIC_NUMBER_LINE produces valid tick labels and answer in range', async () => {
    const page = await pageOf(
      generateOfflineInfographicNumberLine as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      { difficulty: 'Orta', itemCount: 4, customParams: { numberType: 'integer', range: '0-100' } }
    );
    const data = page.infographicNumberLineData as {
      numberType: string;
      range: string;
      items: Array<{ min: number; max: number; tickLabels: string[]; missingIndex: number; answerLabel: string }>;
    };
    expect(data.numberType).toBe('integer');
    expect(data.range).toBe('0-100');
    expect(data.items).toHaveLength(4);
    for (const item of data.items) {
      expect(item.max).toBe(100);
      expect(item.tickLabels).toHaveLength(11);
      expect(item.missingIndex).toBeGreaterThan(0);
      expect(item.missingIndex).toBeLessThan(item.tickLabels.length - 1);
      expect(item.answerLabel).toBe(item.tickLabels[item.missingIndex]);
    }
  });

  it('INFOGRAPHIC_MULTIPLICATION_MAP respects table size and blank answer keys', async () => {
    const page = await pageOf(
      generateOfflineInfographicMultiplicationMap as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      { difficulty: 'Orta', customParams: { tableSize: '5x5', tableMode: 'practice' } }
    );
    const data = page.infographicMultiplicationMapData as {
      size: number;
      tableMode: string;
      blankCells: Array<{ r: number; c: number; answer: number }>;
    };
    expect(data.size).toBe(5);
    expect(data.tableMode).toBe('practice');
    expect(data.blankCells.length).toBeGreaterThan(0);
    for (const cell of data.blankCells) {
      expect(cell.answer).toBe(cell.r * cell.c);
    }
  });
});

describe('Rewritten configs — kavram haritası, harf labirenti, sarı kitap, gizemli sayılar', () => {
  it('KAVRAM_HARITASI produces structured concept map with missing nodes and answer key', async () => {
    const page = await pageOf(
      generateOfflineKavramHaritasi as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      {
        difficulty: 'Orta',
        activityType: ActivityType.INFOGRAPHIC_CONCEPT_MAP,
        customParams: { topic: 'Su Döngüsü', workMode: 'guided', includeWordBank: true },
      }
    );
    const data = page.conceptMapData as {
      topic: string;
      nodes: Array<{ level: number; isEmpty: boolean; label: string }>;
      edges: Array<{ from: string; to: string }>;
      wordBank: string[];
      answerKey: Array<{ label: string; missing: boolean }>;
    };
    expect(data.topic).toBe('Su Döngüsü');
    expect(data.nodes.length).toBeGreaterThanOrEqual(6);
    expect(data.nodes.filter((n) => n.level === 0)).toHaveLength(1);
    expect(data.nodes.some((n) => n.isEmpty)).toBe(true);
    expect(data.edges.length).toBeGreaterThan(0);
    expect(data.wordBank.length).toBeGreaterThan(0);
    expect(data.answerKey.some((a) => a.missing)).toBe(true);
    expect(page.activityType).toBe(ActivityType.INFOGRAPHIC_CONCEPT_MAP);
  });

  it('LETTER_MAZE_TEST generates deterministic grid with monotonic path and optional answer key', async () => {
    const opts = {
      difficulty: 'Orta',
      customParams: { gridSize: '5x5', targetLetter: 'A', showAnswerKey: false },
    };
    const first = await pageOf(
      generateOfflineLetterMazeTest as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      opts
    );
    const second = await pageOf(
      generateOfflineLetterMazeTest as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      opts
    );
    const data = first as unknown as {
      grid: string[][];
      targetLetter: string;
      path: Array<{ r: number; c: number }>;
      start: { r: number; c: number };
      end: { r: number; c: number };
      showAnswerKey: boolean;
    };
    expect(data.targetLetter).toBe('A');
    expect(data.grid).toHaveLength(5);
    expect(data.grid[0]).toHaveLength(5);
    expect(data.path[0]).toEqual(data.start);
    expect(data.path[data.path.length - 1]).toEqual(data.end);
    for (let i = 1; i < data.path.length; i++) {
      const prev = data.path[i - 1];
      const cur = data.path[i];
      expect(cur.r - prev.r + (cur.c - prev.c)).toBe(1);
      expect(cur.r).toBeGreaterThanOrEqual(prev.r);
      expect(cur.c).toBeGreaterThanOrEqual(prev.c);
    }
    for (const step of data.path) {
      expect(data.grid[step.r][step.c]).toBe('A');
    }
    expect(data.showAnswerKey).toBe(false);
    expect(second.grid).toEqual(data.grid);
  });

  it('SARI_KITAP_STUDIO produces renderer-compatible payload for cift_metin (legacy ciftmetin alias)', async () => {
    const page = await pageOf(
      generateOfflineSariKitapStudio as unknown as (opts: AnyRecord) => Promise<unknown[]>,
      { difficulty: 'Orta', customParams: { moduleType: 'ciftmetin', textTheme: 'uzay', wordCount: 12 } }
    );
    const data = page as {
      type: string;
      config: { type: string };
      content: { sourceTexts?: { a?: { text?: string }; b?: { text?: string } }; targetSkills?: string[] };
      pedagogicalNote: string;
    };
    expect(data.type).toBe('cift_metin');
    expect(data.config.type).toBe('cift_metin');
    expect(typeof data.content.sourceTexts?.a?.text).toBe('string');
    expect((data.content.sourceTexts?.a?.text || '').length).toBeGreaterThan(20);
    expect((data.content.sourceTexts?.b?.text || '').length).toBeGreaterThan(20);
    expect(data.pedagogicalNote.length).toBeGreaterThan(20);
  });

  it('NUMBER_LOGIC_RIDDLES reads customParams with legacy fallback', async () => {
    const worksheets = await generateOfflineGizemliSayilar({
      difficulty: 'Zor',
      itemCount: 4,
      customParams: { clueCount: 4, showIcons: false, numberRangeMode: 'prime' },
      customSettings: { clueCount: 2 },
    });
    const ws = worksheets[0];
    expect(ws.puzzles).toHaveLength(4);
    expect(ws.showIcons).toBe(false);
    expect(ws.puzzles.every((p) => p.clues.length === 4)).toBe(true);
    expect(typeof ws.pedagogicalNote).toBe('string');
  });
});

describe('getDefaultOptionsForActivity merges registry defaultOptions', () => {
  it('merges customParams defaults for new and rewritten activities', () => {
    const matrix = getDefaultOptionsForActivity(ActivityType.LOGICAL_DEDUCTION_MATRIX);
    expect(matrix.customParams?.matrixSize).toBe('3x3');

    const hints = getDefaultOptionsForActivity(ActivityType.INFOGRAPHIC_MATH_STEPS);
    expect(hints.customParams?.problemType).toBe('problem');
    expect(hints.customParams?.layoutStyle).toBe('dyslexic-high-contrast');

    const sari = getDefaultOptionsForActivity(ActivityType.SARI_KITAP_STUDIO);
    expect(sari.customParams?.moduleType).toBe('pencere');

    const maze = getDefaultOptionsForActivity(ActivityType.LETTER_MAZE_TEST);
    expect(maze.customParams?.gridSize).toBe('5x5');
  });
});
