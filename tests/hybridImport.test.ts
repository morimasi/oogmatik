/**
 * Hibrit Belge & Vektör Stüdyosu — global etkinlik içe aktarma.
 *
 * Kapsam:
 *  1. 5N1K benzeri etkinlik verisi düzenlenebilir Fabric katmanına dönüşür.
 *  2. Her nesne `hxOrigin: 'generator'` + jeneratör imzası taşır.
 *  3. Öğrenci nüshasına cevap sızmaz (answer / correctAnswer hiç okunmaz).
 *  4. Hiçbir etkinlik boş sayfa üretmez (Kural #0).
 *  5. A4 sınırları ve sayfa bütünlüğü korunur.
 */
import { describe, expect, it } from 'vitest';
import {
  attachBackgroundSpecs,
  buildHybridDocument,
  toPageList,
} from '../src/services/hybridStudio/hybridImportService';
import { readSnapshotObjects } from '../src/components/hybrid-editor/types/editor.types';
import { A4_HEIGHT, A4_WIDTH } from '../src/services/hybridStudio/layout';

const fiveWOneH = {
  title: 'Kayıp Şemsiye',
  instruction: 'Metni okuyup soruları yanıtlayın.',
  content: { paragraphs: ['Ali okula giderken şemsiyesini kaybetti. Eve dönerken yağmur başladı.'] },
  questions: [
    {
      id: 'q1',
      questionText: 'Ali ne kaybetti?',
      answerType: 'multiple_choice',
      options: ['Şemsiye', 'Çanta', 'Kalem'],
      answer: 'SEMSİYE_GİZLİ_CEVAP',
    },
    {
      id: 'q2',
      questionText: 'Ali nereye gidiyordu?',
      answerType: 'open_ended',
      answer: 'OKULA_GİZLİ_CEVAP',
    },
  ],
  pedagogicalNote: 'Sıralı düşünme ve ayrıntı yakalama desteklenir.',
};

describe('Hibrit içe aktarma — buildHybridDocument', () => {
  it('etkinlik verisini düzenlenebilir jeneratör katmanına çevirir', () => {
    const result = buildHybridDocument({
      activityType: 'FIVE_W_ONE_H',
      data: fiveWOneH,
      title: 'Kayıp Şemsiye',
    });

    expect(result.pages).toBeGreaterThan(0);
    expect(result.objects).toBeGreaterThan(3);
    expect(result.doc.schemaVersion).toBe(2);
    expect(result.doc.generatorSource?.signature).toBe(result.signature);
    expect(result.strategies[0]).toBe('cards');

    const objects = readSnapshotObjects(result.doc.pages[0].canvas.json);
    expect(objects.length).toBeGreaterThan(0);
    objects.forEach((object) => {
      expect(object.hxOrigin).toBe('generator');
      expect(object.hxGenerator?.signature).toBe(result.signature);
      expect(object.hxGenerator?.activityType).toBe('FIVE_W_ONE_H');
      expect(typeof object.hxId).toBe('string');
    });
  });

  it('paragraf metnini tuvale taşır', () => {
    const result = buildHybridDocument({ activityType: 'FIVE_W_ONE_H', data: fiveWOneH });
    const texts = readSnapshotObjects(result.doc.pages[0].canvas.json)
      .map((object) => (typeof object.text === 'string' ? object.text : ''))
      .join(' ');
    expect(texts).toContain('şemsiyesini kaybetti');
  });

  it('öğrenci nüshasına cevap sızdırmaz', () => {
    const result = buildHybridDocument({ activityType: 'FIVE_W_ONE_H', data: fiveWOneH });
    const allText = result.doc.pages
      .flatMap((page) => readSnapshotObjects(page.canvas.json))
      .map((object) => (typeof object.text === 'string' ? object.text : ''))
      .join(' ');

    expect(allText).not.toContain('GİZLİ_CEVAP');
    expect(allText).toContain('Ali ne kaybetti?');
    // Şıklar öğrenciye görünür.
    expect(allText).toContain('Çanta');
  });

  it('hiçbir etkinlik boş sayfa üretmez', () => {
    const empty = buildHybridDocument({ activityType: 'FUTOSHIKI', data: {}, title: 'Boş Etkinlik' });
    expect(empty.pages).toBeGreaterThan(0);
    expect(empty.objects).toBeGreaterThan(0);
    expect(empty.doc.pages[0].canvas.json).toContain('objects');
  });

  it('nesneler A4 sınırları içinde kalır', () => {
    const result = buildHybridDocument({ activityType: 'FIVE_W_ONE_H', data: fiveWOneH });
    result.doc.pages.forEach((page) => {
      const objects = readSnapshotObjects(page.canvas.json);
      objects.forEach((object) => {
        const left = typeof object.left === 'number' ? object.left : 0;
        const top = typeof object.top === 'number' ? object.top : 0;
        expect(left).toBeGreaterThanOrEqual(-4);
        expect(left).toBeLessThan(A4_WIDTH);
        expect(top).toBeGreaterThanOrEqual(-4);
        expect(top).toBeLessThan(A4_HEIGHT);
      });
    });
  });

  it('çok sayfalı etkinlik verisini sayfa sayfa aktarır', () => {
    const pages = toPageList([
      { title: 'Birinci', items: ['A', 'B'] },
      { title: 'İkinci', items: ['C', 'D'] },
    ]);
    expect(pages).toHaveLength(2);

    const result = buildHybridDocument({ activityType: 'SHORT_ANSWER', data: pages });
    expect(result.doc.pages.length).toBeGreaterThanOrEqual(2);
    expect(result.sheets).toBe(2);
  });

  it('modern blok katmanını (layoutArchitecture.blocks) dönüştürür', () => {
    const blockPage = {
      title: 'Blok Katmanı',
      layoutArchitecture: {
        cols: 1,
        gap: 16,
        blocks: [
          { id: 'b1', type: 'header', content: { title: 'Okuma Çalışması', instruction: 'Yönergeyi izleyin.' } },
          { id: 'b2', type: 'text', content: { text: 'Kısa bir açıklama paragrafı.' } },
          { id: 'b3', type: 'grid', content: { cells: ['A', 'B', 'C', 'D'], cols: 2 } },
          { id: 'b4', type: 'table', content: { headers: ['Sol', 'Sağ'], rows: [['Elma', 'Meyve'], ['Havuç', 'Sebze']] } },
          { id: 'b5', type: 'question', content: { text: 'Hangisi meyvedir?', options: ['Elma', 'Havuç'] } },
          { id: 'b6', type: 'match_columns', content: { left: ['Kedi', 'Köpek'], right: ['Miyav', 'Hav'] } },
          { id: 'b7', type: 'categorical_sorting', content: { categories: [{ title: 'Meyve', items: ['Elma'] }, { title: 'Sebze', items: ['Havuç'] }] } },
          { id: 'b8', type: 'dual_column', content: { left: ['1'], right: ['2'] } },
        ],
      },
    };
    const result = buildHybridDocument({ activityType: 'SHORT_ANSWER', data: blockPage });
    const objects = readSnapshotObjects(result.doc.pages[0].canvas.json);
    expect(objects.length).toBeGreaterThan(10);
    expect(objects.filter((object) => object.hxKind === 'grid-cell')).toHaveLength(4);
    expect(objects.filter((object) => object.hxKind === 'table-cell').length).toBeGreaterThan(4);
    const texts = objects
      .map((object) => (typeof object.text === 'string' ? object.text : ''))
      .join(' ');
    // Sayfa başlığı önceliklidir; blok başlığı yalnız sayfa başlığı yoksa kullanılır.
    expect(texts).toContain('Blok Katmanı');
    expect(texts).toContain('Yönergeyi izleyin.');
    expect(texts).toContain('Kısa bir açıklama paragrafı.');
    expect(texts).toContain('Hangisi meyvedir?');
  });

  it('raster arka planı en alt katmana yerleştirir', () => {
    const result = buildHybridDocument({ activityType: 'FIVE_W_ONE_H', data: fiveWOneH });
    const background = {
      type: 'Image',
      hxId: 'bg_1',
      hxKind: 'pdf-bg',
      hxOrigin: 'generator-bg' as const,
      src: 'data:image/png;base64,AAAA',
      left: 0,
      top: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
    };
    const withBackground = attachBackgroundSpecs(result.doc, [background]);
    const objects = readSnapshotObjects(withBackground.pages[0].canvas.json);
    expect(objects[0].hxOrigin).toBe('generator-bg');
    expect(objects.filter((object) => object.hxOrigin === 'generator').length).toBeGreaterThan(0);
  });
});
