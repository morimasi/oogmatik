import type React from 'react';
import {
  A4_HEIGHT,
  A4_WIDTH,
  DEFAULT_MARGINS,
  DEFAULT_VECTOR_STYLE,
  WHITEBOARD_HEIGHT,
  WHITEBOARD_WIDTH,
  createEmptyPage,
  emptySnapshot,
  type BackgroundPattern,
  type HybridDocumentSchema,
} from '../types/editor.types';

/**
 * Hibrit Belge & Vektör Stüdyosu — Hazır Eğitim Şablonları & Kağıt Desenleri.
 *
 * Tüm şablonlar Lexend font standardına ve MEB / Özel Eğitim ilkelerine
 * (tanı koyucu dil olmadan, güven inşası odaklı) uygun tasarlanmıştır.
 */

export interface HybridTemplate {
  id: string;
  title: string;
  description: string;
  mode: 'document' | 'whiteboard';
  build: () => HybridDocumentSchema;
}

const newDocId = (): string => `doc_tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

export const HYBRID_TEMPLATES: HybridTemplate[] = [
  {
    id: 'dyslexia-reading',
    title: 'Disleksi Dostu Okuma Çalışması',
    description: 'Geniş satırlı okuma alanı, 5N1K tablosu ve kelime kutusu',
    mode: 'document',
    build: () => {
      const page = createEmptyPage(0);
      page.name = 'Okuma Sayfası';
      page.background = 'lined';
      page.doc = {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Okuma ve Anlama Çalışması' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Yönerge: Metni kendi hızında, hecelere dikkat ederek oku. Önemli gördüğün kelimelerin altını çiz.',
              },
            ],
          },
          {
            type: 'blockquote',
            content: [
              {
                type: 'paragraph',
                content: [
                  {
                    type: 'text',
                    text: 'Buraya kısa, anlaşılır ve öğrenciye uygun okuma metnini yazın veya yapıştırın…',
                  },
                ],
              },
            ],
          },
          {
            type: 'heading',
            attrs: { level: 2 },
            content: [{ type: 'text', text: '5N1K Soruları' }],
          },
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: [
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Soru' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Yanıtım' }] }] },
                ],
              },
              ...['Kim?', 'Ne oldu?', 'Nerede?', 'Ne zaman?', 'Neden?'].map((q) => ({
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: q }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
                ],
              })),
            ],
          },
        ],
      };

      return {
        schemaVersion: 1,
        id: newDocId(),
        title: 'Disleksi Dostu Okuma Çalışması',
        mode: 'document',
        activePageId: page.id,
        pages: [page],
        whiteboard: { canvas: emptySnapshot(WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT), background: 'dots' },
        vectorStyle: { ...DEFAULT_VECTOR_STYLE },
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'bep-observation',
    title: 'BEP Gelişim & Destek Planı',
    description: 'SMART ölçütlü haftalık bireysel gelişim ve destek tablosu',
    mode: 'document',
    build: () => {
      const page = createEmptyPage(0);
      page.name = 'BEP Planı';
      page.margins = { ...DEFAULT_MARGINS };
      page.background = 'blank';
      page.doc = {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Bireysel Destek & Gelişim Planı' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Not: Bu form yalnızca eğitsel destek adımlarını ve güçlü yönleri takip etmek amacıyla hazırlanmıştır.',
              },
            ],
          },
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: [
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ölçülebilir Hedef' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Destek Stratejisi' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Gözlem / İlerleme' }] }] },
                ],
              },
              ...[1, 2, 3].map((row) => ({
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: `Hedef ${row}: ` }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
                ],
              })),
            ],
          },
        ],
      };

      return {
        schemaVersion: 1,
        id: newDocId(),
        title: 'BEP Gelişim ve Destek Planı',
        mode: 'document',
        activePageId: page.id,
        pages: [page],
        whiteboard: { canvas: emptySnapshot(WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT), background: 'dots' },
        vectorStyle: { ...DEFAULT_VECTOR_STYLE },
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'whiteboard-concept',
    title: 'Kavram Haritası (Tahta)',
    description: 'Noktalı sınırsız tahtada merkez kavram ve bağlantılı notlar',
    mode: 'whiteboard',
    build: () => {
      const page = createEmptyPage(0);
      const objects = [
        {
          type: 'Line',
          hxId: 'tpl_line_1',
          hxKind: 'line',
          x1: 1200,
          y1: 790,
          x2: 1350,
          y2: 940,
          stroke: '#6366F1',
          strokeWidth: 3,
          strokeLineCap: 'round',
        },
        {
          type: 'Line',
          hxId: 'tpl_line_2',
          hxKind: 'line',
          x1: 1780,
          y1: 790,
          x2: 1630,
          y2: 940,
          stroke: '#0D9488',
          strokeWidth: 3,
          strokeLineCap: 'round',
        },
        {
          type: 'Rect',
          hxId: 'tpl_rect_main',
          hxKind: 'rect',
          left: 1350,
          top: 900,
          width: 280,
          height: 110,
          rx: 18,
          ry: 18,
          fill: '#EEF2FF',
          stroke: '#4F46E5',
          strokeWidth: 3,
        },
        {
          type: 'IText',
          hxId: 'tpl_text_main',
          hxKind: 'text',
          left: 1410,
          top: 940,
          text: 'Ana Kavram',
          fontSize: 24,
          fontFamily: 'Lexend, sans-serif',
          fill: '#1E1B4B',
        },
        {
          type: 'Rect',
          hxId: 'tpl_rect_sub1',
          hxKind: 'rect',
          left: 980,
          top: 720,
          width: 220,
          height: 140,
          rx: 12,
          ry: 12,
          fill: '#FEF3C7',
          stroke: '#F59E0B',
          strokeWidth: 2,
        },
        {
          type: 'IText',
          hxId: 'tpl_text_sub1',
          hxKind: 'text',
          left: 1015,
          top: 775,
          text: 'Alt Fikir 1',
          fontSize: 18,
          fontFamily: 'Lexend, sans-serif',
          fill: '#78350F',
        },
        {
          type: 'Rect',
          hxId: 'tpl_rect_sub2',
          hxKind: 'rect',
          left: 1780,
          top: 720,
          width: 220,
          height: 140,
          rx: 12,
          ry: 12,
          fill: '#ECFDF5',
          stroke: '#0D9488',
          strokeWidth: 2,
        },
        {
          type: 'IText',
          hxId: 'tpl_text_sub2',
          hxKind: 'text',
          left: 1815,
          top: 775,
          text: 'Alt Fikir 2',
          fontSize: 18,
          fontFamily: 'Lexend, sans-serif',
          fill: '#134E4A',
        },
      ];

      return {
        schemaVersion: 1,
        id: newDocId(),
        title: 'Kavram Haritası',
        mode: 'whiteboard',
        activePageId: page.id,
        pages: [page],
        whiteboard: {
          background: 'dots',
          canvas: {
            json: JSON.stringify({ version: '6.0.0', objects }),
            width: WHITEBOARD_WIDTH,
            height: WHITEBOARD_HEIGHT,
            zoom: 1,
          },
        },
        vectorStyle: { ...DEFAULT_VECTOR_STYLE },
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'hece-ses-calisma',
    title: 'Hece & Ses Farkındalığı',
    description: 'Geniş satırlı çizgili A4, hece ayırma tablosu ve akıcı okuma takibi',
    mode: 'document',
    build: () => {
      const page = createEmptyPage(0);
      page.name = 'Hece Çalışması';
      page.background = 'lined';
      page.doc = {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Hece ve Ses Farkındalığı Çalışması' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Yönerge: Her kelimeyi yavaşça oku, hecelere ayırarak kutulara yaz ve hece sayısını işaretle.',
              },
            ],
          },
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: [
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Kelime' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hecelerine Ayrılmış' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hece Sayısı' }] }] },
                ],
              },
              ...['ke-le-bek', 'ki-tap-lık', 'ma-sa', 'ar-ka-daş', 'oyun-cak'].map((word) => ({
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: word.replace(/-/g, '') }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
                ],
              })),
            ],
          },
          {
            type: 'heading',
            attrs: { level: 2 },
            content: [{ type: 'text', text: 'Okuma Takibim' }],
          },
          {
            type: 'paragraph',
            content: [{ type: 'text', text: '1. Deneme: ____ sn   |   2. Deneme: ____ sn   |   3. Deneme: ____ sn' }],
          },
        ],
      };

      return {
        schemaVersion: 1,
        id: newDocId(),
        title: 'Hece ve Ses Farkındalığı',
        mode: 'document',
        activePageId: page.id,
        pages: [page],
        whiteboard: { canvas: emptySnapshot(WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT), background: 'dots' },
        vectorStyle: { ...DEFAULT_VECTOR_STYLE },
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'matematik-problem-cozme',
    title: '4 Adımlı Matematik Problemi',
    description: 'Kareli A4 üzerinde Verilenler, İstenenler, Çözüm ve Kontrol çerçevesi',
    mode: 'document',
    build: () => {
      const page = createEmptyPage(0);
      page.name = 'Problem Sayfası';
      page.background = 'grid';
      page.doc = {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Adım Adım Problem Çözme' }],
          },
          {
            type: 'blockquote',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Problem: Problemi buraya yazın veya görsel olarak ekleyin…' }],
              },
            ],
          },
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: [
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '1. Verilenler' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '2. İstenenler' }] }] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '\n\n' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '\n\n' }] }] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '3. İşlem / Çözüm' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: '4. Sonuç & Kontrol' }] }] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '\n\n\n' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '\n\n\n' }] }] },
                ],
              },
            ],
          },
        ],
      };

      return {
        schemaVersion: 1,
        id: newDocId(),
        title: '4 Adımlı Matematik Problemi',
        mode: 'document',
        activePageId: page.id,
        pages: [page],
        whiteboard: { canvas: emptySnapshot(WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT), background: 'grid' },
        vectorStyle: { ...DEFAULT_VECTOR_STYLE },
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'gorsel-dikkat-eslestirme',
    title: 'Görsel Dikkat & Hedef Bulma',
    description: 'Noktalı A4 zemin, hedef yönergesi ve öz-değerlendirme alanı',
    mode: 'document',
    build: () => {
      const page = createEmptyPage(0);
      page.name = 'Dikkat Sayfası';
      page.background = 'dots';
      page.doc = {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Görsel Dikkat ve Hedef Bulma' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Yönerge: Satırları soldan sağa sırayla takip et. Hedef şekil veya harfi bulduğunda fosforlu kalemle işaretle.',
              },
            ],
          },
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'Hedef: ________________________     Bulduğum sayı: ______' }],
          },
          {
            type: 'heading',
            attrs: { level: 2 },
            content: [{ type: 'text', text: 'Çalışma Sonu Değerlendirme' }],
          },
          {
            type: 'bulletList',
            content: [
              { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐ Dikkatle ve acele etmeden ilerledim.' }] }] },
              { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐ Zorlandığım satırı tekrar kontrol ettim.' }] }] },
              { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐ Bugün kendi hızımda çok iyi çaba gösterdim.' }] }] },
            ],
          },
        ],
      };

      return {
        schemaVersion: 1,
        id: newDocId(),
        title: 'Görsel Dikkat Çalışması',
        mode: 'document',
        activePageId: page.id,
        pages: [page],
        whiteboard: { canvas: emptySnapshot(WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT), background: 'dots' },
        vectorStyle: { ...DEFAULT_VECTOR_STYLE },
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'dehb-gunluk-pano',
    title: 'Odak & Mikro-Görev Panosu',
    description: 'DEHB dostu 5-7 dakikalık kısa görev blokları ve mola takibi',
    mode: 'document',
    build: () => {
      const page = createEmptyPage(0);
      page.name = 'Görev Panosu';
      page.background = 'blank';
      page.doc = {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Bugünün Küçük Adımları' }],
          },
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: 'Her görev kısa ve nettir. Bitirdiğinde kutuyu işaretle ve küçük bir mola ver!',
              },
            ],
          },
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: [
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Süre' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Küçük Görev' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Tamam' }] }] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '5 dk' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Isınma: Hazırlık ve ilk kolay soru' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐' }] }] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '7 dk' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '1. Etkinlik' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐' }] }] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '2 dk' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Mola: Esneme & su içme' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐' }] }] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '7 dk' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '2. Etkinlik' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐' }] }] },
                ],
              },
              {
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '3 dk' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Kısa tekrar & kutlama' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '☐' }] }] },
                ],
              },
            ],
          },
        ],
      };

      return {
        schemaVersion: 1,
        id: newDocId(),
        title: 'Odak ve Mikro-Görev Panosu',
        mode: 'document',
        activePageId: page.id,
        pages: [page],
        whiteboard: { canvas: emptySnapshot(WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT), background: 'dots' },
        vectorStyle: { ...DEFAULT_VECTOR_STYLE },
        updatedAt: new Date().toISOString(),
      };
    },
  },
  {
    id: 'haftalik-ders-takip',
    title: 'Haftalık Çalışma Planlayıcısı',
    description: 'Sade, göz yormayan 5 günlük çalışma ve tekrar çizelgesi',
    mode: 'document',
    build: () => {
      const page = createEmptyPage(0);
      page.name = 'Haftalık Plan';
      page.background = 'blank';
      page.doc = {
        type: 'doc',
        content: [
          {
            type: 'heading',
            attrs: { level: 1 },
            content: [{ type: 'text', text: 'Haftalık Çalışma ve Tekrar Planı' }],
          },
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: [
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Gün' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Okuma' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Matematik' }] }] },
                  { type: 'tableHeader', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Tekrar / Not' }] }] },
                ],
              },
              ...['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'].map((day) => ({
                type: 'tableRow',
                content: [
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: day }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
                  { type: 'tableCell', content: [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] },
                ],
              })),
            ],
          },
        ],
      };

      return {
        schemaVersion: 1,
        id: newDocId(),
        title: 'Haftalık Çalışma Planı',
        mode: 'document',
        activePageId: page.id,
        pages: [page],
        whiteboard: { canvas: emptySnapshot(WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT), background: 'dots' },
        vectorStyle: { ...DEFAULT_VECTOR_STYLE },
        updatedAt: new Date().toISOString(),
      };
    },
  },
];

export const getBackgroundPatternStyle = (
  pattern: BackgroundPattern = 'blank'
): React.CSSProperties => {
  switch (pattern) {
    case 'lined':
      return {
        backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0, transparent 31px, rgba(148, 163, 184, 0.25) 31px, rgba(148, 163, 184, 0.25) 32px)',
        backgroundSize: `${A4_WIDTH}px 32px`,
      };
    case 'grid':
      return {
        backgroundImage:
          'linear-gradient(to right, rgba(148, 163, 184, 0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.18) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      };
    case 'dots':
      return {
        backgroundImage: 'radial-gradient(rgba(100, 116, 139, 0.28) 1.2px, transparent 1.2px)',
        backgroundSize: '24px 24px',
      };
    case 'blank':
    default:
      return {};
  }
};

export const countDocumentWords = (doc: HybridDocumentSchema): { words: number; chars: number } => {
  const texts: string[] = [];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    const record = node as Record<string, unknown>;
    if (typeof record.text === 'string') texts.push(record.text);
    if (Array.isArray(record.content)) record.content.forEach(walk);
  };
  doc.pages.forEach((page) => walk(page.doc));
  const joined = texts.join(' ').trim();
  if (!joined) return { words: 0, chars: 0 };
  return {
    words: joined.split(/\s+/).filter(Boolean).length,
    chars: joined.replace(/\s+/g, '').length,
  };
};

export const PAGE_DIMENSIONS = { A4_WIDTH, A4_HEIGHT };
