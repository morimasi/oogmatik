import { describe, it, expect } from 'vitest';
import { generateOfflineNumberPathLogic } from '../src/services/offlineGenerators/mathLogic';
import { generateOfflinePremiumNumberPattern, generateOfflinePremiumNumberPyramid, generateOfflinePremiumKendoku } from '../src/services/offlineGenerators/premiumMath';
import { generateOfflineAbcConnect } from '../src/services/generators/offline/abcConnect';
import { generateOfflineFutoshiki } from '../src/services/generators/offline/futoshiki';
import { generateOfflineMagicPyramid } from '../src/services/generators/offline/magicPyramid';
import { generateOfflineCapsuleGame } from '../src/services/generators/offline/capsuleGame';
import { generateOfflineOddEvenSudoku } from '../src/services/generators/offline/oddEvenSudoku';
import { generateOfflineQueueOrdering } from '../src/services/offlineGenerators/math/queueOrdering';

describe('Faz 6 Paket 2 — mantık ayarları ve üretim paritesi', () => {
  it('NumberPathLogic codeLength ve itemCount ayarlarını uygular', async () => {
    const pages = await generateOfflineNumberPathLogic({
      difficulty: 'Başlangıç',
      worksheetCount: 1,
      customParams: { codeLength: 2, itemCount: 6 },
    });
    expect(pages).toHaveLength(1);
    expect(pages[0].chains).toHaveLength(6);
    expect(pages[0].chains[0].steps).toHaveLength(2);
    expect(pages[0].legend.every(l => l.operation === '+' || l.operation === '-')).toBe(true);
  });

  it('NumberPattern patternKind ve showRuleClue ayarlarını uygular', async () => {
    const page = await generateOfflinePremiumNumberPattern({
      difficulty: 'Orta',
      problemCount: 4,
      customParams: { patternKind: 'subtract', showRuleClue: false, problemCount: 4 },
    });
    expect( (page as any).patterns).toHaveLength(4);
    expect( (page as any).showRuleClue).toBe(false);
    expect( (page as any).patterns.some((p: any) => p.ruleType === 'subtract')).toBe(true);
  });

  it('NumberPyramid operation ve pyramidHeight ayarlarını uygular', async () => {
    const page = await generateOfflinePremiumNumberPyramid({
      difficulty: 'Orta',
      customParams: { operation: 'subtraction', pyramidHeight: 5, puzzleCount: 2 },
    });
    expect( (page as any).operation).toBe('subtraction');
    expect( (page as any).baseSize).toBe(5);
    expect( (page as any).pyramids).toHaveLength(2);
  });

  it('Kendoku operationSet ve showOperators ayarlarını uygular', async () => {
    const page = await generateOfflinePremiumKendoku({
      difficulty: 'Orta',
      customParams: { gridSize: 4, operationSet: 'all_ops', showOperators: false, puzzleCount: 1 },
    });
    expect( (page as any).gridSize).toBe(4);
    expect( (page as any).puzzles).toHaveLength(1);
    const ops = ( (page as any).puzzles[0] as { cages: { op: string }[] }).cages.map(c => c.op);
    expect(ops.every(op => op === '')).toBe(true);
  });

  it('AbcConnect variant dots için dots- eşleşmesi üretir', async () => {
    const pages = await generateOfflineAbcConnect({
      difficulty: 'Orta',
      worksheetCount: 1,
      customParams: { variant: 'dots', gridSize: 4, density: 'medium' },
    });
    expect(pages[0].variant).toBe('dots');
    expect(pages[0].paths.some((p: any) => String(p.matchValue).startsWith('dots-'))).toBe(true);
  });

  it('Futoshiki gridSize ve density ayarlarını uygular', async () => {
    const pages = await generateOfflineFutoshiki({
      difficulty: 'Orta',
      worksheetCount: 1,
      gridSize: 6,
      density: 'low',
      hintLevel: 'high',
    });
    expect(pages[0].puzzles[0].size).toBe(6);
  });

  it('MagicPyramid mode ve layers ayarlarını uygular', async () => {
    const pages = await generateOfflineMagicPyramid({
      difficulty: 'Orta',
      worksheetCount: 1,
      customParams: { mode: 'addition', layers: 6, showHints: true, compactLayout: true, theme: 'classic' },
    });
    expect(pages[0].pyramids[0].layers).toBe(6);
    expect(pages[0].pyramids[0].operationType).toBe('addition');
  });

  it('CapsuleGame operation ve gridSize ayarlarını uygular', async () => {
    const pages = await generateOfflineCapsuleGame({
      difficulty: 'Orta',
      worksheetCount: 1,
      customParams: { gridSize: 3, operation: 'subtraction', numberSet: 'mixed', aestheticMode: 'crystal' },
    });
    expect(pages[0].settings?.gridSize).toBe(3);
    expect(pages[0].settings?.operation).toBe('subtraction');
  });

  it('OddEvenSudoku gridSize ayarını uygular', async () => {
    const pages = await generateOfflineOddEvenSudoku({
      difficulty: 'Orta',
      worksheetCount: 1,
      customParams: { gridSize: 6, aestheticMode: 'standard', showPositionNumbers: true },
    });
    expect(pages[0].settings?.gridSize).toBe(6);
    expect(pages[0].puzzles).toHaveLength(4);
  });

  it('QueueOrdering showVisualClues ayarını uygular', async () => {
    const page = await generateOfflineQueueOrdering({
      difficulty: 'medium',
      problemCount: 4,
      customParams: { locationType: 'school', problemCount: 4, showVisualClues: false },
    });
    expect( (page as any).problemCount).toBe(4);
    expect( (page as any).settings.showVisualClues).toBe(false);
  });
});