/**
 * A4 Tasarımcısı — her etkinlik kategorisinde katman ve tıklama araçları.
 *
 * Kapsam:
 *  1. Şablon koruyan ayna katman (legacyMirror) her legacy sayfa şekline kurulur.
 *  2. Modern blok katmanlı sayfalar ve dönüşümün idempotentliği korunur.
 *  3. Mağaza eylemi köprüye yazar; araçlar ilk açılışta boş gelmez.
 *  4. Bileşene tıklamak İçerik sekmesini öne getirir.
 *  5. Metni olmayan öğelerde sıra (ordinal) yedeği seçim yapar.
 *  6. Ayna katman bileşenlerinde etkisiz punto/kontrast düzeltmesi önerilmez.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import type { SingleWorksheetData, WorksheetData } from '../src/types';
import { flattenBlocks } from '../src/services/a4EditorService';
import {
  attachLegacyMirrorLayers,
  prepareLegacyInspector,
} from '../src/services/a4LegacyBridge';
import { auditWorksheet } from '../src/services/a4StudioService';
import { useA4EditorStore } from '../src/store/useA4EditorStore';

describe('A4 katmanları — tüm kategoriler', () => {
  it('farklı legacy şekillerde şablon koruyan katman kurar', () => {
    const wordPage: SingleWorksheetData = {
      id: 'p1',
      title: 'KELİME ÇALIŞMASI',
      instruction: 'Kelimeleri okuyun.',
      items: [{ text: 'elma' }, { text: 'armut' }],
    };
    const puzzlePage: SingleWorksheetData = {
      id: 'p2',
      title: 'LABİRENT',
      puzzles: [{ question: 'Hangi yol doğru?', options: ['A', 'B'], answer: 'A' }],
    };

    const data: WorksheetData = [wordPage, puzzlePage];
    const next = attachLegacyMirrorLayers(data);
    expect(next).not.toBe(data);

    const pages = next as SingleWorksheetData[];
    pages.forEach((page) => {
      expect(page.layoutArchitecture?.legacyMirror).toBe(true);
      expect((page.layoutArchitecture?.blocks ?? []).length).toBeGreaterThan(0);
      expect(
        (page.layoutArchitecture?.blocks ?? []).every((block) => !!block.legacySource)
      ).toBe(true);
    });

    // Ham veri korunur: şablon aynı içerikten çizilmeye devam eder.
    expect((pages[0].items ?? []).length).toBe(2);
    expect((pages[1].puzzles ?? []).length).toBe(1);

    // Idempotent: ikinci çağrı referansı değiştirmez.
    expect(attachLegacyMirrorLayers(next)).toBe(next);
  });

  it('modern blok katmanına dokunmaz', () => {
    const modern: SingleWorksheetData = {
      id: 'modern',
      layoutArchitecture: {
        cols: 1,
        gap: 16,
        blocks: [{ id: 'b1', type: 'text', content: { text: 'Modern blok' } }],
      },
    };
    const data: WorksheetData = [modern];
    expect(attachLegacyMirrorLayers(data)).toBe(data);
  });

  it('mağaza eylemi katmanı köprüye yazar ve geçmişe bir adım ekler', () => {
    const page: SingleWorksheetData = {
      id: 'p1',
      title: 'BOŞLUK DOLDURMA',
      items: [{ text: 'bir' }, { text: 'iki' }],
    };
    let live: WorksheetData = [page];
    const store = useA4EditorStore.getState();
    store.resetSession();
    store.registerBridge({
      get: () => live,
      set: (data) => {
        live = data;
      },
    });
    useA4EditorStore.setState({ pendingBase: null, pendingData: null });

    const changed = useA4EditorStore.getState().attachLegacyLayers();
    expect(changed).toBe(true);
    expect(flattenBlocks(live).length).toBeGreaterThan(0);
    expect(useA4EditorStore.getState().history.length).toBe(1);
  });

  it('bileşene tıklamak Sayfa/Denetim sekmesinden İçerik sekmesine geçer', () => {
    const store = useA4EditorStore.getState();
    useA4EditorStore.setState({ editorTab: 'page', selectedBlockId: null, selectedBlockIds: [] });
    store.setSelectedBlockId('b1');
    expect(useA4EditorStore.getState().editorTab).toBe('content');
  });

  it('metni eşleşmeyen öğede sıra yedeğiyle bileşen seçilir', () => {
    const page: SingleWorksheetData = {
      id: 'numbers',
      title: 'SAYI AVI',
      items: [{ text: '1' }, { text: '2' }, { text: '3' }],
    };
    const data: WorksheetData = [page];
    const attached = prepareLegacyInspector(data, page, '2');
    expect(attached.blockId).toBeTruthy();

    const ordinal = prepareLegacyInspector(
      attached.data,
      ((attached.data as SingleWorksheetData[])[0] ?? null) as SingleWorksheetData,
      'alakasız',
      1
    );
    const blocks = (attached.data as SingleWorksheetData[])[0].layoutArchitecture?.blocks ?? [];
    const expected = blocks.filter(
      (block) => block.legacySource && block.legacySource.index !== undefined
    )[1];
    expect(ordinal.blockId).toBe(expected?.id ?? null);
  });

  it('ayna katman bileşeninde etkisiz punto düzeltmesi önermez', () => {
    const page: SingleWorksheetData = {
      id: 'p3',
      title: 'ŞABLON SAYFASI',
      items: [{ text: 'uzun bir metin' }],
    };
    const data = attachLegacyMirrorLayers([page]) as SingleWorksheetData[];
    const issues = auditWorksheet(data);
    expect(issues.some((issue) => issue.fix === 'increase-font')).toBe(false);
    expect(issues.some((issue) => issue.fix === 'contrast')).toBe(false);
  });
});
