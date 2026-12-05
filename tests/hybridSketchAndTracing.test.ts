/**
 * Faz 9–10 — roughjs el çizimi ve opentype.js noktalı yazı üretimi.
 *
 * Fabric tuvali jsdom'da kurulamadığı için üreticiler saf `HybridObjectSpec`
 * JSON'u üretir; burada yerel orijin, ölçekten bağımsız çizgi, deterministik
 * seed ve Türkçe glif yolu JSON üzerinden doğrulanır.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PageFlow } from '../src/services/hybridStudio/layout';
import {
  createSketchDividerSpecs,
  createSketchRectSpecs,
  isSketchEngineReady,
  seedFromSignature,
} from '../src/services/hybridStudio/strategies/buildSketchPrimitives';
import {
  buildTracingRowSpecs,
  tracingRowHeight,
} from '../src/services/hybridStudio/strategies/buildTracingLayer';
import {
  getLexendFont,
  registerLexendFontBuffer,
  resetVectorAssets,
} from '../src/services/hybridStudio/vectorAssetRegistry';
import { buildHybridDocument } from '../src/services/hybridStudio/hybridImportService';
import type {
  HybridGeneratorMeta,
  HybridObjectSpec,
} from '../src/components/hybrid-editor/types/editor.types';

const meta: HybridGeneratorMeta = {
  activityType: 'HANDWRITING_PRACTICE',
  signature: 'trace1234abcd',
};

const allSpecs = (flow: PageFlow): HybridObjectSpec[] => flow.pages.flat();

const loadLexendFont = (): boolean => {
  const buffer = readFileSync(resolve(process.cwd(), 'public/fonts/Lexend-Regular.ttf'));
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer;
  return registerLexendFontBuffer(arrayBuffer, undefined, 'test');
};

describe('roughjs el çizimi', () => {
  it('yerel orijinli ve ölçekten bağımsız çerçeve üretir', () => {
    expect(isSketchEngineReady()).toBe(true);
    const specs = createSketchRectSpecs({
      id: 'sk',
      left: 120,
      top: 240,
      width: 300,
      height: 120,
      seed: 7,
      meta,
    });
    expect(specs.length).toBeGreaterThan(0);
    specs.forEach((spec) => {
      expect(spec.hxKind).toBe('sketch-frame');
      expect(spec.hxOrigin).toBe('generator');
      expect(spec.strokeUniform).toBe(true);
      // Lokal orijin: path verisi kutunun sol-üstüne göre, konum left/top.
      expect(spec.left).toBe(120);
      expect(spec.top).toBe(240);
      expect(typeof spec.path).toBe('string');
      expect((spec.path as string).length).toBeGreaterThan(4);
    });
  });

  it('aynı seed aynı eğriyi, farklı seed farklı eğriyi üretir', () => {
    const base = { id: 'sk', left: 0, top: 0, width: 200, height: 80, meta } as const;
    const first = createSketchRectSpecs({ ...base, seed: 11 })
      .map((spec) => spec.path)
      .join('|');
    const second = createSketchRectSpecs({ ...base, seed: 11 })
      .map((spec) => spec.path)
      .join('|');
    const other = createSketchRectSpecs({ ...base, seed: 12 })
      .map((spec) => spec.path)
      .join('|');
    expect(first).toBe(second);
    expect(first).not.toBe(other);
    expect(seedFromSignature('abc')).toBe(seedFromSignature('abc'));
    expect(seedFromSignature('abc', 1)).not.toBe(seedFromSignature('abc', 0));
  });

  it('bölüm ayırıcısını el çizimi olarak üretir', () => {
    const specs = createSketchDividerSpecs({
      id: 'dv',
      left: 56,
      top: 300,
      width: 682,
      seed: 3,
      meta,
    });
    expect(specs.length).toBeGreaterThan(0);
    specs.forEach((spec) => {
      expect(spec.hxKind).toBe('sketch-divider');
      expect(spec.hxGenerator?.signature).toBe(meta.signature);
      expect((spec.strokeWidth as number) >= 1).toBe(true);
    });
  });
});

describe('opentype.js noktalı yazı', () => {
  it('font yokken soluk metne ve kesikli taban çizgisine düşer', () => {
    resetVectorAssets();
    expect(getLexendFont()).toBeNull();
    const { specs, nextTop } = buildTracingRowSpecs({
      idPrefix: 'trace',
      text: 'elma',
      left: 56,
      top: 100,
      width: 682,
      meta,
    });
    const fallback = specs.find((spec) => spec.hxKind === 'tracing-glyph-fallback');
    expect(fallback?.type).toBe('Textbox');
    expect(fallback?.text).toBe('elma');
    const dashed = specs.find(
      (spec) => spec.hxKind === 'line' && Array.isArray(spec.strokeDashArray)
    );
    expect(dashed).toBeTruthy();
    expect(nextTop).toBe(100 + tracingRowHeight());
  });

  it('Lexend ile Türkçe karakterlerin gerçek glif yolunu üretir', () => {
    resetVectorAssets();
    expect(loadLexendFont()).toBe(true);
    const font = getLexendFont();
    expect(font).not.toBeNull();

    const turkish = font?.getPath('çğıöşü', 0, 42, 52).toPathData(1) ?? '';
    const ascii = font?.getPath('cgiosu', 0, 42, 52).toPathData(1) ?? '';
    expect(turkish.length).toBeGreaterThan(100);
    expect(turkish).not.toBe(ascii);

    const { specs } = buildTracingRowSpecs({
      idPrefix: 't',
      text: 'çğıöşü',
      left: 56,
      top: 120,
      width: 682,
      meta,
    });
    const glyphs = specs.filter((spec) => spec.hxKind === 'tracing-glyph');
    expect(glyphs.length).toBeGreaterThan(0);
    expect(glyphs[0].type).toBe('Path');
    expect((glyphs[0].path as string)).toContain('M');
    expect(glyphs[0].strokeDashArray).toEqual([4, 3]);
    expect(glyphs[0].left).toBeGreaterThan(56);
  });

  it('4 çizgili kılavuzu kurar ve tekrarları yan yana dizer', () => {
    resetVectorAssets();
    const { specs } = buildTracingRowSpecs({
      idPrefix: 'g',
      text: 'ev',
      left: 56,
      top: 80,
      width: 682,
      repetitions: 2,
      meta,
    });
    const guides = specs.filter((spec) => spec.hxKind === 'tracing-guide');
    expect(guides).toHaveLength(4);
    const glyphs = specs.filter(
      (spec) => spec.hxKind === 'tracing-glyph' || spec.hxKind === 'tracing-glyph-fallback'
    );
    expect(glyphs).toHaveLength(2);
    expect((glyphs[1].left as number)).toBeGreaterThan(glyphs[0].left as number);

    const withoutGuide = buildTracingRowSpecs({
      idPrefix: 'g2',
      text: 'ev',
      left: 56,
      top: 80,
      width: 682,
      showFourLineGuide: false,
      meta,
    }).specs;
    expect(withoutGuide.filter((spec) => spec.hxKind === 'tracing-guide')).toHaveLength(0);
  });

  it('belge akışında tracing stratejisini ve glif katmanını üretir', () => {
    resetVectorAssets();
    loadLexendFont();
    const result = buildHybridDocument({
      activityType: 'HANDWRITING_PRACTICE',
      data: {
        title: 'Yazı Çalışması',
        instruction: 'Kesikli harfleri birleştirerek yazın.',
        tracingItems: ['elma', 'armut'],
      },
    });
    expect(result.strategy).toBe('tracing');
    expect(result.strategies[0]).toBe('tracing');
    expect(result.doc.generatorSource?.strategy).toBe('tracing');
    expect(result.pages).toBeGreaterThanOrEqual(1);

    const objects = result.doc.pages.flatMap((page) => {
      const parsed = JSON.parse(page.canvas.json) as { objects: HybridObjectSpec[] };
      return parsed.objects;
    });
    expect(objects.some((object) => object.hxKind === 'tracing-glyph')).toBe(true);
    expect(objects.some((object) => object.hxKind === 'tracing-guide')).toBe(true);
    expect(objects.every((object) => object.hxOrigin === 'generator')).toBe(true);
  });

  it('sayfa akışına yerleştirirken taşmayı yönetir', () => {
    const flow = new PageFlow(meta);
    const specs = buildTracingRowSpecs({
      idPrefix: flow.nextId('trace'),
      text: 'kalem',
      left: 56,
      top: flow.y,
      width: 682,
      meta: flow.generatorMeta,
    });
    flow.addObjects(specs.specs, 40);
    expect(allSpecs(flow).length).toBeGreaterThan(0);
    expect(flow.y).toBeGreaterThan(64);
  });
});
