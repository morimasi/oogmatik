import { describe, it, expect, beforeEach } from 'vitest';
import {
  createSketchRectSpecs,
  createSketchLineSpecs,
} from '../src/services/hybridStudio/strategies/buildSketchPrimitives';
import { buildTracingRowSpecs } from '../src/services/hybridStudio/strategies/buildTracingLayer';
import { resetVectorAssetRegistry } from '../src/services/hybridStudio/vectorAssetRegistry';
import type { HybridGeneratorMeta } from '../src/components/hybrid-editor/types/editor.types';

const mockMeta: HybridGeneratorMeta = {
  activityType: 'HANDWRITING_PRACTICE',
  signature: 'sig_test_1',
  strategy: 'tracing',
  updatedAt: '2026-12-06T00:00:00.000Z',
};

describe('Faz 9: Sketch Primitives & Tracing Layer', () => {
  beforeEach(() => {
    resetVectorAssetRegistry();
  });

  it('roughjs çerçeve spec\'leri lokal (0,0) orijininde ve strokeUniform: true ile üretilir', () => {
    const specs = createSketchRectSpecs({
      id: 'card1',
      left: 100,
      top: 150,
      width: 240,
      height: 120,
      seed: 42,
      meta: mockMeta,
    });

    expect(specs.length).toBeGreaterThan(0);
    for (const s of specs) {
      expect(s.type).toBe('path');
      expect(s.hxKind).toBe('sketch-frame');
      expect(s.hxOrigin).toBe('generator');
      expect(s.left).toBe(100);
      expect(s.top).toBe(150);
      expect(s.strokeUniform).toBe(true);
      expect(typeof s.path).toBe('string');
      expect((s.path as string).length).toBeGreaterThan(5);
    }
  });

  it('aynı seed ile deterministik roughjs çıktısı üretir', () => {
    const a = createSketchRectSpecs({
      id: 'det',
      left: 50,
      top: 50,
      width: 100,
      height: 60,
      seed: 123,
      meta: mockMeta,
    });
    const b = createSketchRectSpecs({
      id: 'det',
      left: 50,
      top: 50,
      width: 100,
      height: 60,
      seed: 123,
      meta: mockMeta,
    });
    expect(a.map((s) => s.path)).toEqual(b.map((s) => s.path));
  });

  it('roughjs ayırıcı çizgi spec\'i üretir', () => {
    const specs = createSketchLineSpecs({
      id: 'div1',
      left: 64,
      top: 200,
      length: 500,
      seed: 7,
      meta: mockMeta,
    });
    expect(specs.length).toBeGreaterThan(0);
    expect(specs[0].hxKind).toBe('sketch-divider');
    expect(specs[0].strokeUniform).toBe(true);
  });

  it('font önbellekte yokken Türkçe karakterler için senkron Textbox fallback üretir', () => {
    const { specs, nextTop } = buildTracingRowSpecs({
      idPrefix: 'tr1',
      text: 'ğüşiöç ĞÜŞİÖÇ',
      left: 64,
      top: 120,
      width: 600,
      fontSize: 48,
      showFourLineGuide: true,
      meta: mockMeta,
    });

    const guides = specs.filter((s) => s.hxKind === 'tracing-guide');
    const glyphs = specs.filter((s) => s.hxKind === 'tracing-glyph');

    expect(guides).toHaveLength(4);
    expect(glyphs).toHaveLength(1);
    expect(glyphs[0].type).toBe('textbox');
    expect(glyphs[0].text).toBe('ğüşiöç ĞÜŞİÖÇ');
    expect(glyphs[0].fontFamily).toBe('Lexend');
    expect(nextTop).toBeGreaterThan(120);
  });
});
