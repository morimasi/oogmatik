/**
 * Faz 11 — d3-shape ve @visx/scale ile üretilen matematik görselleri.
 *
 * Kesir daireleri, simetri ızgarası, örüntü dizisi, açı ve çubuk model saf
 * Fabric nesnelerine dönüşür; her parça ayrı seçilebilir olmalıdır.
 */
import { describe, expect, it } from 'vitest';
import { PALETTE, PageFlow, SERIES_COLORS } from '../src/services/hybridStudio/layout';
import {
  buildAngleVisual,
  buildBarModel,
  buildFractionVisual,
  buildPatternRow,
  buildSymmetryGrid,
} from '../src/services/hybridStudio/strategies/buildMathVisuals';
import { normalizeSheet } from '../src/services/hybridStudio/normalizeWorksheet';
import { resolveStrategy } from '../src/services/hybridStudio/strategyRegistry';
import type {
  HybridGeneratorMeta,
  HybridObjectSpec,
} from '../src/components/hybrid-editor/types/editor.types';

const meta: HybridGeneratorMeta = {
  activityType: 'FRACTION_VISUAL',
  signature: 'math1234abcd',
};

const newFlow = (): PageFlow => new PageFlow(meta);
const allSpecs = (flow: PageFlow): HybridObjectSpec[] => flow.pages.flat();
const byKind = (flow: PageFlow, kind: string): HybridObjectSpec[] =>
  allSpecs(flow).filter((spec) => spec.hxKind === kind);

describe('matematik görselleri', () => {
  it('kesir dairesini payda kadar dilime böler', () => {
    const flow = newFlow();
    buildFractionVisual(flow, { numerator: 3, denominator: 4 });
    const slices = byKind(flow, 'math-fraction-slice');
    expect(slices).toHaveLength(4);
    slices.forEach((slice) => {
      expect(slice.type).toBe('Path');
      expect(slice.originX).toBe('center');
      expect((slice.path as string).startsWith('M')).toBe(true);
    });
    // Dolu dilimler vurgu rengi, kalan dilim kâğıt rengi.
    expect(slices[0].fill).toBe(SERIES_COLORS[0]);
    expect(slices[2].fill).toBe(SERIES_COLORS[0]);
    expect(slices[3].fill).toBe(PALETTE.paper);
    expect(byKind(flow, 'math-fraction-outline')).toHaveLength(1);
    const label = allSpecs(flow).find((spec) => spec.hxKind === 'math-fraction-label');
    expect(label?.text).toBe('3/4');
  });

  it('payı paydadan büyükse sınırlar ve etiketi düzeltir', () => {
    const flow = newFlow();
    buildFractionVisual(flow, { numerator: 9, denominator: 4 });
    expect(byKind(flow, 'math-fraction-slice')).toHaveLength(4);
    const label = allSpecs(flow).find((spec) => spec.hxKind === 'math-fraction-label');
    expect(label?.text).toBe('4/4');
  });

  it('simetri ızgarasını eksen sayısına göre kurar', () => {
    const single = newFlow();
    buildSymmetryGrid(single, { axes: 1 });
    expect(byKind(single, 'math-symmetry-axis')).toHaveLength(1);
    expect(byKind(single, 'math-symmetry-mirror').length).toBeGreaterThan(0);

    const four = newFlow();
    buildSymmetryGrid(four, { axes: 4 });
    expect(byKind(four, 'math-symmetry-axis')).toHaveLength(4);
    const axis = byKind(four, 'math-symmetry-axis')[0];
    expect(axis.strokeDashArray).toEqual([8, 5]);
  });

  it('örüntü dizisini çizer ve son adımı boş bırakır', () => {
    const flow = newFlow();
    buildPatternRow(flow, { stages: ['daire', 'üçgen'], label: 'Örüntüyü tamamla' });
    const shapes = byKind(flow, 'math-pattern-shape');
    expect(shapes).toHaveLength(5);
    expect(shapes[shapes.length - 1].fill).toBe('transparent');
    expect(shapes[0].fill).not.toBe('transparent');
    expect(byKind(flow, 'math-pattern-arrow')).toHaveLength(4);
    const caption = allSpecs(flow).find((spec) => spec.hxKind === 'math-pattern-caption');
    expect(caption?.text).toBe('Örüntüyü tamamla');
  });

  it('açı görselinde iki kol, yay ve derece etiketi üretir', () => {
    const flow = newFlow();
    buildAngleVisual(flow, { degrees: 60 });
    const arms = allSpecs(flow).filter((spec) => spec.type === 'Line');
    expect(arms.length).toBeGreaterThanOrEqual(2);
    expect(byKind(flow, 'math-angle-arc')).toHaveLength(1);
    const label = allSpecs(flow).find((spec) => spec.hxKind === 'math-angle-label');
    expect(label?.text).toBe('60°');
  });

  it('çubuk modelde her parçayı ayrı ve etiketli üretir', () => {
    const flow = newFlow();
    buildBarModel(flow, { values: [2, 3, 5], label: 'Bütün 10' });
    const parts = byKind(flow, 'math-bar-model-part');
    expect(parts).toHaveLength(3);
    const values = byKind(flow, 'math-bar-model-value').map((spec) => spec.text);
    expect(values).toEqual(['2', '3', '5']);
    const caption = allSpecs(flow).find((spec) => spec.hxKind === 'math-bar-model-caption');
    expect(caption?.text).toBe('Bütün 10');
  });

  it('normalizasyon ve strateji seçimi yeni görselleri tanır', () => {
    const sheet = normalizeSheet({
      title: 'Kesirler',
      tracingItems: ['elma'],
      mathVisuals: [{ type: 'fraction', numerator: 1, denominator: 2, label: 'Yarım' }],
    });
    expect(sheet.tracingItems).toHaveLength(1);
    expect(sheet.mathVisuals).toEqual([
      { kind: 'fraction', numerator: 1, denominator: 2, label: 'Yarım' },
    ]);
    // Öncelik: tracing → math-visual
    expect(resolveStrategy('FRACTION_VISUAL', { tracingItems: ['elma'] }).strategy).toBe('tracing');
    expect(
      resolveStrategy('FRACTION_VISUAL', {
        mathVisuals: [{ kind: 'fraction', numerator: 1, denominator: 4 }],
      }).strategy
    ).toBe('math-visual');
    expect(resolveStrategy('SYMMETRY_DRAWING', { title: 'Simetri', symmetry: { axes: 2 } }).strategy).toBe(
      'math-visual'
    );
  });
});
