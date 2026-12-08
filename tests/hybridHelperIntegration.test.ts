import { describe, expect, it } from 'vitest';
import { readSnapshotObjects } from '../src/components/hybrid-editor/types/editor.types';
import { buildHybridDocument } from '../src/services/hybridStudio/hybridImportService';

const pageObjects = (input: Parameters<typeof buildHybridDocument>[0]) =>
  buildHybridDocument(input).doc.pages.map((page) => readSnapshotObjects(page.canvas.json));

describe('hibrit yardımcı modül entegrasyonları', () => {
  it('normalize edilmiş sütun grafiğini MathCharts üreticisiyle çizip yinelenen etiketleri ayırır', () => {
    const pages = pageObjects({
      activityType: 'LGS_SCENARIO',
      data: {
        grafik: {
          tip: 'sutun_grafigi',
          baslik: 'Kitap sayıları',
          veri: [
            { etiket: 'Roman', deger: 12 },
            { etiket: 'Bilim', deger: -3 },
            { etiket: 'Roman', deger: 0 },
          ],
        },
      },
    });
    const objects = pages.flat();
    const axes = objects.filter((object) => object.hxKind === 'chart-axis');
    const bars = objects.filter((object) => object.hxKind === 'chart-bar');

    expect(axes).toHaveLength(2);
    expect(axes.every((object) => object.type === 'Line')).toBe(true);
    expect(bars).toHaveLength(3);
    expect(new Set(bars.map((object) => Number(object.left))).size).toBe(3);
    expect(bars.every((object) => Number(object.height) > 0)).toBe(true);
  });

  it('explicit cutouts payload reaches the cutout spec builder', () => {
    const pages = pageObjects({
      activityType: 'CUT_AND_PASTE',
      data: {
        title: 'Kartları kes',
        cutoutCaption: 'Kes ve eşleştir',
        cutouts: [
          { id: 'card-a', width: 90, height: 55, label: 'Kare' },
          { id: 'card-b', width: 90, height: 55, label: 'Üçgen' },
        ],
      },
    });
    const objects = pages.flat();

    expect(objects.filter((object) => object.hxKind === 'cutout-piece')).toHaveLength(2);
    expect(objects.filter((object) => object.hxKind === 'cutout-label')).toHaveLength(2);
  });

  it('reports invalid and page-overflowing cutout data instead of hiding it', () => {
    const invalid = buildHybridDocument({
      activityType: 'CUT_AND_PASTE',
      data: { cutouts: [{ id: 'duplicate', width: 40, height: 40 }, { id: 'duplicate', width: 40, height: 40 }] },
    });
    const overflow = buildHybridDocument({
      activityType: 'CUT_AND_PASTE',
      data: { cutouts: [{ id: 'too-wide', width: 5000, height: 40 }] },
    });

    expect(invalid.notes.join(' ')).toContain('geçersiz veya yinelenen');
    expect(overflow.notes.join(' ')).toContain('üretilemedi');
  });

  it('uses nested cutouts when the outer wrapper has an empty cutouts list', () => {
    const pages = pageObjects({
      activityType: 'CUT_AND_PASTE',
      data: {
        cutouts: [],
        content: { cutouts: [{ id: 'nested', width: 70, height: 45, label: 'İçerik' }] },
      },
    });

    expect(pages.flat().filter((object) => object.hxKind === 'cutout-piece')).toHaveLength(1);
  });

  it('saved MAT_SINAV wrapper converts actual questions without exposing answers', () => {
    const pages = pageObjects({
      activityType: 'MAT_SINAV',
      data: [
        {
          activityType: 'MAT_SINAV',
          data: [
            {
              id: 'exam-1',
              baslik: 'Oran Sınavı',
              sinif: 8,
              secilenKazanimlar: ['M.8.1.2.1'],
              sorular: [
                {
                  id: 'question-1',
                  puan: 10,
                  tahminiSure: 60,
                  tip: 'coktan_secmeli',
                  zorluk: 'Kolay',
                  soruMetni: 'Bir sınıfta 12 kız ve 8 erkek öğrenci vardır. Kızların oranı kaçtır?',
                  dogruCevap: 'A',
                  kazanimKodu: 'M.8.1.2.1',
                  secenekler: { A: '3/5', B: '2/5', C: '1/2', D: '2/3' },
                  cozum_anahtari: '12 / 20 = 3 / 5',
                  gercek_yasam_baglantisi: 'Sınıf mevcudu',
                },
                {
                  id: 'question-2',
                  puan: 10,
                  tahminiSure: 60,
                  tip: 'acik_uclu',
                  zorluk: 'Orta',
                  soruMetni: 'Bir ürünün fiyatı 40 liradır. Yüzde 25 indirimli fiyatını bulunuz.',
                  dogruCevap: '30',
                  kazanimKodu: 'M.8.1.2.2',
                  secenekler: undefined,
                  cozum_anahtari: '40 × 0,75 = 30',
                  gercek_yasam_baglantisi: 'Alışveriş',
                },
              ],
              toplamPuan: 20,
              tahminiSure: 120,
              olusturmaTarihi: '2026-12-08T00:00:00.000Z',
              olusturanKullanici: 'teacher-1',
              cevapAnahtari: { sorular: [] },
            },
          ],
          instruction: 'Problemleri dikkatlice çözünüz.',
        },
      ],
    });
    const objects = pages.flat();
    const serialized = JSON.stringify(objects);
    const visibleText = objects
      .map((object) => (typeof object.text === 'string' ? object.text : ''))
      .join(' ');

    expect(pages).toHaveLength(2);
    expect(visibleText).toContain('12 kız ve 8 erkek');
    expect(visibleText).toContain('3/5');
    expect(visibleText).toContain('Yüzde 25 indirimli fiyatını bulunuz');
    expect(serialized).not.toContain('dogruCevap');
    expect(serialized).not.toContain('cozum_anahtari');
    expect(serialized).not.toContain('12 / 20 = 3 / 5');
    expect(serialized).not.toContain('40 × 0,75 = 30');
  });
});
