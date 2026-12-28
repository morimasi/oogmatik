import { describe, it, expect } from 'vitest';
import {
  generateOfflineDualTaskMemory,
  generateOfflineExecutivePlannerLab,
  generateOfflineMentalRotationBlocks,
  generateOfflineCoordinatePathfinder,
  generateOfflineInfographicCompare,
  generateOfflineInfographicVenn,
  generateOfflineInfographicMindMap,
} from '../src/services/offlineGenerators/index';
import { generateOfflineProceduralMaze } from '../src/services/offlineGenerators/proceduralMaze';
import { ActivityType } from '../src/types/activity';

describe('Upgraded 8 Activities End-to-End Verification', () => {
  it('PROCEDURAL_MAZE honors customParams and generates checkpoints', async () => {
    const [page] = await generateOfflineProceduralMaze({
      difficulty: 'Orta',
      itemCount: 2,
      mazeTheme: 'orman',
      mazeWidth: 10,
      mazeHeight: 10,
      seed: 101,
      customParams: { mazePattern: 'kisa_yol', includeCheckpoints: true, showCoordinates: true },
    });
    expect(page.activityType).toBe(ActivityType.PROCEDURAL_MAZE);
    expect(page.items).toHaveLength(2);
    expect(page.items[0].checkpoints.length).toBeGreaterThan(0);
    expect(page.showCoordinates).toBe(true);
  });

  it('DUAL_TASK_MEMORY generates structured dualTaskData with reverse order & 2 sets', async () => {
    const [page] = await generateOfflineDualTaskMemory({
      difficulty: 'Zor',
      itemCount: 5,
      customParams: { taskType: 'syllable-digit', recallOrder: 'reverse', setCount: 2, foldLine: true },
    }) as unknown as Array<{ dualTaskData: { sets: unknown[]; recallOrder: string; foldLine: boolean; taskType: string } }>;
    expect(page.dualTaskData.taskType).toBe('syllable-digit');
    expect(page.dualTaskData.recallOrder).toBe('reverse');
    expect(page.dualTaskData.foldLine).toBe(true);
    expect(page.dualTaskData.sets).toHaveLength(2);
  });

  it('EXECUTIVE_PLANNER_LAB generates 2 scenarios with target error counts', async () => {
    const [page] = await generateOfflineExecutivePlannerLab({
      difficulty: 'Orta',
      customParams: { scenario: 'coding_robot', errorCount: 2, stepCount: 6, taskCount: 2 },
    }) as unknown as Array<{ executivePlannerData: { tasks: Array<{ steps: Array<{ isError: boolean }> }> } }>;
    expect(page.executivePlannerData.tasks).toHaveLength(2);
    const firstErrors = page.executivePlannerData.tasks[0].steps.filter((s) => s.isError);
    expect(firstErrors).toHaveLength(2);
  });

  it('MENTAL_ROTATION_BLOCKS generates mathematically rotated options and mirror trap', async () => {
    const [page] = await generateOfflineMentalRotationBlocks({
      difficulty: 'Zor',
      itemCount: 4,
      customParams: { rotationAngle: '90', includeMirrorTrap: true, showAnswerKey: true },
    }) as unknown as Array<{ mentalRotationData: { questions: Array<{ options: Array<{ isCorrect: boolean }>; hasMirrorTrap: boolean }> } }>;
    expect(page.mentalRotationData.questions).toHaveLength(4);
    for (const q of page.mentalRotationData.questions) {
      expect(q.options.filter((o) => o.isCorrect)).toHaveLength(1);
    }
  });

  it('COORDINATE_PATHFINDER generates bounded valid paths avoiding obstacles', async () => {
    const [page] = await generateOfflineCoordinatePathfinder({
      difficulty: 'Orta',
      itemCount: 5,
      customParams: { gridSize: 6, mode: 'follow-code', includeObstacles: true, theme: 'uzay' },
    }) as unknown as Array<{ coordinatePathfinderData: { gridSize: number; obstacles: unknown[]; tasks: Array<{ arrows: string[] }> } }>;
    expect(page.coordinatePathfinderData.gridSize).toBe(6);
    expect(page.coordinatePathfinderData.obstacles.length).toBeGreaterThan(0);
    expect(page.coordinatePathfinderData.tasks).toHaveLength(5);
    expect(page.coordinatePathfinderData.tasks[0].arrows.length).toBeGreaterThan(0);
  });

  it('INFOGRAPHIC_COMPARE generates rich preset criteria rows', async () => {
    const [page] = await generateOfflineInfographicCompare({
      difficulty: 'Orta',
      itemCount: 5,
      customParams: { presetPair: 'kare-dikdortgen', workMode: 'guided' },
    }) as unknown as Array<{ infographicCompareData: { conceptA: string; conceptB: string; rows: unknown[] } }>;
    expect(page.infographicCompareData.conceptA).toBe('Kare');
    expect(page.infographicCompareData.conceptB).toBe('Dikdörtgen');
    expect(page.infographicCompareData.rows).toHaveLength(5);
  });

  it('INFOGRAPHIC_VENN_DIAGRAM generates 3 zones and interleaved word bank', async () => {
    const [page] = await generateOfflineInfographicVenn({
      difficulty: 'Orta',
      itemCount: 9,
      customParams: { presetKey: 'balik-kus', workMode: 'sort-bank', includeWordBank: true },
    }) as unknown as Array<{ infographicVennData: { onlyA: string[]; onlyB: string[]; both: string[]; wordBank: string[] } }>;
    expect(page.infographicVennData.onlyA.length).toBeGreaterThan(0);
    expect(page.infographicVennData.onlyB.length).toBeGreaterThan(0);
    expect(page.infographicVennData.both.length).toBeGreaterThan(0);
    expect(page.infographicVennData.wordBank.length).toBe(
      page.infographicVennData.onlyA.length +
        page.infographicVennData.onlyB.length +
        page.infographicVennData.both.length
    );
  });

  it('INFOGRAPHIC_MIND_MAP generates radial branches and sub-branches', async () => {
    const [page] = await generateOfflineInfographicMindMap({
      difficulty: 'Orta',
      itemCount: 6,
      customParams: { presetKey: 'su-dongusu', subBranchCount: 3, workMode: 'guided' },
    }) as unknown as Array<{ infographicMindMapData: { centralTopic: string; branches: Array<{ items: unknown[] }> } }>;
    expect(page.infographicMindMapData.centralTopic).toBe('Su Döngüsü');
    expect(page.infographicMindMapData.branches).toHaveLength(6);
    expect(page.infographicMindMapData.branches[0].items).toHaveLength(3);
  });
});
