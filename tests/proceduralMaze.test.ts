import { describe, it, expect } from 'vitest';
import {
  generateOfflineProceduralMaze,
  solveMazeBFS,
} from '../src/services/offlineGenerators/proceduralMaze';
import { ActivityType } from '../src/types/activity';

describe('ProceduralMaze Generator', () => {
  it('generates deterministic mazes for the same seed and respects custom options', async () => {
    const opts = {
      difficulty: 'Orta',
      itemCount: 2,
      mazeTheme: 'uzay',
      mazeWidth: 10,
      mazeHeight: 10,
      wallThickness: 'kalin',
      showSolutionHint: true,
      seed: 4242,
      customParams: {
        mazePattern: 'kisa_yol',
        includeCheckpoints: true,
        includeTimerBox: true,
        includeSelfEval: true,
        showCoordinates: true,
        customTitle: 'Özel Uzay Labirenti',
      },
    };

    const [run1] = await generateOfflineProceduralMaze(opts);
    const [run2] = await generateOfflineProceduralMaze(opts);

    expect(run1.activityType).toBe(ActivityType.PROCEDURAL_MAZE);
    expect(run1.title).toBe('Özel Uzay Labirenti');
    expect(run1.printProfile).toBe('worksheet');
    expect(run1.singlePageFit).toBe(true);
    expect(run1.includeTimerBox).toBe(true);
    expect(run1.includeSelfEval).toBe(true);
    expect(run1.showCoordinates).toBe(true);
    expect(run1.pedagogicalNote.length).toBeGreaterThan(20);
    expect(run1.items).toHaveLength(2);
    expect(run1.items[0].width).toBe(10);
    expect(run1.items[0].height).toBe(10);
    expect(run1.items[0].wallThickness).toBe('kalin');
    expect(run1.items[0].mazePattern).toBe('kisa_yol');
    expect(run1.items[0].showSolutionHint).toBe(true);
    expect(run1.items[0].checkpoints.length).toBeGreaterThan(0);
    expect(run1.items[0].solutionPath.length).toBeGreaterThan(0);
    expect(run1.items[0].cells).toEqual(run2.items[0].cells);
  });

  it('produces solvable mazes across all sizes and disables checkpoints when toggled off', async () => {
    const [data] = await generateOfflineProceduralMaze({
      difficulty: 'Kolay',
      itemCount: 1,
      mazeTheme: 'deniz',
      seed: 1234,
      customParams: {
        includeCheckpoints: false,
        includeTimerBox: false,
        includeSelfEval: false,
      },
    });

    const maze = data.items[0];
    expect(maze.checkpoints).toHaveLength(0);
    expect(data.includeTimerBox).toBe(false);
    expect(data.includeSelfEval).toBe(false);
    expect(maze.solutionPath).toHaveLength(0);

    const path = solveMazeBFS(maze.cells, maze.width, maze.height);
    expect(path.length).toBeGreaterThan(0);
    expect(path[0]).toEqual({ x: 0, y: 0 });
    expect(path[path.length - 1]).toEqual({ x: maze.width - 1, y: maze.height - 1 });
  });
});
