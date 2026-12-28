import { describe, it, expect } from 'vitest';
import {
  generateOfflineProsodyRhythmLab,
  generateOfflinePhonemeContrastStudio,
  generateOfflineInferenceDetective,
  generateOfflinePerspectiveSwitcher,
  generateOfflineNumberLineJumper,
  generateOfflineBudgetPlannerLab,
  generateOfflineDualTaskMemory,
  generateOfflineExecutivePlannerLab,
  generateOfflineMentalRotationBlocks,
  generateOfflineCoordinatePathfinder,
  generateOfflineVisualEquationScale,
  generateOfflineLogicalDeductionMatrix,
} from '../src/services/offlineGenerators/index';

const generators = [
  { name: 'PROSODY_RHYTHM_LAB', fn: generateOfflineProsodyRhythmLab },
  { name: 'PHONEME_CONTRAST_STUDIO', fn: generateOfflinePhonemeContrastStudio },
  { name: 'INFERENCE_DETECTIVE', fn: generateOfflineInferenceDetective },
  { name: 'PERSPECTIVE_SWITCHER', fn: generateOfflinePerspectiveSwitcher },
  { name: 'NUMBER_LINE_JUMPER', fn: generateOfflineNumberLineJumper },
  { name: 'BUDGET_PLANNER_LAB', fn: generateOfflineBudgetPlannerLab },
  { name: 'DUAL_TASK_MEMORY', fn: generateOfflineDualTaskMemory },
  { name: 'EXECUTIVE_PLANNER_LAB', fn: generateOfflineExecutivePlannerLab },
  { name: 'MENTAL_ROTATION_BLOCKS', fn: generateOfflineMentalRotationBlocks },
  { name: 'COORDINATE_PATHFINDER', fn: generateOfflineCoordinatePathfinder },
  { name: 'VISUAL_EQUATION_SCALE', fn: generateOfflineVisualEquationScale },
  { name: 'LOGICAL_DEDUCTION_MATRIX', fn: generateOfflineLogicalDeductionMatrix },
];

describe('etkinliklerPack — 12 new activities suite', () => {
  it.each(generators)('$name produces valid single-A4 compact worksheet with pedagogicalNote', async ({ fn }) => {
    const pages = await fn({ difficulty: 'Orta' });
    expect(pages).toHaveLength(1);
    const page = pages[0] as unknown as Record<string, unknown>;
    expect(typeof page.title).toBe('string');
    expect(typeof page.pedagogicalNote).toBe('string');
    expect((page.pedagogicalNote as string).length).toBeGreaterThan(20);
    expect(page.printProfile).toBe('worksheet');
    expect(page.singlePageFit).toBe(true);
    const layout = page.layoutArchitecture as { compact?: boolean; blocks: unknown[] };
    expect(layout.compact).toBe(true);
    expect(layout.blocks.length).toBeGreaterThanOrEqual(2);
  });

  it('respects customParams and difficulty across configurable activities', async () => {
    const prosodyHigh = await generateOfflineProsodyRhythmLab({
      difficulty: 'Zor',
      customParams: { pauseDensity: 'high', stressMode: 'word' },
    });
    const prosodyBlocks = (prosodyHigh[0] as unknown as { layoutArchitecture: { blocks: Array<{ content: { rows?: unknown[]; text?: string } }> } }).layoutArchitecture.blocks;
    expect(prosodyBlocks[1].content.text).toContain('Sa-bah');
    expect(prosodyBlocks[2].content.rows).toHaveLength(4);

    const matrix4x4 = await generateOfflineLogicalDeductionMatrix({
      difficulty: 'Zor',
      customParams: { matrixSize: '4x4' },
    });
    const matrixBlocks = (matrix4x4[0] as unknown as { layoutArchitecture: { blocks: Array<{ content: { rows?: unknown[] } }> } }).layoutArchitecture.blocks;
    expect(matrixBlocks[2].content.rows).toHaveLength(4);

    const perspective2 = await generateOfflinePerspectiveSwitcher({
      difficulty: 'Kolay',
      customParams: { characterCount: 2 },
    });
    const perspBlocks = (perspective2[0] as unknown as { layoutArchitecture: { blocks: Array<{ content: { rows?: unknown[] } }> } }).layoutArchitecture.blocks;
    expect(perspBlocks[2].content.rows).toHaveLength(2);

    const phonemeMn = await generateOfflinePhonemeContrastStudio({
      difficulty: 'Orta',
      itemCount: 4,
      customParams: { targetPair: 'm-n' },
    });
    const phonemeRows = (phonemeMn[0] as unknown as { layoutArchitecture: { blocks: Array<{ content: { rows?: string[][] } }> } }).layoutArchitecture.blocks[1].content.rows!;
    expect(phonemeRows).toHaveLength(4);
    expect(phonemeRows[0][1]).toContain('börek / nörek');

    const numLine20 = await generateOfflineNumberLineJumper({
      difficulty: 'Kolay',
      itemCount: 3,
      customParams: { range: '0-20' },
    });
    const numRows = (numLine20[0] as unknown as { layoutArchitecture: { blocks: Array<{ content: { rows?: string[][] } }> } }).layoutArchitecture.blocks[1].content.rows!;
    expect(numRows).toHaveLength(3);
    expect(Number(numRows[0][0])).toBeLessThanOrEqual(20);

    const dualTask5 = await generateOfflineDualTaskMemory({ difficulty: 'Orta', itemCount: 5 });
    const dualText = (dualTask5[0] as unknown as { layoutArchitecture: { blocks: Array<{ content: { text?: string } }> } }).layoutArchitecture.blocks[2].content.text!;
    expect(dualText.match(/\[\s+\]/g)).toHaveLength(5);

    const dualWordColor = await generateOfflineDualTaskMemory({
      difficulty: 'Orta',
      itemCount: 3,
      customParams: { taskType: 'word-color' },
    });
    const dualHeaders = (dualWordColor[0] as unknown as { layoutArchitecture: { blocks: Array<{ content: { headers?: string[] } }> } }).layoutArchitecture.blocks[1].content.headers!;
    expect(dualHeaders[1]).toContain('Rengi');

    const budgetDiscount = await generateOfflineBudgetPlannerLab({
      difficulty: 'Orta',
      customParams: { budgetLimit: 200, discountRate: 25, theme: 'bookfair' },
    });
    const budgetText = JSON.stringify(budgetDiscount[0]);
    expect(budgetText).toContain('%25');
    expect(budgetText).toContain('Hikaye Kitabı');

    const coordWrite = await generateOfflineCoordinatePathfinder({
      difficulty: 'Orta',
      customParams: { gridSize: 8, mode: 'write-code' },
    });
    expect(JSON.stringify(coordWrite[0])).toContain('Senin Rota Kodun');

    const scaleIneq = await generateOfflineVisualEquationScale({
      difficulty: 'Zor',
      itemCount: 4,
      customParams: { maxWeight: 50, includeInequality: true },
    });
    expect(JSON.stringify(scaleIneq[0])).toContain('>');
  });
});
