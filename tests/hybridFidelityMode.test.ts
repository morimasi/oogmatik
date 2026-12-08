/**
 * Birebir görünüm (fidelity) modu.
 *
 * Hibrit stüdyo varsayılan olarak etkinliğin **kendi React bileşenleriyle**
 * çizilmiş sayfalarını raster arka plan olarak basar; böylece saat, harita,
 * grafik gibi alan adına özgü bileşenler eksik görünmez. Bu testler belge
 * iskeletinin ve katman temizleme yardımcılarının doğru çalıştığını doğrular.
 */
import { describe, expect, it } from 'vitest';
import {
  attachBackgroundSpecs,
  buildHybridDocument,
  detachBackgroundSpecs,
  stripGeneratorObjects,
} from '../src/services/hybridStudio/hybridImportService';
import {
  readSnapshotObjects,
  writeSnapshotObjects,
  type HybridDocumentSchema,
  type HybridObjectSpec,
} from '../src/components/hybrid-editor/types/editor.types';
import { measureTextWidth } from '../src/services/hybridStudio/layout';
import {
  registerLexendFontBuffer,
  resetVectorAssetRegistry,
  getLexendFont,
} from '../src/services/hybridStudio/vectorAssetRegistry';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const userObject: HybridObjectSpec = {
  type: 'Rect',
  hxId: 'u1',
  hxKind: 'highlight',
  hxOrigin: 'user',
  left: 10,
  top: 10,
  width: 40,
  height: 20,
  fill: '#FDE68A',
};

const generatorObject: HybridObjectSpec = {
  type: 'Textbox',
  hxId: 'g1',
  hxKind: 'paragraph',
  hxOrigin: 'generator',
  text: 'Jeneratör',
};

const backgroundObject: HybridObjectSpec = {
  type: 'Image',
  hxId: 'bg1',
  hxKind: 'pdf-bg',
  hxOrigin: 'generator-bg',
  src: 'data:image/jpeg;base64,AAAA',
  left: 0,
  top: 0,
  width: 794,
  height: 1123,
};

const docWith = (objects: HybridObjectSpec[], pages = 2): HybridDocumentSchema => ({
  schemaVersion: 2,
  id: 'doc_test',
  title: 'Test',
  mode: 'document',
  activePageId: 'p1',
  pages: Array.from({ length: pages }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Sayfa ${index + 1}`,
    margins: { top: 64, right: 56, bottom: 64, left: 56 },
    doc: null,
    canvas: {
      json: writeSnapshotObjects(objects),
      width: 794,
      height: 1123,
      zoom: 1,
    },
  })),
  whiteboard: {
    canvas: { json: '{"version":"6.0.0","objects":[]}', width: 1600, height: 900, zoom: 1 },
    background: 'dots',
  },
  vectorStyle: {
    stroke: '#0F172A',
    fill: '#FFFFFF',
    strokeWidth: 2,
    opacity: 1,
    fontSize: 16,
    fontFamily: 'Lexend, sans-serif',
    textColor: '#0F172A',
  },
  updatedAt: new Date().toISOString(),
});

describe('birebir görünüm modu', () => {
  it('jeneratör içeriği üretmeden her girdi sayfası için boş A4 sayfası açar', () => {
    const result = buildHybridDocument({
      activityType: 'CLOCK_READING',
      data: [{ title: 'Saatler', items: [{ text: '09:15' }, { text: '14:30' }] }, { title: '2. Sayfa' }],
      settings: { vectorLayer: false },
    });
    expect(result.strategy).toBe('raster');
    expect(result.doc.generatorSource?.strategy).toBe('raster');
    expect(result.pages).toBe(2);
    expect(result.objects).toBe(0);
    result.doc.pages.forEach((page) => {
      expect(readSnapshotObjects(page.canvas.json)).toHaveLength(0);
      expect(page.canvas.width).toBe(794);
      expect(page.canvas.height).toBe(1123);
    });
  });

  it('raster arka planı en alt katmana ekler ve kullanıcı katmanını korur', () => {
    const doc = docWith([userObject]);
    const next = attachBackgroundSpecs(doc, [backgroundObject]);
    const objects = readSnapshotObjects(next.pages[0].canvas.json);
    expect(objects[0].hxOrigin).toBe('generator-bg');
    expect(objects.some((object) => object.hxId === 'u1')).toBe(true);
    // Arka plan seçilemez olmalı: tıklama engellenir.
    expect(objects[0].selectable).toBe(false);
    expect(objects[0].evented).toBe(false);
  });

  it('vektör moduna geçerken yalnız arka planı, birebir moda geçerken yalnız jeneratörü temizler', () => {
    const doc = docWith([backgroundObject, generatorObject, userObject]);
    const vectorDoc = detachBackgroundSpecs(doc);
    const vectorObjects = readSnapshotObjects(vectorDoc.pages[0].canvas.json);
    expect(vectorObjects.some((object) => object.hxOrigin === 'generator-bg')).toBe(false);
    expect(vectorObjects.some((object) => object.hxOrigin === 'generator')).toBe(true);
    expect(vectorObjects.some((object) => object.hxOrigin === 'user')).toBe(true);

    const fidelityDoc = stripGeneratorObjects(doc);
    const fidelityObjects = readSnapshotObjects(fidelityDoc.pages[0].canvas.json);
    expect(fidelityObjects.some((object) => object.hxOrigin === 'generator')).toBe(false);
    expect(fidelityObjects.some((object) => object.hxOrigin === 'generator-bg')).toBe(true);
    expect(fidelityObjects.some((object) => object.hxOrigin === 'user')).toBe(true);
  });

  it('metin ölçümü Lexend yüklüyken gerçek glif genişliğini kullanır', () => {
    resetVectorAssetRegistry();
    const estimate = measureTextWidth('çğıöşü çalışma', 14);
    expect(estimate).toBeCloseTo('çğıöşü çalışma'.length * 14 * 0.54, 5);

    const buffer = readFileSync(resolve(process.cwd(), 'public/fonts/Lexend-Regular.ttf'));
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;
    registerLexendFontBuffer(arrayBuffer);
    expect(getLexendFont()).not.toBeNull();
    const measured = measureTextWidth('çğıöşü çalışma', 14);
    expect(measured).toBeGreaterThan(0);
    expect(Math.abs(measured - estimate)).toBeGreaterThan(0.5);
  });
});
