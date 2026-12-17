/**
 * Ortak Izgara / Matris Üreticisi — hücre modeli.
 *
 * Fabric tuvali jsdom'da çalışmadığı için dönüştürücüler saf JSON üretir ve
 * burada JSON üzerinden doğrulanır: hücre sayısı, etiketler, kimlik tekilliği
 * ve A4 genişliğine sığma.
 */
import { describe, expect, it } from 'vitest';
import { normalizeSheet } from '../src/services/hybridStudio/normalizeWorksheet';
import { resolveStrategy } from '../src/services/hybridStudio/strategyRegistry';
import { buildGridSpecs } from '../src/services/hybridStudio/strategies/buildFabricGrid';
import { PageFlow, A4_WIDTH } from '../src/services/hybridStudio/layout';
import { readSnapshotObjects, type HybridGeneratorMeta } from '../src/components/hybrid-editor/types/editor.types';
import { buildHybridDocument } from '../src/services/hybridStudio/hybridImportService';

const meta: HybridGeneratorMeta = { activityType: 'FUTOSHIKI', signature: 'abcd1234efgh' };

const futoshiki = {
  title: 'Futoshiki',
  instruction: 'Boşlukları 1–4 arası rakamlarla doldurun.',
  puzzles: [
    {
      size: 4,
      grid: [
        [1, 0, 0, 0],
        [0, 2, 0, 0],
        [0, 0, 3, 0],
        [0, 0, 0, 4],
      ],
    },
  ],
};

describe('Izgara dönüştürücü', () => {
  it('bulmaca ızgarasını satır/sütun ve hücrelere ayırır', () => {
    const sheet = normalizeSheet(futoshiki);
    expect(sheet.grids).toHaveLength(1);
    expect(sheet.grids[0].rows).toBe(4);
    expect(sheet.grids[0].cols).toBe(4);
    expect(sheet.grids[0].cells).toHaveLength(16);
    expect(sheet.grids[0].cells[0]).toEqual({ value: '1', given: true });
    expect(sheet.grids[0].cells[1]).toEqual({ value: '', blank: true });
  });

  it('ızgarayı grid stratejisine yönlendirir', () => {
    const resolved = resolveStrategy('FUTOSHIKI', futoshiki);
    expect(resolved.strategy).toBe('grid');
  });

  it('her hücre için ayrı Rect + metin nesnesi üretir', () => {
    const flow = new PageFlow(meta);
    buildGridSpecs(flow, {
      rows: 4,
      cols: 4,
      cells: Array.from({ length: 16 }, (_, index) => ({
        value: index % 5 === 0 ? String(index) : '',
        given: index % 5 === 0,
      })),
    });

    const objects = flow.pages.flat();
    const cells = objects.filter((object) => object.hxKind === 'grid-cell');
    expect(cells).toHaveLength(16);

    const ids = new Set(objects.map((object) => object.hxId));
    expect(ids.size).toBe(objects.length);

    objects.forEach((object) => {
      expect(object.hxOrigin).toBe('generator');
      expect(object.hxGenerator?.signature).toBe(meta.signature);
    });
  });

  it('ızgara A4 içerik genişliğini aşmaz', () => {
    const flow = new PageFlow(meta);
    buildGridSpecs(flow, {
      rows: 12,
      cols: 12,
      cells: Array.from({ length: 144 }, () => ({ value: '', blank: true })),
    });
    const cells = flow.pages.flat().filter((object) => object.hxKind === 'grid-cell');
    cells.forEach((cell) => {
      const left = typeof cell.left === 'number' ? cell.left : 0;
      const width = typeof cell.width === 'number' ? cell.width : 0;
      expect(left + width).toBeLessThanOrEqual(A4_WIDTH);
    });
  });

  it('kelime avı matrisini de ızgara olarak aktarır', () => {
    const result = buildHybridDocument({
      activityType: 'WORD_SEARCH',
      data: {
        title: 'Kelime Avı',
        grid: [
          ['K', 'A', 'T'],
          ['E', 'V', 'İ'],
        ],
      },
    });
    const objects = readSnapshotObjects(result.doc.pages[0].canvas.json);
    const cells = objects.filter((object) => object.hxKind === 'grid-cell');
    expect(cells).toHaveLength(6);
    expect(result.strategies[0]).toBe('grid');
  });

  it('boş hücrelerde metin nesnesi üretmez, dolu hücrelerde üretir', () => {
    const flow = new PageFlow(meta);
    buildGridSpecs(flow, {
      rows: 2,
      cols: 2,
      cells: [{ value: '7', given: true }, { value: '', blank: true }, { value: '', blank: true }, { value: '', blank: true }],
    });
    const objects = flow.pages.flat();
    expect(objects.filter((object) => object.hxKind === 'grid-value')).toHaveLength(1);
  });
});
