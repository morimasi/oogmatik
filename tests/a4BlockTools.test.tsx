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
import { ContentPanel } from '../src/components/A4Editor/ContentPanel';
import {
  COMPONENT_DEFINITIONS,
  COMPONENT_GROUPS,
} from '../src/components/A4Editor/ComponentLibrary';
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

  it('iki kolon bloğu başlıkları, öğeleri ve harf numaralandırmayı basar', () => {
    const html = render({
      id: 'dc1',
      type: 'dual_column',
      content: {
        left: { title: 'Toplama', items: ['3 + 5 = ?'] },
        right: { title: 'Çıkarma', items: ['9 - 4 = ?'] },
        numbering: 'letter',
      },
    });
    expect(html).toContain('Toplama');
    expect(html).toContain('3 + 5 = ?');
    expect(html).toContain('Çıkarma');
    expect(html).toContain('9 - 4 = ?');
    expect(html).toContain('>A<');
  });

  it('iki kolon bloğunda ızgara modu sütun sayısı ve ayırıcıyı uygular', () => {
    const html = render({
      id: 'dc2',
      type: 'dual_column',
      content: {
        left: { title: 'Örnek', grid: [['●', '○']] },
        right: { title: 'Kopyala', grid: [['○', '○']] },
        columns: 2,
        divider: 'none',
      },
    });
    expect(html).toContain('Örnek');
    expect(html).toContain('repeat(2, minmax(0, 1fr))');
    expect(html.match(/aspect-square/g)?.length).toBe(4);
    expect(html).not.toContain('w-px shrink-0');
  });

  it('nöro işaret nokta sayısı, konumu ve etiketiyle basılır', () => {
    const html = render({
      id: 'n1',
      type: 'neuro_marker',
      content: {
        neuroType: 'tracking',
        dotCount: 3,
        position: 'right',
        label: 'Gözlerinle takip et',
      },
    });
    expect(html.match(/neuro-dot/g)?.length).toBe(6);
    expect(html).toContain('items-end');
    expect(html).toContain('Gözlerinle takip et');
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

describe('A4 Tasarımcısı — iki kolon ve nöro işaret editörleri', () => {
  const editorMarkup = (block: WorksheetBlock) =>
    renderToStaticMarkup(<ContentPanel selectedBlock={block} selectedCount={1} />);

  it('iki kolon bileşeni için kolon bazlı derin editör sunar', () => {
    const html = editorMarkup({
      id: 'dc1',
      type: 'dual_column',
      content: { left: { title: 'A', items: ['1'] }, right: { title: 'B', items: ['2'] } },
    });
    expect(html).toContain('Sol Kolon');
    expect(html).toContain('Sağ Kolon');
    expect(html).toContain('Izgara Sütunu');
    expect(html).toContain('Numaralandırma');
  });

  it('nöro işaret bileşeni için teknik, konum ve nokta araçları sunar', () => {
    const html = editorMarkup({
      id: 'n1',
      type: 'neuro_marker',
      content: { neuroType: 'tracking' },
    });
    expect(html).toContain('Nöro Teknik');
    expect(html).toContain('Konum');
    expect(html).toContain('Nokta Sayısı');
  });
});

describe('A4 Tasarımcısı — tablo araçlarının gerçek etkisi', () => {
  it('hücre puntosu, dolgusu, başlık ve zebra renkleri render’a yansır', () => {
    const html = render({
      id: 't2',
      type: 'table',
      content: {
        headers: ['Ad', 'Puan'],
        rows: [
          ['Ali', '5'],
          ['Ayşe', '7'],
        ],
        fontSize: 13,
        cellPadding: 6,
        headerColor: '#eef2ff',
        zebra: true,
        zebraColor: '#f5f3ff',
      },
    });
    expect(html).toContain('font-size:13px');
    expect(html).toContain('padding:6px');
    expect(html).toMatch(/background-color:#eef2ff/i);
    expect(html).toMatch(/background-color:#f5f3ff/i);
  });

  it('blok stili punto ve ağırlığı hücrelere aktarılır', () => {
    const html = render({
      id: 't3',
      type: 'table',
      content: { headers: ['A'], rows: [['1']] },
      style: { fontSize: 15, fontWeight: 'bold' },
    });
    expect(html).toContain('font-size:15px');
    expect(html).toContain('font-weight:bold');
  });
});

describe('A4 Tasarımcısı — içerik alanlarının render karşılığı', () => {
  it('mantık kartı detay metnini basar', () => {
    const html = render({
      id: 'l1',
      type: 'logic_card',
      content: { text: 'ÖNEMLİ', detail: 'Adımları sırayla izle.' },
    });
    expect(html).toContain('Adımları sırayla izle.');
  });

  it('doğrulama şeridi özel başlık ve seçenekleri basar', () => {
    const html = render({
      id: 'f1',
      type: 'footer_validation',
      content: { title: 'KENDİNİ KONTROL ET', text: 'Doğrula', options: ['Tamam', 'Tekrar'] },
    });
    expect(html).toContain('KENDİNİ KONTROL ET');
    expect(html).toContain('Tamam');
    expect(html).toContain('Tekrar');
  });

  it('odak modunda nokta sayısı araca bağlıdır', () => {
    const html = render({
      id: 'n2',
      type: 'neuro_marker',
      content: { neuroType: 'focus', dotCount: 8 },
    });
    expect(html.match(/neuro-dot/g)?.length).toBe(8);
  });
});

describe('A4 Tasarımcısı — liste/ızgara öğelerinde tipografi ve hizalama', () => {
  it('eşleştirme öğeleri blok punto, ağırlık ve rengini izler', () => {
    const html = render({
      id: 'm1',
      type: 'match_columns',
      content: { leftColumn: [{ text: 'Kedi' }], rightColumn: [{ text: 'Miyav' }] },
      style: { fontSize: 17, fontWeight: 'bold', color: '#E11D48' },
    });
    expect(html).toContain('Kedi');
    expect(html).toContain('font-size:17px');
    expect(html).toContain('font-weight:bold');
    expect(html).toMatch(/#E11D48/i);
  });

  it('iki kolon ve gruplama öğeleri blok tipografisini izler', () => {
    const dual = render({
      id: 'dc3',
      type: 'dual_column',
      content: { left: { items: ['3 + 5'] }, right: { items: ['9 - 4'] } },
      style: { fontSize: 18 },
    });
    expect(dual).toContain('font-size:18px');

    const categorical = render({
      id: 'cs1',
      type: 'categorical_sorting',
      content: {
        categories: ['Meyve'],
        items: [{ label: 'Elma', category: 'Meyve' }],
      },
      style: { fontSize: 19 },
    });
    expect(categorical).toContain('font-size:19px');
  });

  it('görsel hizalaması stil panelinden uygulanır', () => {
    const html = render({
      id: 'i2',
      type: 'image',
      content: { src: 'https://example.com/a.png', alt: 'Şekil' },
      style: { textAlign: 'left' },
    });
    expect(html).toContain('justify-start');
  });

  it('sembol kutusu stil hizalamasını izler', () => {
    const html = render({
      id: 's2',
      type: 'svg_shape',
      content: { paths: ['M0 0 L10 10'] },
      style: { textAlign: 'right' },
    });
    expect(html).toContain('justify-end');
  });
});

describe('A4 Tasarımcısı — bileşen kütüphanesi kapsamı', () => {
  it('sayfadaki 15 bileşen türünün tamamı eklenebilir', () => {
    const types = COMPONENT_DEFINITIONS.map((definition) => definition.type);
    expect(new Set(types).size).toBe(15);
    expect(types).toEqual(
      expect.arrayContaining([
        'header',
        'text',
        'table',
        'grid',
        'question',
        'logic_card',
        'cloze_test',
        'visual_clue_card',
        'svg_shape',
        'image',
        'match_columns',
        'categorical_sorting',
        'dual_column',
        'footer_validation',
        'neuro_marker',
      ])
    );
  });

  it('her tanım bir kütüphane grubuna bağlıdır', () => {
    const groups = new Set<string>(COMPONENT_GROUPS);
    COMPONENT_DEFINITIONS.forEach((definition) => {
      expect(groups.has(definition.group)).toBe(true);
    });
  });
});
