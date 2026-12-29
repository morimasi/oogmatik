import { describe, expect, it } from 'vitest';
import {
  computeAlignDeltas,
  hasRichTextContent,
} from '../src/components/hybrid-editor/utils/objectAlignment';
import {
  buildExportPlan,
  decidePageExportMode,
} from '../src/services/hybridStudio/vectorExportPlan';
import { HYBRID_TEMPLATES } from '../src/components/hybrid-editor/utils/documentTemplates';
import { VECTOR_STAMPS } from '../src/components/hybrid-editor/utils/vectorStamps';
import {
  documentToMarkdown,
  jsonContentToMarkdown,
} from '../src/components/hybrid-editor/utils/markdownExport';
import { createEmptyDocument } from '../src/components/hybrid-editor/types/editor.types';
import type { HybridObjectSpec } from '../src/components/hybrid-editor/types/editor.types';

const pageBounds = { left: 0, top: 0, width: 794, height: 1123 };

describe('computeAlignDeltas', () => {
  it('boş listede boş dizi döner', () => {
    expect(computeAlignDeltas([], 'left', pageBounds)).toEqual([]);
  });

  it('tek nesneyi sayfa sınırlarına göre hizalar', () => {
    const box = { left: 100, top: 200, width: 100, height: 50 };

    expect(computeAlignDeltas([box], 'left', pageBounds)).toEqual([{ dx: -100, dy: 0 }]);
    expect(computeAlignDeltas([box], 'right', pageBounds)).toEqual([{ dx: 594, dy: 0 }]);
    expect(computeAlignDeltas([box], 'center-h', pageBounds)).toEqual([{ dx: 247, dy: 0 }]);
    expect(computeAlignDeltas([box], 'top', pageBounds)).toEqual([{ dx: 0, dy: -200 }]);
    expect(computeAlignDeltas([box], 'bottom', pageBounds)).toEqual([{ dx: 0, dy: 873 }]);
    expect(computeAlignDeltas([box], 'center-v', pageBounds)).toEqual([{ dx: 0, dy: 336.5 }]);
  });

  it('çoklu seçimde nesneleri ortak sınıra göre hizalar', () => {
    const boxes = [
      { left: 50, top: 100, width: 100, height: 40 },
      { left: 200, top: 300, width: 60, height: 80 },
    ];

    expect(computeAlignDeltas(boxes, 'left', pageBounds)).toEqual([
      { dx: 0, dy: 0 },
      { dx: -150, dy: 0 },
    ]);
    expect(computeAlignDeltas(boxes, 'right', pageBounds)).toEqual([
      { dx: 110, dy: 0 },
      { dx: 0, dy: 0 },
    ]);
    expect(computeAlignDeltas(boxes, 'top', pageBounds)).toEqual([
      { dx: 0, dy: 0 },
      { dx: 0, dy: -200 },
    ]);
    expect(computeAlignDeltas(boxes, 'bottom', pageBounds)).toEqual([
      { dx: 0, dy: 240 },
      { dx: 0, dy: 0 },
    ]);
  });

  it('yatay dağıtmada 3+ nesnenin aralıklarını eşitler', () => {
    const boxes = [
      { left: 0, top: 0, width: 20, height: 20 },
      { left: 30, top: 0, width: 20, height: 20 },
      { left: 100, top: 0, width: 20, height: 20 },
    ];
    // Total span: 0..120 (120px), total width: 60px, gap: 30px
    // Expected lefts: 0, 50, 100
    const deltas = computeAlignDeltas(boxes, 'distribute-h', pageBounds);
    expect(deltas).toEqual([
      { dx: 0, dy: 0 },
      { dx: 20, dy: 0 },
      { dx: 0, dy: 0 },
    ]);
  });

  it('dikey dağıtmada 3+ nesnenin aralıklarını eşitler', () => {
    const boxes = [
      { left: 0, top: 10, width: 20, height: 20 },
      { left: 0, top: 35, width: 20, height: 20 },
      { left: 0, top: 110, width: 20, height: 20 },
    ];
    // Total span: 10..130 (120px), total height: 60px, gap: 30px
    // Expected tops: 10, 60, 110
    const deltas = computeAlignDeltas(boxes, 'distribute-v', pageBounds);
    expect(deltas).toEqual([
      { dx: 0, dy: 0 },
      { dx: 0, dy: 25 },
      { dx: 0, dy: 0 },
    ]);
  });

  it('3 nesneden azsa dağıtma işleminde delta üretmez', () => {
    const boxes = [
      { left: 10, top: 10, width: 20, height: 20 },
      { left: 80, top: 80, width: 20, height: 20 },
    ];
    expect(computeAlignDeltas(boxes, 'distribute-h', pageBounds)).toEqual([
      { dx: 0, dy: 0 },
      { dx: 0, dy: 0 },
    ]);
    expect(computeAlignDeltas(boxes, 'distribute-v', pageBounds)).toEqual([
      { dx: 0, dy: 0 },
      { dx: 0, dy: 0 },
    ]);
  });
});

describe('hasRichTextContent', () => {
  it('boş veya sadece boşluk içeren belgelerde false döner', () => {
    expect(hasRichTextContent(null)).toBe(false);
    expect(hasRichTextContent(undefined)).toBe(false);
    expect(hasRichTextContent({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe(false);
    expect(
      hasRichTextContent({
        type: 'doc',
        content: [{ type: 'paragraph', content: [{ type: 'text', text: '   ' }] }],
      })
    ).toBe(false);
  });

  it('metin, başlık, tablo veya görsel içeren belgelerde true döner', () => {
    expect(
      hasRichTextContent({
        type: 'doc',
        content: [{ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Başlık' }] }],
      })
    ).toBe(true);
    expect(
      hasRichTextContent({
        type: 'doc',
        content: [{ type: 'table', content: [] }],
      })
    ).toBe(true);
    expect(
      hasRichTextContent({
        type: 'doc',
        content: [{ type: 'image', attrs: { src: 'data:image/png;base64,abc' } }],
      })
    ).toBe(true);
  });
});

describe('decidePageExportMode (PDF metin/desen koruması)', () => {
  const vectorObject: HybridObjectSpec = {
    type: 'rect',
    hxId: 'r1',
    hxKind: 'rect',
    hxOrigin: 'user',
  };

  it('saf vektör sayfası vector modunda dışa aktarır', () => {
    expect(decidePageExportMode([vectorObject])).toBe('vector');
    expect(
      decidePageExportMode([vectorObject], { hasRichText: false, hasBackgroundPattern: false })
    ).toBe('vector');
  });

  it('Tiptap zengin metin veya kağıt deseni varsa raster moduna geçirir', () => {
    expect(decidePageExportMode([vectorObject], { hasRichText: true })).toBe('raster');
    expect(decidePageExportMode([vectorObject], { hasBackgroundPattern: true })).toBe('raster');

    const plan = buildExportPlan([
      { objects: [vectorObject], svg: '<svg/>', captureRaster: async () => null, hasRichText: true },
      { objects: [vectorObject], svg: '<svg/>', captureRaster: async () => null },
    ]);
    expect(plan.map((entry) => entry.mode)).toEqual(['raster', 'vector']);
  });
});

describe('HYBRID_TEMPLATES ve VECTOR_STAMPS bütünlüğü', () => {
  it('tüm hazır şablonlar benzersiz kimliğe ve geçerli belge yapısına sahiptir', () => {
    expect(HYBRID_TEMPLATES.length).toBeGreaterThanOrEqual(8);
    const ids = HYBRID_TEMPLATES.map((tpl) => tpl.id);
    expect(new Set(ids).size).toBe(ids.length);

    HYBRID_TEMPLATES.forEach((tpl) => {
      const built = tpl.build();
      expect(built.title.length).toBeGreaterThan(0);
      expect(built.pages.length).toBeGreaterThanOrEqual(1);
      expect(built.activePageId).toBe(built.pages[0].id);
      if (tpl.mode === 'document') {
        expect(hasRichTextContent(built.pages[0].doc)).toBe(true);
      }
    });
  });

  it('tüm vektör damgaları benzersiz kimliğe ve geçerli SVG içeriğine sahiptir', () => {
    expect(VECTOR_STAMPS.length).toBeGreaterThanOrEqual(18);
    const ids = VECTOR_STAMPS.map((stamp) => stamp.id);
    expect(new Set(ids).size).toBe(ids.length);

    VECTOR_STAMPS.forEach((stamp) => {
      expect(stamp.svg).toContain('<svg');
      expect(stamp.svg).toContain('</svg>');
      expect(stamp.label.trim().length).toBeGreaterThan(0);
    });
  });
});

describe('markdownExport', () => {
  it('başlık, vurgu, liste, alıntı ve tabloyu temiz Markdown formatına çevirir', () => {
    const md = jsonContentToMarkdown({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Ders Özeti' }] },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Bu ' },
            { type: 'text', text: 'önemli', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' bir not.' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bir' }] }] },
            { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'İki' }] }] },
          ],
        },
        {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Soru' }] }] },
                { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Cevap' }] }] },
              ],
            },
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '2+2' }] }] },
                { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '4' }] }] },
              ],
            },
          ],
        },
      ],
    });

    expect(md).toContain('## Ders Özeti');
    expect(md).toContain('Bu **önemli** bir not.');
    expect(md).toContain('- Bir\n- İki');
    expect(md).toContain('| Soru | Cevap |');
    expect(md).toContain('| --- | --- |');
    expect(md).toContain('| 2+2 | 4 |');
  });

  it('belge başlığı ile tam Markdown çıktısı üretir', () => {
    const doc = createEmptyDocument('Okuma Çalışması');
    doc.pages[0].doc = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Merhaba dünya' }] }],
    };
    const out = documentToMarkdown(doc);
    expect(out).toContain('# Okuma Çalışması');
    expect(out).toContain('Merhaba dünya');
  });
});
