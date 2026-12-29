/**
 * Kaynak etiketli canlı senkronizasyon.
 *
 * Kabul kriteri: ayar/veri değişip jeneratör yeni içerik ürettiğinde yalnız
 * `hxOrigin: 'generator'` katmanı tazelenir; kullanıcının eklediği her nesne
 * (vurgu, el çizimi, yapışkan not, QR, KaTeX) ve seçtiği raster arka plan korunur.
 */
import { describe, expect, it } from 'vitest';
import {
  countObjectsByOrigin,
  clampUserObjects,
  mergeGeneratorLayer,
  shouldRefreshGenerator,
} from '../src/services/hybridStudio/hybridSyncService';
import { buildHybridDocument } from '../src/services/hybridStudio/hybridImportService';
import {
  createEmptyDocument,
  readSnapshotObjects,
  writeSnapshotObjects,
  type HybridDocumentSchema,
  type HybridObjectSpec,
} from '../src/components/hybrid-editor/types/editor.types';
import { A4_HEIGHT, A4_WIDTH } from '../src/services/hybridStudio/layout';

const generatorObject = (id: string, text: string, signature: string): HybridObjectSpec => ({
  type: 'Textbox',
  hxId: id,
  hxKind: 'text',
  hxOrigin: 'generator',
  hxGenerator: { activityType: 'FIVE_W_ONE_H', signature },
  text,
  left: 60,
  top: 80,
  width: 200,
});

const userObject = (id: string, left = 120, top = 240): HybridObjectSpec => ({
  type: 'Rect',
  hxId: id,
  hxKind: 'rect',
  hxOrigin: 'user',
  left,
  top,
  width: 120,
  height: 60,
  fill: 'rgba(250, 204, 21, 0.4)',
});

const withObjects = (
  doc: HybridDocumentSchema,
  objects: HybridObjectSpec[]
): HybridDocumentSchema => ({
  ...doc,
  pages: doc.pages.map((page, index) =>
    index === 0
      ? { ...page, canvas: { ...page.canvas, json: writeSnapshotObjects(objects) } }
      : page
  ),
});

describe('Hibrit senkronizasyon — kaynak etiketleri', () => {
  it('kullanıcı katmanını korur, jeneratör katmanını değiştirir', () => {
    const base = createEmptyDocument('Test');
    const current = withObjects(base, [
      generatorObject('g1', 'Eski içerik', 'eski-imza'),
      userObject('u1'),
    ]);

    const generated = buildHybridDocument({
      activityType: 'FIVE_W_ONE_H',
      data: { title: 'Yeni', items: ['Yeni soru 1', 'Yeni soru 2'], instruction: 'Oku' },
      title: 'Yeni',
    });

    const { doc, stats } = mergeGeneratorLayer(current, generated.doc);
    const objects = readSnapshotObjects(doc.pages[0].canvas.json);

    expect(objects.some((object) => object.hxId === 'u1')).toBe(true);
    expect(objects.some((object) => object.hxId === 'g1')).toBe(false);
    expect(stats.keptUser).toBe(1);
    expect(stats.replacedGenerator).toBe(1);
    expect(doc.generatorSource?.signature).toBe(generated.doc.generatorSource?.signature);
    expect(doc.schemaVersion).toBe(2);

    // Kullanıcı nesnesi her zaman en üstte (z sırası sonda).
    const last = objects[objects.length - 1];
    expect(last.hxId).toBe('u1');
  });

  it('aynı üretim imzasında raster arka plan katmanını korur', () => {
    const base = createEmptyDocument('Test');
    const background: HybridObjectSpec = {
      type: 'Image',
      hxId: 'bg1',
      hxKind: 'pdf-bg',
      hxOrigin: 'generator-bg',
      src: 'data:image/png;base64,AAAA',
      left: 0,
      top: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
    };
    const generated = buildHybridDocument({
      activityType: 'X',
      data: { title: 'Yeni', items: ['A'] },
    });
    const current = {
      ...withObjects(base, [background, userObject('u2')]),
      generatorSource: generated.doc.generatorSource,
    };

    const { doc, stats } = mergeGeneratorLayer(current, generated.doc);
    const objects = readSnapshotObjects(doc.pages[0].canvas.json);
    expect(objects[0].hxId).toBe('bg1');
    expect(stats.keptBackground).toBe(1);
  });

  it('üretim imzası değişince eski raster arka planı temizler', () => {
    const base = createEmptyDocument('Test');
    const background: HybridObjectSpec = {
      type: 'Image',
      hxId: 'stale-bg',
      hxKind: 'pdf-bg',
      hxOrigin: 'generator-bg',
      src: 'data:image/png;base64,AAAA',
      left: 0,
      top: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
    };
    const generated = buildHybridDocument({
      activityType: 'X',
      data: { title: 'Yeni', items: ['Yeni soru'] },
    });
    const current: HybridDocumentSchema = {
      ...withObjects(base, [background, userObject('u3')]),
      generatorSource: {
        ...(generated.doc.generatorSource ?? {
          activityType: 'X',
          signature: '',
          strategy: 'cards' as const,
          updatedAt: new Date().toISOString(),
        }),
        signature: 'old-signature',
      },
    };

    const { doc, stats } = mergeGeneratorLayer(current, generated.doc);
    const objects = readSnapshotObjects(doc.pages[0].canvas.json);

    expect(objects.some((object) => object.hxId === 'stale-bg')).toBe(false);
    expect(objects.some((object) => object.hxId === 'u3')).toBe(true);
    expect(stats.keptBackground).toBe(0);
  });

  it('A4 dışına taşan kullanıcı nesnesini kendi boyutunu dikkate alarak sayfa içine çeker', () => {
    const { objects, clamped } = clampUserObjects([userObject('u3', -120, A4_HEIGHT + 400)]);
    expect(clamped).toBe(1);
    expect(objects[0].left).toBeGreaterThanOrEqual(8);
    expect(objects[0].top).toBeLessThanOrEqual(A4_HEIGHT - 8 - 60);

    const wideScaled: HybridObjectSpec = {
      ...userObject('u4', A4_WIDTH - 40, A4_HEIGHT - 40),
      width: 200,
      height: 100,
      scaleX: 1.5,
      scaleY: 2,
    };
    const res = clampUserObjects([wideScaled]);
    expect(res.clamped).toBe(1);
    expect(res.objects[0].left).toBe(A4_WIDTH - 8 - 300);
    expect(res.objects[0].top).toBe(A4_HEIGHT - 8 - 200);
  });

  it('imza değişimini doğru bildirir', () => {
    const base = createEmptyDocument('Test');
    const signed: HybridDocumentSchema = {
      ...base,
      schemaVersion: 2,
      generatorSource: {
        activityType: 'A',
        signature: 'aaa111',
        strategy: 'cards',
        updatedAt: new Date().toISOString(),
      },
    };
    expect(shouldRefreshGenerator(signed, 'aaa111')).toBe(false);
    expect(shouldRefreshGenerator(signed, 'bbb222')).toBe(true);
    expect(shouldRefreshGenerator(base, '')).toBe(false);
  });

  it('kaynak bazında nesne sayılarını raporlar', () => {
    const base = createEmptyDocument('Test');
    const doc = withObjects(base, [
      generatorObject('g1', 'A', 's'),
      generatorObject('g2', 'B', 's'),
      userObject('u1'),
    ]);
    const counts = countObjectsByOrigin(doc);
    expect(counts.generator).toBe(2);
    expect(counts.user).toBe(1);
    expect(counts.background).toBe(0);
  });
});
