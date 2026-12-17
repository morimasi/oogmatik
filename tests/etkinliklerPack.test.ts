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
} from '../src/services/offlineGenerators/etkinliklerPack';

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
});
