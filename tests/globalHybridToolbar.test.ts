import { describe, expect, it, beforeEach } from 'vitest';
import { useA4EditorStore } from '../src/store/useA4EditorStore';
import { emptySnapshot } from '../src/components/hybrid-editor/types/editor.types';
import { paginationService } from '../src/services/paginationService';
import type { SingleWorksheetData, StyleSettings, WorksheetData } from '../src/types';

describe('Global Etkinlik Hibrit Vektör Entegrasyonu', () => {
  beforeEach(() => {
    useA4EditorStore.getState().resetSession();
  });

  it('vektör düzenleme modu ve araç seçimi store üzerinden yönetilir', () => {
    const store = useA4EditorStore.getState();
    expect(store.vectorEditing).toBe(false);
    expect(store.activeVectorTool).toBe('select');

    store.setActiveVectorTool('pencil');
    let next = useA4EditorStore.getState();
    expect(next.vectorEditing).toBe(true);
    expect(next.activeVectorTool).toBe('pencil');
    expect(next.editorTab).toBe('vector');

    next.setVectorEditing(false);
    next = useA4EditorStore.getState();
    expect(next.vectorEditing).toBe(false);
    expect(next.activeVectorTool).toBe('select');
  });

  it('updatePageVectorOverlay birleşik geri al / yinele yığınına yazılır', () => {
    let data: WorksheetData = [
      { id: 'p1', title: 'Sayfa 1', items: [{ text: 'Soru 1' }] },
    ];

    useA4EditorStore.getState().registerBridge({
      get: () => data,
      set: (updated) => {
        data = updated;
      },
    });

    const snap = emptySnapshot(794, 1123);
    snap.json = JSON.stringify({ version: '6.0.0', objects: [{ type: 'Rect', left: 10, top: 10 }] });

    useA4EditorStore.getState().updatePageVectorOverlay(0, snap);
    expect(data?.[0].vectorOverlay?.json).toBe(snap.json);
    expect(useA4EditorStore.getState().history.length).toBe(1);

    expect(useA4EditorStore.getState().undo()).toBe(true);
    expect(data?.[0].vectorOverlay).toBeUndefined();

    expect(useA4EditorStore.getState().redo()).toBe(true);
    expect(data?.[0].vectorOverlay?.json).toBe(snap.json);
  });

  it('paginationService taşma sayfalarına vectorOverlay kopyalamaz', () => {
    const snap = emptySnapshot(794, 1123);
    snap.json = JSON.stringify({ version: '6.0.0', objects: [{ type: 'IText', text: 'Not' }] });

    const manyItems = Array.from({ length: 40 }, (_, i) => ({
      question: `Soru ${i + 1}: Uzun örnek metin bloğu`,
    }));

    const input: SingleWorksheetData[] = [
      {
        id: 'p1',
        title: 'Test',
        items: manyItems,
        vectorOverlay: snap,
      },
    ];

    const style = {
      fontSize: 'orta',
      smartPagination: true,
    } as unknown as StyleSettings;

    const result = paginationService.process(input, 'FIVE_W_ONE_H', style);
    expect(result).not.toBeNull();
    if (result && result.length > 1) {
      expect(result[0].vectorOverlay).toEqual(snap);
      expect(result[1].vectorOverlay).toBeUndefined();
    }
  });
});
