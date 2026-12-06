import { describe, it, expect } from 'vitest';
import {
  buildFractionCircleSpecs,
  buildSymmetryGridSpecs,
  buildVisualMatrixSpecs,
} from '../src/services/hybridStudio/strategies/buildMathVisuals';
import type { HybridGeneratorMeta } from '../src/components/hybrid-editor/types/editor.types';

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
});
