/**
 * Hibrit Stüdyo v2 — headless üretici testleri.
 *
 * Tüm testler canvas/DOM kurmadan çalışır: algoritmalar saf veri, spec'ler saf
 * JSON üretir. Cevapların spec'e sızmadığı ve A4 sınırlarının korunduğu
 * burada doğrulanır.
 */
import { describe, expect, it } from 'vitest';
import {
  generateMazeGrid,
  mazeToAscii,
} from '../src/services/hybridStudio/algorithms/maze';
import { generateWordSearch } from '../src/services/hybridStudio/algorithms/wordSearch';
import { generateCrossword } from '../src/services/hybridStudio/algorithms/crossword';
import { hyphenateTr, splitSyllableSegments } from '../src/services/hybridStudio/algorithms/hyphenation';
import { booleanGeometryPath, multiPolygonToPath, shapeToPolygon } from '../src/services/hybridStudio/algorithms/booleanGeometry';
import { packCutouts } from '../src/services/hybridStudio/algorithms/packing';
import { ensureContrast, contrastRatio } from '../src/services/hybridStudio/guard/contrastGuard';
import {
  A4_HEIGHT,
  A4_WIDTH,
  PAGE_MARGIN,
  PageFlow,
  createPathSpec,
} from '../src/services/hybridStudio/layout';
import { buildMazeSpecs, mazeWallPath } from '../src/services/hybridStudio/specs/buildMazeSpecs';
import { buildWordSearchSpecs } from '../src/services/hybridStudio/specs/buildWordSearchSpecs';
import { buildCrosswordSpecs } from '../src/services/hybridStudio/specs/buildCrosswordSpecs';
import { buildQrSpecs, qrModulePath } from '../src/services/hybridStudio/specs/buildQrSpecs';
import { buildSyllableSpecs } from '../src/services/hybridStudio/specs/buildSyllableSpecs';
import { buildGeometrySpecs } from '../src/services/hybridStudio/specs/buildGeometrySpecs';
import { buildCutoutSpecs } from '../src/services/hybridStudio/specs/buildCutoutSpecs';
import type { HybridGeneratorMeta, HybridObjectSpec } from '../src/components/hybrid-editor/types/editor.types';

const meta: HybridGeneratorMeta = { activityType: 'V2', signature: 'v2signature0001' };

const numberValue = (object: HybridObjectSpec, key: string): number =>
  typeof object[key] === 'number' ? (object[key] as number) : 0;

const assertInsideA4 = (objects: HybridObjectSpec[]): void => {
  objects.forEach((object) => {
    if (object.type === 'Line') {
      expect(numberValue(object, 'x1')).toBeGreaterThanOrEqual(0);
      expect(numberValue(object, 'x2')).toBeLessThanOrEqual(A4_WIDTH);
      expect(numberValue(object, 'y1')).toBeGreaterThanOrEqual(0);
      expect(numberValue(object, 'y2')).toBeLessThanOrEqual(A4_HEIGHT);
      return;
    }
    const left = numberValue(object, 'left');
    const top = numberValue(object, 'top');
    const width = numberValue(object, 'width');
    const height = numberValue(object, 'height');
    expect(left).toBeGreaterThanOrEqual(0);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(left + width).toBeLessThanOrEqual(A4_WIDTH + 1);
    expect(top + height).toBeLessThanOrEqual(A4_HEIGHT + 1);
  });
};

describe('labirent üreteci', () => {
  it('aynı tohumla aynı matrisi üretir', () => {
    const first = generateMazeGrid({ cols: 15, rows: 13, seed: 42 });
    const second = generateMazeGrid({ cols: 15, rows: 13, seed: 42 });
    expect(first.cells).toEqual(second.cells);
    expect(first.start).toEqual(second.start);
    expect(first.goal).toEqual(second.goal);
  });

  it('başlangıç ve hedef geçit, çözüm yolu mevcut', () => {
    const maze = generateMazeGrid({ cols: 17, rows: 17, seed: 7 });
    expect(maze.cells[maze.start.y][maze.start.x]).toBe(0);
    expect(maze.cells[maze.goal.y][maze.goal.x]).toBe(0);
    expect(maze.start).not.toEqual(maze.goal);
    expect(maze.solution.length).toBeGreaterThan(1);
    expect(maze.solution[0]).toEqual(maze.start);
    expect(maze.solution[maze.solution.length - 1]).toEqual(maze.goal);
  });

  it('matris en az bir duvar ve geçit içerir', () => {
    const maze = generateMazeGrid({ cols: 11, rows: 11, seed: 3 });
    const flat = maze.cells.flat();
    expect(flat).toContain(0);
    expect(flat).toContain(1);
    expect(mazeToAscii(maze)).toContain('S');
    expect(mazeToAscii(maze)).toContain('G');
  });

  it('duvarları tek path içinde birleştirir ve çözümü spec\'e yazmaz', () => {
    const maze = generateMazeGrid({ cols: 13, rows: 13, seed: 9 });
    const flow = new PageFlow(meta);
    buildMazeSpecs(flow, maze, { caption: 'Labirent' });
    const objects = flow.pages.flat();
    const walls = objects.filter((object) => object.hxKind === 'maze-wall');
    expect(walls).toHaveLength(1);
    expect(typeof walls[0].path).toBe('string');
    expect(String(walls[0].path).startsWith('M')).toBe(true);
    expect(mazeWallPath(maze, 24).length).toBeGreaterThan(10);
    expect(JSON.stringify(objects)).not.toContain('solution');
    assertInsideA4(objects);
  });
});

describe('kelime avı üreteci', () => {
  const words = ['KİTAP', 'ÖĞRETMEN', 'ŞİŞE', 'ÇIĞLIK', 'DEĞERLENDİRME'];

  it('Türkçe kelimeleri yerleştirir ve ızgara harfleriyle tutarlıdır', () => {
    const puzzle = generateWordSearch({ words, cols: 14, rows: 14, seed: 11 });
    expect(puzzle.placements.length).toBeGreaterThanOrEqual(3);
    puzzle.placements.forEach((placement) => {
      for (let index = 0; index < placement.normalized.length; index += 1) {
        const x = placement.start.x + (placement.end.x - placement.start.x === 0 ? 0 : Math.sign(placement.end.x - placement.start.x) * index);
        const y = placement.start.y + (placement.end.y - placement.start.y === 0 ? 0 : Math.sign(placement.end.y - placement.start.y) * index);
        expect(puzzle.grid[y][x]).toBe(placement.normalized[index]);
      }
    });
  });

  it('deterministiktir', () => {
    const first = generateWordSearch({ words, cols: 14, rows: 14, seed: 5 });
    const second = generateWordSearch({ words, cols: 14, rows: 14, seed: 5 });
    expect(first.grid).toEqual(second.grid);
    expect(first.placements).toEqual(second.placements);
  });

  it('ızgarayı harf harf düzenlenebilir üretir ve cevabı sızdırmaz', () => {
    const puzzle = generateWordSearch({ words, cols: 14, rows: 14, seed: 13 });
    const flow = new PageFlow(meta);
    buildWordSearchSpecs(flow, puzzle, { caption: 'Kelime Avı' });
    const objects = flow.pages.flat();
    const letters = objects.filter((object) => object.hxKind === 'word-search-letter');
    expect(letters.length).toBe(puzzle.cols * puzzle.rows);
    expect(JSON.stringify(objects)).not.toContain('placements');
    assertInsideA4(objects);
  });
});

describe('çengel bulmaca üreteci', () => {
  it('kesişimli yerleşim üretir, çözüm harflerini basmaz', () => {
    const puzzle = generateCrossword(
      [
        { answer: 'KİTAP', clue: 'Okunan nesne' },
        { answer: 'KALEM', clue: 'Yazı aracı' },
        { answer: 'SİLGİ', clue: 'Silen araç' },
        { answer: 'DEFTER', clue: 'Yazı defteri' },
      ],
      1
    );
    expect(puzzle.cells.length).toBeGreaterThan(4);
    expect(puzzle.placements.length).toBeGreaterThanOrEqual(3);
    expect(puzzle.cells.some((cell) => cell.number !== undefined)).toBe(true);
    const flow = new PageFlow(meta);
    buildCrosswordSpecs(flow, puzzle, { caption: 'Bulmaca' });
    const objects = flow.pages.flat();
    expect(objects.some((object) => object.hxKind === 'crossword-cell')).toBe(true);
    expect(JSON.stringify(objects)).not.toContain('"KİTAP"');
  });
});

describe('Türkçe heceleme', () => {
  it('Türkçe desenlerle heceler ve harfleri kaybetmez', () => {
    expect(hyphenateTr('kitap').join('')).toBe('kitap');
    expect(hyphenateTr('öğretmen').join('')).toBe('öğretmen');
    expect(hyphenateTr('kitap').length).toBeGreaterThanOrEqual(2);
    const segments = splitSyllableSegments('Kitap okumak güzeldir.');
    expect(segments.filter((segment) => segment.isWord).length).toBeGreaterThan(6);
    expect(segments.map((segment) => segment.text).join('')).toBe('Kitap okumak güzeldir.');
  });

  it('heceleri ayrı ve renkli metin nesneleri olarak dizer', () => {
    const flow = new PageFlow(meta);
    buildSyllableSpecs(flow, { text: 'Kitap okumak güzeldir.', colorize: true, caption: 'Heceler' });
    const objects = flow.pages.flat();
    const tokens = objects.filter((object) => object.hxKind === 'syllable-token');
    expect(tokens.length).toBeGreaterThan(4);
    expect(new Set(tokens.map((token) => token.fill)).size).toBeGreaterThan(1);
    assertInsideA4(objects);
  });
});

describe('boolean geometri', () => {
  it('çıkarma sonucu geçerli path üretir ve delikleri korur', () => {
    const path = booleanGeometryPath('subtract', { kind: 'rect', x: 0, y: 0, width: 200, height: 120 }, { kind: 'circle', x: 60, y: 10, width: 80, height: 80 });
    expect(path.startsWith('M')).toBe(true);
    expect(path).toContain('Z');
  });

  it('kesişim boşsa AppError fırlatır', () => {
    expect(() =>
      booleanGeometryPath('intersect', { kind: 'rect', x: 0, y: 0, width: 20, height: 20 }, { kind: 'rect', x: 100, y: 100, width: 20, height: 20 })
    ).toThrow(/kesişimi boş/);
  });

  it('çokgen → path dönüşümü deterministiktir', () => {
    const shape = { kind: 'circle' as const, x: 0, y: 0, width: 100, height: 100 };
    expect(multiPolygonToPath([shapeToPolygon(shape)])).toBe(multiPolygonToPath([shapeToPolygon(shape)]));
  });

  it('ana şekli ve seçenekleri A4 içinde dizer', () => {
    const flow = new PageFlow(meta);
    buildGeometrySpecs(flow, {
      operation: 'subtract',
      subject: { kind: 'rect', x: 0, y: 0, width: 200, height: 140 },
      clip: { kind: 'circle', x: 60, y: 20, width: 80, height: 80 },
      options: [
        { kind: 'triangle', x: 0, y: 0, width: 90, height: 80 },
        { kind: 'rect', x: 0, y: 0, width: 70, height: 70 },
      ],
      caption: 'Eksik parça',
    });
    const objects = flow.pages.flat();
    expect(objects.filter((object) => object.hxKind === 'geometry-option')).toHaveLength(2);
    assertInsideA4(objects);
  });
});

describe('paketleme ve kontrast', () => {
  it('parçalar üst üste binmez', () => {
    const packed = packCutouts(
      [
        { id: 'a', width: 100, height: 80 },
        { id: 'b', width: 60, height: 120 },
        { id: 'c', width: 140, height: 40 },
      ],
      { maxWidth: 300 }
    );
    for (let first = 0; first < packed.placements.length; first += 1) {
      for (let second = first + 1; second < packed.placements.length; second += 1) {
        const a = packed.placements[first];
        const b = packed.placements[second];
        const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
        expect(overlap).toBe(false);
      }
    }
  });

  it('kesim çerçevesi ve parçaları A4 içinde üretir', () => {
    const flow = new PageFlow(meta);
    buildCutoutSpecs(
      flow,
      [
        { id: 'a', width: 120, height: 80, label: 'A' },
        { id: 'b', width: 90, height: 90, label: 'B' },
      ],
      { caption: 'Kes ve yapıştır' }
    );
    const objects = flow.pages.flat();
    expect(objects.filter((object) => object.hxKind === 'cutout-piece')).toHaveLength(2);
    assertInsideA4(objects);
  });

  it('düşük kontrastlı metni WCAG AA eşiğine çeker', () => {
    const result = ensureContrast('#FFFFFF', '#F8FAFC');
    expect(result.adjusted).toBe(true);
    expect(result.ratio).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(result.text, result.background)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('vektörel QR', () => {
  it('tek path üretir, modül koşularını birleştirir', () => {
    const matrix = [
      [true, true, false, true],
      [false, true, true, false],
      [true, false, false, true],
      [true, true, true, true],
    ];
    // Satır başına koşu sayısı: 2 + 1 + 2 + 1 = 6.
    expect(qrModulePath(matrix, 4, 1).split('M ').length - 1).toBe(6);
  });

  it('QR spec A4 içinde ve güvenli olmayan şemayı reddeder', () => {
    const flow = new PageFlow(meta);
    buildQrSpecs(flow, { value: 'https://example.com/cocuk', label: 'Dinle' });
    const objects = flow.pages.flat();
    expect(objects.filter((object) => object.hxKind === 'qr-code')).toHaveLength(1);
    assertInsideA4(objects);
    expect(() => buildQrSpecs(new PageFlow(meta), { value: 'javascript:alert(1)' })).toThrow(/yalnız/);
  });
});

describe('çok sütunlu akış', () => {
  it('metni iki sütuna böler ve A4 içinde tutar', () => {
    const flow = new PageFlow(meta);
    flow.columns({ columns: 2, gap: 16 }, (column) => {
      column.text('Kelime '.repeat(2400), { fontSize: 12, gapAfter: 0 });
    });
    const objects = flow.pages.flat();
    const lefts = new Set(objects.filter((object) => object.type === 'Textbox').map((object) => numberValue(object, 'left')));
    expect(lefts.size).toBeGreaterThan(1);
    expect(objects.every((object) => numberValue(object, 'left') >= PAGE_MARGIN.left)).toBe(true);
    assertInsideA4(objects);
  });

  it('path spec yardımcısı güvenli varsayılanlarla üretir', () => {
    const spec = createPathSpec('p1', { path: 'M 0 0 L 10 10 Z', meta, fill: '#000000' });
    expect(spec.type).toBe('Path');
    expect(spec.hxOrigin).toBe('generator');
    expect(spec.strokeUniform).toBe(true);
  });
});
