import { describe, expect, it } from 'vitest';
import {
  generateActivityQrCode,
  generateConceptMapLayout,
  generateMathExercises,
  generateMazePuzzle,
  generateSudokuPuzzle,
  generateWordSearchGrid,
  sanitizeStudioText,
  syllabifyTurkishText,
} from '../src/services/activityStudio/puzzleEngines';
import { buildStudioBlocks } from '../src/services/activityStudioService';
import { buildStudioDocxBlob } from '../src/services/activityStudio/docxExporter';
import {
  buildSvgCurvePath,
  createSeededRng,
  intersectPolygons,
  isAccessibleContrast,
  packA4Blocks,
  renderMathToHtml,
  scaleZpdToPercent,
  scheduleNextReview,
  summarizeDifficultyScores,
} from '../src/services/activityStudio/premiumToolbelt';
import type { StudioGoalConfig } from '../src/types/activityStudio';

describe('Ultra Etkinlik Stüdyosu (UES) — Motor ve Blok Fabrikası Duman Testleri', () => {
  const sampleGoal: StudioGoalConfig = {
    ageGroup: '8-10',
    profile: 'dyslexia',
    difficulty: 'Orta',
    internalLevel: 5,
    activityType: 'WORD_SEARCH',
    topic: 'Güneş Sistemi',
    targetSkills: ['GEZEGEN', 'YILDIZ', 'DÜNYA'],
    gradeLevel: 4,
    duration: 15,
    format: 'yuz-yuze',
    participantRange: { min: 1, max: 1 },
  };

  it('Türkçe karakterli disleksi dostu kelime avı ızgarası üretir', () => {
    const result = generateWordSearchGrid(['GÜNEŞ', 'DÜNYA', 'YILDIZ'], 10, false);
    expect(result.grid).toHaveLength(10);
    expect(result.grid[0]).toHaveLength(10);
    expect(result.placedWords.length).toBeGreaterThan(0);
  });

  it('ZPD seviyesine göre Sudoku tahtası ve çözümü üretir', () => {
    const sudoku = generateSudokuPuzzle(4);
    expect(sudoku.board).toHaveLength(81);
    expect(sudoku.solution).toHaveLength(81);
    expect(sudoku.difficultyLabel).toBe('Orta');
  });

  it('Deterministik labirent ızgarası üretir', () => {
    const maze = generateMazePuzzle(6, 6);
    expect(maze).toHaveLength(6);
    expect(maze[0]).toHaveLength(6);
  });

  it('buildStudioBlocks ile pedagogicalNote içeren koordinatlı bloklar üretir', () => {
    const blocks = buildStudioBlocks(sampleGoal, 'ZPD uyumlu görsel tarama.');
    expect(blocks.length).toBeGreaterThanOrEqual(3);
    expect(blocks[0].pedagogicalNote).toBe('ZPD uyumlu görsel tarama.');
    expect(blocks[0].x).toBeTypeOf('number');
    expect(blocks[0].width).toBeTypeOf('number');
  });

  it('syllabifyTurkishText ile Türkçe kelimeleri hecelere ayırır', () => {
    const result = syllabifyTurkishText('öğrenci kitaplık');
    expect(result).toHaveLength(2);
    expect(result[0]).toContain('-');
  });

  it('generateMathExercises ile MathJS tabanlı alıştırmalar üretir', () => {
    const items = generateMathExercises(4, 5);
    expect(items).toHaveLength(5);
    expect(items[0].answer).toBeTypeOf('number');
  });

  it('generateActivityQrCode ile geçerli PNG data URL üretir', async () => {
    const url = await generateActivityQrCode('bdmind://ues/test');
    expect(url.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('buildStudioDocxBlob ile geçerli Word (.docx) Blob üretir', async () => {
    const blocks = buildStudioBlocks(sampleGoal, 'ZPD uyumlu.');
    const blob = await buildStudioDocxBlob('Güneş Sistemi', blocks, 'ZPD uyumlu.');
    expect(blob.size).toBeGreaterThan(0);
  });

  it('sanitizeStudioText ve generateConceptMapLayout güvenli çıktı üretir', () => {
    expect(sanitizeStudioText('<script>alert(1)</script>Merhaba')).toBe('Merhaba');
    const nodes = generateConceptMapLayout('Güneş', ['Merkür', 'Venüs']);
    expect(nodes).toHaveLength(3);
  });

  it('premiumToolbelt yardımcı motorları hatasız çalışır', () => {
    const rng = createSeededRng('bdmind-2026');
    expect(rng()).toBeTypeOf('number');
    expect(isAccessibleContrast('#1E293B', '#FFFFFF')).toBe(true);
    expect(summarizeDifficultyScores([2, 4, 6]).avg).toBe(4);
    expect(scaleZpdToPercent(5)).toBe(50);
    expect(buildSvgCurvePath([[0, 0], [10, 10]])).toContain('M0,0');
    expect(packA4Blocks([{ w: 100, h: 50 }, { w: 100, h: 50 }]).positions).toHaveLength(2);
    expect(renderMathToHtml('x^2 + 1')).toContain('katex');
    expect(scheduleNextReview('good')).toBeInstanceOf(Date);
    const inter = intersectPolygons(
      [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]],
      [[[5, 5], [15, 5], [15, 15], [5, 15], [5, 5]]]
    );
    expect(inter.length).toBeGreaterThan(0);
  });
});
