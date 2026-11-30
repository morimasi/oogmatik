/**
 * A4 Tasarımcısı — bileşen bazlı düzenleme araçları.
 *
 * Kapsam:
 *  1. Sayfadaki bileşene tıklama akışını besleyen `openBlockInspector`.
 *  2. Tablo, görsel, sembol ve başlık için derin ayarların render'a yansıması.
 */
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { WorksheetBlock } from '../src/types';
import { BlockRenderer } from '../src/components/SheetRenderer/BlockRenderer';
import { useA4EditorStore } from '../src/store/useA4EditorStore';

const render = (block: WorksheetBlock): string =>
  renderToStaticMarkup(<BlockRenderer block={block} />);

describe('A4 Tasarımcısı — bileşen denetçisi', () => {
  beforeEach(() => {
    useA4EditorStore.setState({
      isEditorOpen: false,
      isPrintPreview: false,
      selectedBlockId: null,
      selectedBlockIds: [],
      editorTab: 'library',
      editingBlockId: null,
    });
  });

  it('sayfadan gelen tıklama tasarımcıyı açar ve içerik araçlarına odaklanır', () => {
    useA4EditorStore.getState().openBlockInspector('b9');
    const state = useA4EditorStore.getState();
    expect(state.isEditorOpen).toBe(true);
    expect(state.selectedBlockId).toBe('b9');
    expect(state.selectedBlockIds).toEqual(['b9']);
    expect(state.editorTab).toBe('content');
    expect(state.isPrintPreview).toBe(false);
    expect(state.editingBlockId).toBeNull();
  });

  it('baskı önizlemesindeyken denetçi açmak önizlemeyi kapatır', () => {
    useA4EditorStore.setState({ isPrintPreview: true });
    useA4EditorStore.getState().openBlockInspector('b1', 'styling');
    const state = useA4EditorStore.getState();
    expect(state.isPrintPreview).toBe(false);
    expect(state.editorTab).toBe('styling');
  });
});

describe('A4 Tasarımcısı — bileşen ayarlarının render karşılığı', () => {
  it('tablo zebra, hizalama ve alt not ayarlarını uygular', () => {
    const html = render({
      id: 't1',
      type: 'table',
      content: {
        headers: ['Ad', 'Puan'],
        rows: [
          ['Ali', '5'],
          ['Ayşe', '7'],
        ],
        zebra: true,
        align: 'left',
        caption: 'Tabloyu doldurunuz.',
      },
    });
    expect(html).toContain('bg-zinc-50');
    expect(html).toContain('text-left');
    expect(html).toContain('Tabloyu doldurunuz.');
  });

  it('başlıkta büyük harf ve alt çizgi kapatılabilir', () => {
    const html = render({
      id: 'h1',
      type: 'header',
      content: { text: 'Başlık', uppercase: false, underline: false },
    });
    expect(html).toContain('Başlık');
    expect(html).not.toContain('uppercase');
    expect(html).not.toContain('border-b-2');
  });

  it('görselin yüksekliği, alt yazısı ve erişilebilir adı basılır', () => {
    const html = render({
      id: 'i1',
      type: 'image',
      content: {
        src: 'https://example.com/gorsel.png',
        alt: 'Hücre zarı',
        caption: 'Şekil 1',
        height: 120,
      },
    });
    expect(html).toContain('height:120px');
    expect(html).toContain('Şekil 1');
    expect(html).toContain('Hücre zarı');
  });

  it('sembolde çizgi kalınlığı, boyut ve renk uygulanır', () => {
    const html = render({
      id: 's1',
      type: 'svg_shape',
      content: {
        paths: ['M18 55 L42 80 L84 24'],
        strokeWidth: 6,
        size: 96,
        color: '#E11D48',
      },
    });
    expect(html).toContain('stroke-width="6"');
    expect(html).toContain('width:96px');
    expect(html).toMatch(/#E11D48/i);
  });

  it('grid hücre biçimi ve aralığı kutuya yansır', () => {
    const html = render({
      id: 'g1',
      type: 'grid',
      content: { cols: 2, cells: ['1', '2'], cellShape: 'circle', gap: 10 },
    });
    expect(html).toContain('border-radius:50%');
    expect(html).toContain('gap:10px');
  });
});
