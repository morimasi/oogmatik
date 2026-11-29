/**
 * A4 Tasarımcısı — canlı veri hattı regresyon testleri.
 *
 * Kapsam:
 *  1. Blok katmanı `layoutArchitecture.blocks` üzerinden render edilir (boş sayfa regresyonu).
 *  2. Üretilen bloklara kimlik atanır ve tekrar çağrı referansı değiştirmez.
 *  3. Legacy/domain sayfa içeriği düzenlenebilir bloklara dönüştürülür.
 *  4. Aynı tik içindeki art arda mutasyonlar birbirini ezmez.
 *  5. Stil düzenlemesi gerçekten render edilen HTML'e yansır.
 *  6. Sayfalamacı, tasarımcı katmanı (extraBlocks) varken sayfayı bölmez.
 */
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ActivityType, SingleWorksheetData, WorksheetData, WorksheetBlock } from '../src/types';
import {
  createBlock,
  ensureBlockIds,
  flattenBlocks,
  updateBlockStyle,
} from '../src/services/a4EditorService';
import { materializeWorksheetBlocks } from '../src/services/a4StudioService';
import { paginationService } from '../src/services/paginationService';
import { useA4EditorStore } from '../src/store/useA4EditorStore';
import { UnifiedContentRenderer } from '../src/components/SheetRenderer/UnifiedContentRenderer';

const blocksOf = (data: WorksheetData): WorksheetBlock[] =>
  flattenBlocks(data).map((entry) => entry.block);

const blockPage = (blocks: WorksheetBlock[]): SingleWorksheetData => ({
  title: 'Canlı Test',
  instruction: 'Yönerge metni',
  layoutArchitecture: { cols: 1, gap: 16, blocks },
});

const render = (page: SingleWorksheetData): string =>
  renderToStaticMarkup(
    <UnifiedContentRenderer data={page} activityType={null} hideWrapper />
  );

describe('A4 Tasarımcısı — blok katmanı render hattı', () => {
  it('layoutArchitecture.blocks içeriğini A4 sayfasına basar', () => {
    const page = blockPage([
      { id: 'b1', type: 'header', content: { text: 'BAŞLIK METNİ' } },
      { id: 'b2', type: 'text', content: { text: 'Paragraf gövdesi görünmeli.' } },
    ]);

    const html = render(page);
    expect(html).toContain('BAŞLIK METNİ');
    expect(html).toContain('Paragraf gövdesi görünmeli.');
  });

  it('kök seviyede blocks olmasa da sayfa boş kalmaz', () => {
    const page: SingleWorksheetData = {
      layoutArchitecture: {
        cols: 1,
        blocks: [{ id: 'only', type: 'text', content: { text: 'Tek blok içerik' } }],
      },
    };
    expect(Object.prototype.hasOwnProperty.call(page, 'blocks')).toBe(false);
    expect(render(page)).toContain('Tek blok içerik');
  });

  it('blok stili render edilen HTML içinde px olarak görünür', () => {
    const page = blockPage([
      {
        id: 'styled',
        type: 'text',
        content: { text: 'Stilli metin' },
        style: { fontSize: 21, color: '#E11D48' },
      },
    ]);
    const html = render(page);
    expect(html).toContain('font-size:21px');
    expect(html).toMatch(/color:\s*#E11D48/i);
  });
});

describe('A4 Tasarımcısı — kimlik ve dönüşüm', () => {
  it('ensureBlockIds kimliksiz bloklara kimlik verir, ikinci çağrı aynı referansı döndürür', () => {
    const data: WorksheetData = [
      blockPage([
        { type: 'header', content: { text: 'Başlık' } },
        { type: 'text', content: { text: 'Metin' } },
      ]),
    ];

    const withIds = ensureBlockIds(data);
    expect(withIds).not.toBe(data);
    const blocks = blocksOf(withIds);
    expect(blocks).toHaveLength(2);
    expect(blocks.every((block) => typeof block.id === 'string' && block.id.length > 0)).toBe(true);

    // Kimlikler zaten varsa aynı referans döner (sonsuz render döngüsü yok).
    expect(ensureBlockIds(withIds)).toBe(withIds);
  });

  it('legacy sayfayı blok katmanına dönüştürür ve ham veriyi korur', () => {
    const data: WorksheetData = [
      {
        title: 'Sözcük Çalışması',
        instruction: 'Eşleştir ve yaz.',
        items: [
          { question: 'Hangisi sesli harf?', options: ['a', 'b', 'k'], answer: 'a' },
          { text: 'Boşluk doldur: Ali okula [gitti].' },
          'kısa bir not',
        ],
      },
    ];

    const next = materializeWorksheetBlocks(data);
    expect(next).not.toBe(data);
    const page = Array.isArray(next) ? next[0] : null;
    expect(page?.layoutArchitecture?.blocks.length).toBeGreaterThanOrEqual(4);
    // Ham alanlar korunur (dışa aktarma/arşiv kaybı olmaz).
    expect(Array.isArray(page?.items)).toBe(true);

    const blocks = blocksOf(next);
    expect(blocks[0].type).toBe('header');
    expect(blocks.some((block) => block.type === 'question')).toBe(true);
    expect(blocks.every((block) => !!block.id)).toBe(true);

    // Dönüşüm idempotent: blok katmanı olan sayfa değişmez.
    expect(materializeWorksheetBlocks(next)).toBe(next);
  });

  it('bloksuz ve içeriksiz sayfayı olduğu gibi bırakır', () => {
    const data: WorksheetData = [{}];
    expect(materializeWorksheetBlocks(data)).toBe(data);
  });

  it('tek sayfa NESNESİ şeklindeki veriyle de tasarımcı çalışır', () => {
    // Bazı jeneratörler dizi değil tek nesne döndürür; tasarımcı bunu da düzenleyebilmeli.
    const single = {
      layoutArchitecture: {
        cols: 1,
        blocks: [{ type: 'text', content: { text: 'Tek sayfa' } }],
      },
    } as unknown as WorksheetData;

    const withIds = ensureBlockIds(single);
    const entries = flattenBlocks(withIds);
    expect(entries).toHaveLength(1);
    expect(Array.isArray(withIds)).toBe(false);

    const styled = updateBlockStyle(withIds, [entries[0].block.id as string], { fontSize: 18 });
    expect(flattenBlocks(styled)[0].block.style?.fontSize).toBe(18);
    expect(Array.isArray(styled)).toBe(false);

    const legacySingle = { title: 'Tek Sayfa', items: ['a', 'b'] } as unknown as WorksheetData;
    const materialized = materializeWorksheetBlocks(legacySingle);
    expect(Array.isArray(materialized)).toBe(false);
    expect(flattenBlocks(materialized).length).toBeGreaterThan(0);
  });

  it('sayfalamacı tasarımcı blokları varken içeriği bölmez', () => {
    const data: WorksheetData = [
      {
        title: 'Tasarımcı Sayfası',
        extraBlocks: [createBlock('text', { text: 'Ek blok' })],
        items: Array.from({ length: 40 }, (_, index) => ({
          text: `Uzun içerik satırı ${index} ${'x'.repeat(120)}`,
        })),
      },
    ];
    const paginated = paginationService.process(data, 'TEST' as ActivityType, {
      smartPagination: true,
      orientation: 'portrait',
    } as never);
    expect(paginated).toBe(data);
  });
});

describe('A4 Tasarımcısı — canlı mutasyon zinciri', () => {
  let data: WorksheetData;

  beforeEach(() => {
    data = [
      blockPage([
        { id: 'b1', type: 'text', content: { text: 'Bir' } },
        { id: 'b2', type: 'text', content: { text: 'İki' } },
      ]),
    ];
    useA4EditorStore.setState({
      history: [],
      future: [],
      mergeKey: null,
      mergeAt: 0,
      dirty: false,
      selectedBlockId: null,
      selectedBlockIds: [],
      isEditorOpen: false,
      isPrintPreview: false,
      copiedStyle: null,
      pendingBase: null,
      pendingData: null,
    });
    useA4EditorStore.getState().registerBridge({
      get: () => data,
      set: (next) => {
        data = next;
      },
    });
  });

  it('aynı tikteki ardışık mutasyonlar birbirini ezmez', () => {
    const store = useA4EditorStore.getState();
    store.updateBlockStyle(['b1'], { fontSize: 18 });
    store.updateBlockStyle(['b2'], { fontWeight: 'bold' });
    store.updateBlockContent('b1', { text: 'Güncel' }, 'content:b1');

    const blocks = blocksOf(data);
    expect(blocks[0].style?.fontSize).toBe(18);
    expect(blocks[0].content).toMatchObject({ text: 'Güncel' });
    expect(blocks[1].style?.fontWeight).toBe('bold');
  });

  it('toplu stil düzeltmesi tüm bloklara ulaşır', () => {
    const store = useA4EditorStore.getState();
    store.updateBlockStyle(['b1'], { letterSpacing: 0.4 });
    store.updateBlockStyle(['b2'], { letterSpacing: 0.4 });
    expect(blocksOf(data).every((block) => block.style?.letterSpacing === 0.4)).toBe(true);
  });

  it('materializeBlocks bloksuz veriyi dönüştürür ve köprüye yazar', () => {
    data = [{ title: 'Legacy', instruction: 'Açıklama', items: ['bir', 'iki'] }];
    useA4EditorStore.setState({ pendingBase: null, pendingData: null });
    const changed = useA4EditorStore.getState().materializeBlocks();
    expect(changed).toBe(true);
    expect(blocksOf(data).length).toBeGreaterThan(0);
  });

  it('adoptBlockIds kimlik atar ama geçmişi ve kirli durumu bozmaz', () => {
    data = [{ layoutArchitecture: { cols: 1, blocks: [{ type: 'text', content: { text: 'x' } }] } }];
    useA4EditorStore.setState({ pendingBase: null, pendingData: null, history: [], dirty: false });
    const changed = useA4EditorStore.getState().adoptBlockIds();
    expect(changed).toBe(true);
    expect(blocksOf(data)[0].id).toBeTruthy();
    expect(useA4EditorStore.getState().history).toHaveLength(0);
    expect(useA4EditorStore.getState().dirty).toBe(false);
  });
});
