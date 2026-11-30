/**
 * Legacy (özel şablonlu) sayfa köprüsü — tıkla → bileşen eşleme, şablon koruma,
 * ham alanlara geri yazma ve geri alma testleri.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import type { SingleWorksheetData, WorksheetBlock, WorksheetData } from '../src/types';
import {
  moveBlocks,
  removeBlocks,
  updateBlockContent,
} from '../src/services/a4EditorService';
import {
  duplicateLegacyMirrorBlock,
  legacyMirrorBlocks,
  matchLegacyBlock,
  prepareLegacyInspector,
  syncLegacyMirror,
} from '../src/services/a4LegacyBridge';
import { useA4EditorStore } from '../src/store/useA4EditorStore';
import { paginationService } from '../src/services/paginationService';
import { ActivityType } from '../src/types';

const itemsOf = (page: SingleWorksheetData): string[] =>
  ((page.items ?? []) as Array<Record<string, unknown>>).map((item) => String(item.text ?? ''));

const textOf = (block: WorksheetBlock): string =>
  String((block.content as Record<string, unknown> | null)?.text ?? '');

const blocksOf = (page: SingleWorksheetData): WorksheetBlock[] =>
  page.layoutArchitecture?.blocks ?? [];

const legacyPage = (): SingleWorksheetData => ({
  id: 'page-1',
  title: 'KELİME AVI',
  instruction: 'Aşağıdaki kelimeleri bulun.',
  items: [{ text: 'elma', gizli: 'hayır' }, { text: 'armut' }, { text: 'kiraz' }],
});

const attach = (): { page: SingleWorksheetData; data: WorksheetData; blockId: string } => {
  const page = legacyPage();
  const data: WorksheetData = [page];
  const prepared = prepareLegacyInspector(data, page, 'armut');
  expect(prepared.attached).toBe(true);
  expect(prepared.blockId).toBeTruthy();
  return { page, data: prepared.data, blockId: prepared.blockId as string };
};

describe('A4 legacy köprüsü — ayna katman', () => {
  beforeEach(() => {
    useA4EditorStore.getState().resetSession();
    useA4EditorStore.getState().registerBridge(null);
  });

  it('tıklanan öğeyi eşler ve şablonu bozmayan ayna katman kurar', () => {
    const { data, blockId } = attach();
    const page = (data as SingleWorksheetData[])[0];

    expect(page.layoutArchitecture?.legacyMirror).toBe(true);
    expect(page.title).toBe('KELİME AVI');
    expect(itemsOf(page)).toEqual(['elma', 'armut', 'kiraz']);

    const matched = blocksOf(page).find((block) => block.id === blockId);
    expect(matched && textOf(matched)).toBe('armut');
    expect(matched?.legacySource).toEqual({ field: 'items', index: 1 });
  });

  it('içerik düzenlemesini ham öğeye yazar (şablon anında güncellenir)', () => {
    const { data, blockId } = attach();
    const next = syncLegacyMirror(updateBlockContent(data, blockId, { text: 'kayısı' }), data);
    const page = (next as SingleWorksheetData[])[0];

    expect(itemsOf(page)).toEqual(['elma', 'kayısı', 'kiraz']);
    // Öğenin diğer alanları korunur.
    expect((page.items as Array<Record<string, unknown>>)[0]).toEqual({ text: 'elma', gizli: 'hayır' });
  });

  it('başlık düzenlemesi sayfa başlığına yazılır', () => {
    const { data } = attach();
    const header = blocksOf((data as SingleWorksheetData[])[0]).find(
      (block) => block.legacySource?.field === 'title'
    );
    const next = syncLegacyMirror(
      updateBlockContent(data, header?.id as string, { text: 'YENİ BAŞLIK' }),
      data
    );
    expect((next as SingleWorksheetData[])[0].title).toBe('YENİ BAŞLIK');
  });

  it('silinen bileşen ham listeden kaldırılır ve kalan indeksler kaydırılır', () => {
    const { data, blockId } = attach();
    const next = syncLegacyMirror(removeBlocks(data, [blockId]), data);
    const page = (next as SingleWorksheetData[])[0];

    expect(itemsOf(page)).toEqual(['elma', 'kiraz']);
    expect(
      blocksOf(page)
        .map((block) => block.legacySource?.index)
        .filter((index): index is number => index !== undefined)
    ).toEqual([0, 1]);
  });

  it('sıralama değişikliği ham listeye kayıpsız yansır', () => {
    const { data } = attach();
    const third = blocksOf((data as SingleWorksheetData[])[0]).find(
      (block) => block.legacySource?.index === 2
    );
    const next = syncLegacyMirror(moveBlocks(data, [third?.id as string], -1), data);
    const page = (next as SingleWorksheetData[])[0];

    expect(itemsOf(page)).toEqual(['elma', 'kiraz', 'armut']);
    expect(blocksOf(page).map((block) => textOf(block))).toContain('kiraz');
  });

  it('çoğaltma ham içerikte gerçek bir kopya oluşturur', () => {
    const { data, blockId } = attach();
    const duplicated = duplicateLegacyMirrorBlock(data, blockId);
    expect(duplicated).not.toBeNull();
    const page = (duplicated?.data as SingleWorksheetData[])[0];

    expect(itemsOf(page)).toEqual(['elma', 'armut', 'kiraz', 'armut']);
    expect(duplicated?.blockId).toBeTruthy();
    expect(blocksOf(page).some((block) => block.id === duplicated?.blockId)).toBe(true);
  });

  it('eşleşmeyen metin için bileşen seçilmez ama katman kurulur', () => {
    const page = legacyPage();
    const result = prepareLegacyInspector([page], page, 'alakasız bir metin');
    expect(result.blockId).toBeNull();
    expect(result.attached).toBe(true);
    expect(page.layoutArchitecture).toBeUndefined();
  });

  it('diğer sayfa içeriğine dokunmaz', () => {
    const first = legacyPage();
    const second: SingleWorksheetData = {
      id: 'page-2',
      title: 'İKİNCİ SAYFA',
      items: [{ text: 'kavun' }],
    };
    const data: WorksheetData = [first, second];
    const result = prepareLegacyInspector(data, second, 'kavun');
    const pages = result.data as SingleWorksheetData[];

    expect(pages[0].layoutArchitecture).toBeUndefined();
    expect(pages[1].layoutArchitecture?.legacyMirror).toBe(true);
    expect(pages[1].items).toEqual([{ text: 'kavun' }]);
  });

  it('boş sayfa için blok üretmez ve veri referansını korur', () => {
    const page: SingleWorksheetData = { id: 'empty' };
    expect(legacyMirrorBlocks(page)).toEqual([]);
    const result = prepareLegacyInspector([page], page, 'metin');
    expect(result.attached).toBe(false);
    expect(result.blockId).toBeNull();
  });

  it('önemsiz farklılıklarda aynı referansı korur (gereksiz render yok)', () => {
    const { data } = attach();
    expect(syncLegacyMirror(data, data)).toBe(data);
  });

  it('sayfalama ayna katmanı kopyalara taşımaz (ham veri korunur)', () => {
    const { data } = attach();
    const paged = paginationService.process(data, ActivityType.ANAGRAM, undefined);
    const pages = (paged ?? []) as SingleWorksheetData[];

    expect(pages.length).toBeGreaterThan(0);
    expect(pages.every((page) => page.layoutArchitecture === undefined)).toBe(true);
    expect((data as SingleWorksheetData[])[0].layoutArchitecture?.legacyMirror).toBe(true);
  });

  it('tam eşleşme içerme eşleşmesinden önce gelir', () => {
    const blocks: WorksheetBlock[] = [
      { id: 'a', type: 'text', content: { text: 'armut suyu' } },
      { id: 'b', type: 'text', content: { text: 'armut' } },
    ];
    expect(matchLegacyBlock(blocks, 'armut')?.id).toBe('b');
  });
});

describe('A4 legacy köprüsü — panel akışı', () => {
  beforeEach(() => {
    useA4EditorStore.getState().resetSession();
    useA4EditorStore.getState().registerBridge(null);
  });

  it('openLegacyInspector paneli açar, bileşeni seçer ve geri alınabilir', () => {
    let data: WorksheetData = [legacyPage()];
    useA4EditorStore.getState().registerBridge({
      get: () => data,
      set: (next) => {
        data = next;
      },
    });

    const page = (data as SingleWorksheetData[])[0];
    useA4EditorStore.getState().openLegacyInspector(page, 'kiraz');

    const state = useA4EditorStore.getState();
    expect(state.isEditorOpen).toBe(true);
    expect(state.editorTab).toBe('content');
    const blocks = blocksOf((data as SingleWorksheetData[])[0]);
    const selected = blocks.find((block) => block.id === state.selectedBlockId);
    expect(selected && textOf(selected)).toBe('kiraz');

    state.undo();
    expect((data as SingleWorksheetData[])[0].layoutArchitecture).toBeUndefined();
  });
});
