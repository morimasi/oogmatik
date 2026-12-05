/**
 * Belge şema geçişi — v1 → v2 geriye uyumluluk.
 *
 * Etkinlik başına taslak yuvası geri yüklenirken `parseHybridDocumentJson`
 * v2 belgeleri kabul etmeli ve `generatorSource` imzasını korumalıdır; aksi
 * hâlde stüdyo her açılışta jeneratör katmanını gereksiz yere tazeler.
 */
import { describe, expect, it } from 'vitest';
import { buildHybridDocument } from '../src/services/hybridStudio/hybridImportService';
import { parseHybridDocumentJson } from '../src/components/hybrid-editor/utils/exportEngine';
import { readSnapshotObjects } from '../src/components/hybrid-editor/types/editor.types';

describe('Hibrit belge şema geçişi', () => {
  it('v2 belgeyi generatorSource ile birlikte geri okur', () => {
    const built = buildHybridDocument({
      activityType: 'FIVE_W_ONE_H',
      data: { title: 'Metin', items: ['Soru 1'] },
      title: 'Metin',
    });

    const parsed = parseHybridDocumentJson(JSON.stringify(built.doc));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.doc.schemaVersion).toBe(2);
    expect(parsed.doc.generatorSource?.activityType).toBe('FIVE_W_ONE_H');
    expect(parsed.doc.generatorSource?.signature).toBe(built.signature);
    expect(parsed.doc.pages).toHaveLength(built.doc.pages.length);

    const objects = readSnapshotObjects(parsed.doc.pages[0].canvas.json);
    expect(objects.length).toBeGreaterThan(0);
    expect(objects[0].hxOrigin).toBe('generator');
  });

  it('v1 belgeyi kabul eder (eski taslaklar açılmaya devam eder)', () => {
    const legacy = {
      schemaVersion: 1,
      id: 'doc_legacy',
      title: 'Eski Belge',
      mode: 'document',
      activePageId: 'page_1',
      pages: [
        {
          id: 'page_1',
          name: 'Sayfa 1',
          margins: { top: 64, right: 56, bottom: 64, left: 56 },
          doc: null,
          canvas: { json: JSON.stringify({ version: '6.0.0', objects: [] }), width: 794, height: 1123, zoom: 1 },
        },
      ],
      whiteboard: {
        canvas: { json: JSON.stringify({ version: '6.0.0', objects: [] }), width: 3000, height: 2000, zoom: 1 },
      },
      vectorStyle: {},
      updatedAt: new Date().toISOString(),
    };

    const parsed = parseHybridDocumentJson(JSON.stringify(legacy));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.doc.schemaVersion).toBe(1);
    expect(parsed.doc.generatorSource).toBeUndefined();
  });
});
