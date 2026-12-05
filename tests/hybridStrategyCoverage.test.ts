/**
 * Strateji kapsamı — Kural #0.
 *
 * Uygulamadaki her `ActivityType` değeri için hibrit dönüşüm en az bir
 * düzenlenebilir nesne üretmek zorundadır. AI/offline jeneratör ne döndürürse
 * döndürsün boş beyaz sayfa oluşmaz.
 */
import { describe, expect, it } from 'vitest';
import { ActivityType } from '../src/types/activity';
import { buildHybridDocument } from '../src/services/hybridStudio/hybridImportService';
import { resolveStrategy } from '../src/services/hybridStudio/strategyRegistry';
import { readSnapshotObjects } from '../src/components/hybrid-editor/types/editor.types';

const genericPayload = {
  title: 'Kapsam Denemesi',
  instruction: 'Yönerge metni.',
  content: { paragraphs: ['Kısa bir metin.'] },
  items: ['Birinci madde', 'İkinci madde'],
  grid: [
    ['A', 'B'],
    ['C', 'D'],
  ],
};

describe('Dönüşüm stratejisi kapsamı', () => {
  it('her ActivityType için en az bir düzenlenebilir nesne üretir', () => {
    const failures: string[] = [];
    Object.values(ActivityType).forEach((type) => {
      const result = buildHybridDocument({
        activityType: type,
        data: genericPayload,
        title: 'Kapsam Denemesi',
      });
      const objects = readSnapshotObjects(result.doc.pages[0].canvas.json);
      if (objects.length === 0 || result.doc.pages.length === 0) failures.push(type);
    });
    expect(failures).toEqual([]);
  });

  it('veri hiç yoksa bile boş sayfa üretmez', () => {
    const failures: string[] = [];
    Object.values(ActivityType).forEach((type) => {
      const result = buildHybridDocument({ activityType: type, data: null, title: 'Boş' });
      if (result.objects === 0) failures.push(type);
      if (result.doc.pages.length === 0) failures.push(`${type} (sayfa)`);
    });
    expect(failures).toEqual([]);
  });

  it('veri şekline göre doğru stratejiyi seçer', () => {
    expect(
      resolveStrategy('FIVE_W_ONE_H', { items: ['Soru 1'], title: 'Metin' }).strategy
    ).toBe('cards');

    expect(
      resolveStrategy('FUTOSHIKI', { puzzles: [{ size: 2, grid: [[1, 0], [0, 2]] }] }).strategy
    ).toBe('grid');

    expect(resolveStrategy('STORY_COMPREHENSION', { title: 'Hikâye' }).strategy).toBe('text');

    expect(
      resolveStrategy('INFOGRAPHIC_CONCEPT_MAP', {
        grafik: { tip: 'sutun_grafigi', veri: [{ etiket: 'A', deger: 3 }] },
      }).strategy
    ).toBe('svg');
  });

  it('her etkinlik belgesi jeneratör imzası taşır', () => {
    const sample = buildHybridDocument({
      activityType: ActivityType.FUTOSHIKI,
      data: genericPayload,
    });
    expect(sample.signature.length).toBeGreaterThan(0);
    expect(sample.doc.generatorSource?.signature).toBe(sample.signature);
    sample.doc.pages.forEach((page) => {
      readSnapshotObjects(page.canvas.json).forEach((object) => {
        expect(object.hxGenerator?.signature).toBe(sample.signature);
      });
    });
  });
});
