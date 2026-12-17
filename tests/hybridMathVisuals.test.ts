import { describe, it, expect } from 'vitest';
import {
  buildFractionCircleSpecs,
  buildSymmetryGridSpecs,
  buildVisualMatrixSpecs,
} from '../src/services/hybridStudio/strategies/buildMathVisuals';
import type { HybridGeneratorMeta } from '../src/components/hybrid-editor/types/editor.types';
import { readSnapshotObjects } from '../src/components/hybrid-editor/types/editor.types';
import { buildHybridDocument as buildWorksheetDocument } from '../src/services/hybridStudio/hybridImportService';

const mockMeta: HybridGeneratorMeta = {
  activityType: 'FRACTION_VISUAL',
  signature: 'sig_math_1',
  strategy: 'math-visual',
  updatedAt: '2026-12-06T00:00:00.000Z',
};

describe('Faz 10: Matematik & Görsel Algı Vektörleri', () => {
  it('kesir çemberi denominator kadar dilim ve numerator kadar boyalı dilim üretir', () => {
    const specs = buildFractionCircleSpecs({
      idPrefix: 'f1',
      centerX: 200,
      centerY: 200,
      radius: 60,
      denominator: 5,
      numerator: 3,
      meta: mockMeta,
    });

    expect(specs).toHaveLength(5);
    const filled = specs.filter((s) => s.fill === '#bfdbfe');
    const empty = specs.filter((s) => s.fill === '#ffffff');
    expect(filled).toHaveLength(3);
    expect(empty).toHaveLength(2);
    expect(specs.every((s) => s.strokeUniform === true)).toBe(true);
  });

  it('simetri koordinat ızgarasında ızgara çizgileri, kırmızı simetri ekseni ve çokgen üretir', () => {
    const specs = buildSymmetryGridSpecs({
      idPrefix: 'sym1',
      left: 80,
      top: 120,
      size: 240,
      visual: {
        kind: 'symmetry-grid',
        gridBounds: { minX: -2, maxX: 2, minY: -2, maxY: 2 },
        mirrorAxis: 'y-axis',
        sourcePoints: [
          [-2, 1],
          [-1, 2],
          [-1, 0],
        ],
        showSolution: false,
      },
      meta: mockMeta,
    });

    const axis = specs.find((s) => s.hxKind === 'symmetry-axis');
    const poly = specs.find((s) => s.hxKind === 'symmetry-polygon');
    const gridLines = specs.filter((s) => s.hxKind === 'symmetry-grid-line');

    expect(gridLines).toHaveLength(10); // (4+1) dikey + (4+1) yatay
    expect(axis).toBeDefined();
    expect(axis?.stroke).toBe('#dc2626');
    expect(poly).toBeDefined();
    expect(typeof poly?.path).toBe('string');
  });

  it('görsel algı matrisinde showSolution: false iken eksik hücrede ? gösterir', () => {
    const specs = buildVisualMatrixSpecs({
      idPrefix: 'mat1',
      left: 100,
      top: 140,
      size: 180,
      visual: {
        kind: 'visual-matrix',
        gridSize: 2,
        showSolution: false,
        cells: [
          { row: 0, col: 0, shape: 'circle', pattern: 'solid', rotationDeg: 0 },
          { row: 0, col: 1, shape: 'square', pattern: 'striped', rotationDeg: 0 },
          { row: 1, col: 0, shape: 'triangle', pattern: 'solid', rotationDeg: 90 },
          { row: 1, col: 1, shape: 'diamond', pattern: 'empty', rotationDeg: 0, isMissing: true },
        ],
      },
      meta: mockMeta,
    });

    const qMark = specs.find((s) => s.type === 'textbox' && s.text === '?');
    expect(qMark).toBeDefined();
  });

  it('örüntü aşamalarını hibrit belgeye aktarır', () => {
    const result = buildWorksheetDocument({
      activityType: 'PATTERN_COMPLETION',
      data: { mathVisuals: [{ kind: 'pattern', stages: ['2', '4', '6', '?'] }] },
    });
    const objects = result.doc.pages.flatMap((page) => readSnapshotObjects(page.canvas.json));
    const texts = objects
      .map((object) => (typeof object.text === 'string' ? object.text : ''))
      .join(' ');

    expect(texts).toContain('2');
    expect(texts).toContain('4');
    expect(texts).toContain('6');
    expect(texts).toContain('?');
    expect(objects.some((object) => object.hxKind === 'math-pattern-step')).toBe(true);
  });

  it('açı ölçüsünü çizim ve etiketle hibrit belgeye aktarır', () => {
    const result = buildWorksheetDocument({
      activityType: 'ANGLE_MEASUREMENT',
      data: { mathVisuals: [{ kind: 'angle', degrees: 45 }] },
    });
    const objects = result.doc.pages.flatMap((page) => readSnapshotObjects(page.canvas.json));

    expect(objects.filter((object) => object.type === 'Line')).toHaveLength(3);
    const arc = objects.find((object) => object.hxKind === 'math-angle-arc');
    const ray = objects.find(
      (object) =>
        object.type === 'Line' &&
        typeof object.hxId === 'string' &&
        object.hxId.includes('math-angle-ray')
    );
    const rayX = Number(ray?.x1);
    const rayY = Number(ray?.y1);
    expect(arc).toBeDefined();
    expect(ray).toBeDefined();
    expect(Number.isFinite(rayX)).toBe(true);
    expect(Number.isFinite(rayY)).toBe(true);
    expect(arc?.left).toBe(rayX - 36);
    expect(arc?.top).toBe(rayY - 36);
    expect(objects.some((object) => object.text === '45°')).toBe(true);
  });

  it('bar-model değerlerini ölçekli çubuklar ve açık değer etiketleriyle aktarır', () => {
    const result = buildWorksheetDocument({
      activityType: 'BAR_MODEL',
      data: { mathVisuals: [{ kind: 'bar-model', values: [2, -3, 5] }] },
    });
    const objects = result.doc.pages.flatMap((page) => readSnapshotObjects(page.canvas.json));
    const labels = objects
      .filter((object) => object.hxKind === 'math-bar-value')
      .map((object) => object.text);

    expect(objects.filter((object) => object.hxKind === 'math-bar').length).toBe(3);
    expect(labels).toEqual(['2', '-3', '5']);
  });

  it('görsel matrisi normalize edip şekilleri ve eksik hücreyi render eder', () => {
    const result = buildWorksheetDocument({
      activityType: 'VISUAL_ODD_ONE_OUT',
      data: {
        mathVisuals: [
          {
            kind: 'visual-matrix',
            gridSize: 2,
            cells: [
              { row: 0, col: 0, shape: 'circle', pattern: 'solid', rotationDeg: 0 },
              { row: 0, col: 1, shape: 'square', pattern: 'striped', rotationDeg: 0 },
              { row: 1, col: 0, shape: 'triangle', pattern: 'empty', rotationDeg: 90 },
              { row: 1, col: 1, shape: 'diamond', pattern: 'empty', rotationDeg: 0, isMissing: true },
            ],
          },
        ],
      },
    });
    const objects = result.doc.pages.flatMap((page) => readSnapshotObjects(page.canvas.json));

    expect(objects.filter((object) => object.type === 'rect' && object.hxKind === 'matrix-cell')).toHaveLength(4);
    expect(objects.filter((object) => object.hxKind === 'matrix-shape')).toHaveLength(3);
    expect(objects.some((object) => object.text === '?')).toBe(true);
  });
});
