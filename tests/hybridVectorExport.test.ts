/**
 * Faz 12 — vektörel PDF karar katmanı.
 *
 * Gerçek PDF üretimi tarayıcı gerektirir; burada sayfa başına vektör/raster
 * seçimi, kaynak yeterliliği ve PDF metadata temizliği saf fonksiyonlarla
 * doğrulanır.
 */
import { describe, expect, it } from 'vitest';
import {
  buildExportPlan,
  decidePageExportMode,
  safePdfFileName,
  sanitizePdfMetadata,
} from '../src/services/hybridStudio/vectorExportPlan';
import type { HybridObjectSpec } from '../src/components/hybrid-editor/types/editor.types';

const generatorText: HybridObjectSpec = {
  type: 'Textbox',
  hxId: 'g1',
  hxKind: 'paragraph',
  hxOrigin: 'generator',
  text: 'Merhaba',
};

const userHighlight: HybridObjectSpec = {
  type: 'Path',
  hxId: 'u1',
  hxKind: 'highlight',
  hxOrigin: 'user',
  path: 'M0 0 L10 10',
};

describe('vektörel PDF karar katmanı', () => {
  it('raster arka plan yoksa vektör yolunu seçer', () => {
    expect(decidePageExportMode([])).toBe('vector');
    expect(decidePageExportMode([generatorText, userHighlight])).toBe('vector');
  });

  it('generator-bg varsa raster yakalamaya geçer', () => {
    const background: HybridObjectSpec = {
      type: 'Image',
      hxId: 'bg1',
      hxKind: 'background',
      hxOrigin: 'generator-bg',
      src: 'data:image/png;base64,AA==',
    };
    expect(decidePageExportMode([background, generatorText])).toBe('raster');
  });

  it('sayfa planında vektör ve raster kaynak varlığını raporlar', () => {
    const plan = buildExportPlan([
      { objects: [generatorText], svg: '<svg/>', captureRaster: async () => null },
      { objects: [], svg: '   ', captureRaster: undefined },
      { objects: [], svg: null, captureRaster: async () => 'data:image/png;base64,AA==' },
    ]);
    expect(plan.map((entry) => entry.index)).toEqual([0, 1, 2]);
    expect(plan[0]).toMatchObject({ mode: 'vector', hasVectorSource: true, hasRasterSource: true });
    expect(plan[1]).toMatchObject({ mode: 'vector', hasVectorSource: false, hasRasterSource: false });
    expect(plan[2]).toMatchObject({ mode: 'vector', hasVectorSource: false, hasRasterSource: true });
  });

  it('PDF metadata ve dosya adını zararlı karakterlerden arındırır', () => {
    const dirty = '  Başlık\n<test>\u0007  rapor  ';
    expect(sanitizePdfMetadata(dirty)).toBe('Başlık test rapor');
    expect(sanitizePdfMetadata('')).toBe('Hibrit Belge');
    expect(sanitizePdfMetadata(undefined)).toBe('Hibrit Belge');
    expect(sanitizePdfMetadata('x'.repeat(200)).length).toBe(120);
    expect(safePdfFileName('Matematik: Kesirler/1?')).toBe('Matematik-Kesirler-1');
    expect(safePdfFileName('   ')).toBe('hibrit-belge');
  });
});
