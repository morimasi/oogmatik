import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Check,
  BarChart3,
  PieChart,
  Shapes,
  Box,
  Compass,
  Sparkles,
  Plus,
  Trash2,
  Loader2,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { GraphicRenderer } from '../../../MatSinavStudyosu/components/GraphicRenderer';
import type { GrafikVerisi, GrafikVeriOgesi } from '../../../../types/matSinav';

interface ChartDiagramModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (svgContent: string, label: string) => void;
  onInsertImage?: (dataUrl: string, label?: string) => void;
}

interface ChartPreset {
  id: string;
  name: string;
  category: 'veri' | 'geometri' | '3d' | 'analitik' | 'kavramsal';
  grafik: GrafikVerisi;
}

const PRESETS: ChartPreset[] = [
  // 1. Veri & İstatistik (6 tip)
  {
    id: 'bar-chart',
    name: 'Sütun Grafiği',
    category: 'veri',
    grafik: {
      tip: 'sutun_grafigi',
      baslik: 'Öğrencilerin En Sevdiği Dersler',
      x_ekseni: 'Dersler',
      y_ekseni: 'Kişi Sayısı',
      veri: [
        { etiket: 'Matematik', deger: 18, renk: '#4F46E5' },
        { etiket: 'Türkçe', deger: 24, renk: '#0D9488' },
        { etiket: 'Fen', deger: 15, renk: '#F59E0B' },
        { etiket: 'Görsel', deger: 20, renk: '#E11D48' },
      ],
    },
  },
  {
    id: 'line-chart',
    name: 'Çizgi Grafiği',
    category: 'veri',
    grafik: {
      tip: 'cizgi_grafigi',
      baslik: 'Haftalık Çözülen Soru Sayısı',
      x_ekseni: 'Günler',
      y_ekseni: 'Soru',
      veri: [
        { etiket: 'Pzt', deger: 20 },
        { etiket: 'Sal', deger: 35 },
        { etiket: 'Çar', deger: 30 },
        { etiket: 'Per', deger: 45 },
        { etiket: 'Cum', deger: 50 },
      ],
    },
  },
  {
    id: 'pie-chart',
    name: 'Pasta Grafiği',
    category: 'veri',
    grafik: {
      tip: 'pasta_grafigi',
      baslik: 'Günlük Zaman Dağılımı',
      veri: [
        { etiket: 'Ders Çalışma', deger: 35 },
        { etiket: 'Oyun & Dinlenme', deger: 25 },
        { etiket: 'Kitap Okuma', deger: 15 },
        { etiket: 'Uyku', deger: 25 },
      ],
    },
  },
  {
    id: 'frequency-table',
    name: 'Sıklık Tablosu',
    category: 'veri',
    grafik: {
      tip: 'siklik_tablosu',
      baslik: 'Sınıf Meyve Tercihleri',
      veri: [
        { etiket: 'Elma', deger: 12 },
        { etiket: 'Muz', deger: 9 },
        { etiket: 'Çilek', deger: 15 },
        { etiket: 'Portakal', deger: 6 },
      ],
    },
  },
  {
    id: 'cetele-table',
    name: 'Çetele Tablosu',
    category: 'veri',
    grafik: {
      tip: 'cetele_tablosu',
      baslik: 'Sınıf Kitaplığı Çetelesi',
      veri: [
        { etiket: 'Hikaye', deger: 14 },
        { etiket: 'Masal', deger: 8 },
        { etiket: 'Bilim', deger: 11 },
      ],
    },
  },
  {
    id: 'object-graph',
    name: 'Nesne Grafiği',
    category: 'veri',
    grafik: {
      tip: 'nesne_grafigi',
      baslik: 'Bahçedeki Ağaç Sayıları',
      veri: [
        { etiket: 'Çam', deger: 5, nesne: '🌲' },
        { etiket: 'Elma', deger: 4, nesne: '🍎' },
        { etiket: 'Çiçek', deger: 6, nesne: '🌻' },
      ],
    },
  },

  // 2. 2D Geometri (15 tip)
  {
    id: 'triangle',
    name: 'Üçgen',
    category: 'geometri',
    grafik: {
      tip: 'ucgen',
      baslik: 'ABC Çeşitkenar Üçgeni',
      veri: [
        { etiket: 'A Köşesi' },
        { etiket: 'B Köşesi' },
        { etiket: 'C Köşesi' },
        { etiket: 'AB Kenarı', deger: 7, birim: 'cm' },
        { etiket: 'BC Kenarı', deger: 9, birim: 'cm' },
        { etiket: 'AC Kenarı', deger: 6, birim: 'cm' },
      ],
    },
  },
  {
    id: 'right-triangle',
    name: 'Dik Üçgen',
    category: 'geometri',
    grafik: {
      tip: 'dik_ucgen',
      baslik: 'ABC Dik Üçgeni',
      veri: [
        { etiket: 'A Köşesi' },
        { etiket: 'B Köşesi' },
        { etiket: 'C Köşesi' },
        { etiket: 'AB Kenarı', deger: 6, birim: 'cm' },
        { etiket: 'BC Kenarı', deger: 8, birim: 'cm' },
        { etiket: 'AC Kenarı', deger: 10, birim: 'cm' },
      ],
    },
  },
  {
    id: 'square',
    name: 'Kare',
    category: 'geometri',
    grafik: {
      tip: 'kare',
      baslik: 'ABCD Karesi',
      ozellikler: { kenarlar: ['6'], birim: 'cm' },
      veri: [{ etiket: 'Kenar Uzunluğu', deger: 6, birim: 'cm' }],
    },
  },
  {
    id: 'rectangle',
    name: 'Dikdörtgen',
    category: 'geometri',
    grafik: {
      tip: 'dikdortgen',
      baslik: 'ABCD Dikdörtgeni',
      ozellikler: { kenarlar: ['12', '5'], birim: 'cm' },
      veri: [
        { etiket: 'Uzun Kenar', deger: 12, birim: 'cm' },
        { etiket: 'Kısa Kenar', deger: 5, birim: 'cm' },
      ],
    },
  },
  {
    id: 'parallelogram',
    name: 'Paralelkenar',
    category: 'geometri',
    grafik: {
      tip: 'paralel_kenar',
      baslik: 'ABCD Paralelkenarı',
      ozellikler: { kenarlar: [10, 6] },
      veri: [
        { etiket: 'Taban Kenarı', deger: 10, birim: 'cm' },
        { etiket: 'Yükseklik', deger: 6, birim: 'cm' },
      ],
    },
  },
  {
    id: 'polygon',
    name: 'Düzgün Çokgen',
    category: 'geometri',
    grafik: {
      tip: 'cokgen',
      baslik: 'Düzgün Altıgen',
      ozellikler: { kenarSayisi: 6, kenarlar: [5] },
      veri: [{ etiket: 'Bir Kenar', deger: 5, birim: 'cm' }],
    },
  },
  {
    id: 'circle-radius',
    name: 'Daire & Yarıçap',
    category: 'geometri',
    grafik: {
      tip: 'daire',
      baslik: 'O Merkezli Daire',
      ozellikler: { yaricap: 7, birim: 'cm' },
      veri: [{ etiket: 'Yarıçap (r)', deger: 7, birim: 'cm' }],
    },
  },
  {
    id: 'angle-geometry',
    name: 'Açı Modeli',
    category: 'geometri',
    grafik: {
      tip: 'aci',
      baslik: '60° Dar Açı',
      ozellikler: { acilar: [60] },
      veri: [{ etiket: 'Açı', deger: 60, birim: '°' }],
    },
  },
  {
    id: 'line-segment',
    name: 'Doğru Parçası',
    category: 'geometri',
    grafik: {
      tip: 'dogru_parcasi',
      baslik: '[AB] Doğru Parçası',
      veri: [
        { etiket: 'A', deger: 8, birim: 'cm' },
        { etiket: 'B' },
      ],
    },
  },
  {
    id: 'ray-geom',
    name: 'Işın [AB)',
    category: 'geometri',
    grafik: {
      tip: 'isin',
      baslik: '[AB Işını',
      veri: [{ etiket: 'A' }, { etiket: 'B' }],
    },
  },
  {
    id: 'infinite-line',
    name: 'Doğru (d)',
    category: 'geometri',
    grafik: {
      tip: 'dogru',
      baslik: 'AB Doğrusu',
      ozellikler: { etiketler: ['d'] },
      veri: [{ etiket: 'A' }, { etiket: 'B' }],
    },
  },
  {
    id: 'intersecting-lines',
    name: 'Kesişen Doğrular',
    category: 'geometri',
    grafik: {
      tip: 'kesisen_dogrular',
      baslik: 'Ters ve Bütünler Açılar',
      ozellikler: { acilar: [65, 115] },
      veri: [{ etiket: 'Dar Açı', deger: 65, birim: '°' }],
    },
  },
  {
    id: 'perpendicular-lines',
    name: 'Dik Kesişen Doğrular',
    category: 'geometri',
    grafik: {
      tip: 'dik_kesisen_dogrular',
      baslik: 'd1 ⊥ d2 Dik Doğrular',
      ozellikler: { etiketler: ['d1', 'd2'] },
      veri: [{ etiket: 'Kesişim Açısı', deger: 90, birim: '°' }],
    },
  },
  {
    id: 'parallel-lines',
    name: 'Paralel Doğrular',
    category: 'geometri',
    grafik: {
      tip: 'paralel_dogrular',
      baslik: 'd1 // d2 ve Kesen',
      ozellikler: { acilar: [70, 110] },
      veri: [{ etiket: 'Açı', deger: 70, birim: '°' }],
    },
  },
  {
    id: 'symmetry-axis',
    name: 'Simetri Ekseni',
    category: 'geometri',
    grafik: {
      tip: 'simetri',
      baslik: 'Doğruya Göre Simetri',
      veri: [{ etiket: 'Şekil' }, { etiket: 'Simetriği' }],
    },
  },

  // 3. 3D Katı Cisimler (5 tip)
  {
    id: 'cube-3d',
    name: '3D Küp',
    category: '3d',
    grafik: {
      tip: 'kup',
      baslik: 'Küp Modeli',
      ozellikler: { kenarlar: ['5 cm', '5 cm', '5 cm'] },
      veri: [{ etiket: 'Bir Ayrıt', deger: 5, birim: 'cm' }],
    },
  },
  {
    id: 'prism-3d',
    name: 'Dikdörtgenler Prizması',
    category: '3d',
    grafik: {
      tip: 'dikdortgenler_prizmasi',
      baslik: 'Dikdörtgenler Prizması',
      ozellikler: { kenarlar: ['10 cm', '4 cm', '6 cm'] },
      veri: [
        { etiket: 'En', deger: 10, birim: 'cm' },
        { etiket: 'Boy', deger: 6, birim: 'cm' },
        { etiket: 'Yükseklik', deger: 4, birim: 'cm' },
      ],
    },
  },
  {
    id: 'cylinder-3d',
    name: '3D Silindir',
    category: '3d',
    grafik: {
      tip: 'silindir',
      baslik: 'Silindir Katı Cismi',
      ozellikler: { yaricap: '4 cm', kenarlar: ['10 cm'] },
      veri: [
        { etiket: 'Taban Yarıçapı', deger: 4, birim: 'cm' },
        { etiket: 'Yükseklik', deger: 10, birim: 'cm' },
      ],
    },
  },
  {
    id: 'cone-3d',
    name: '3D Koni',
    category: '3d',
    grafik: {
      tip: 'koni',
      baslik: 'Dik Dairesel Koni',
      ozellikler: { yaricap: '3 cm', kenarlar: ['8 cm'] },
      veri: [
        { etiket: 'Yarıçap', deger: 3, birim: 'cm' },
        { etiket: 'Yükseklik', deger: 8, birim: 'cm' },
      ],
    },
  },
  {
    id: 'pyramid-3d',
    name: 'Kare Piramit',
    category: '3d',
    grafik: {
      tip: 'piramit',
      baslik: 'Kare Tabanlı Piramit',
      ozellikler: { kenarlar: ['6 cm', '9 cm'] },
      veri: [
        { etiket: 'Taban Kenarı', deger: 6, birim: 'cm' },
        { etiket: 'Yükseklik', deger: 9, birim: 'cm' },
      ],
    },
  },

  // 4. Analitik & Doğrular (4 tip)
  {
    id: 'coordinate-system',
    name: 'Koordinat Düzlemi',
    category: 'analitik',
    grafik: {
      tip: 'koordinat_sistemi',
      baslik: 'Analitik Düzlem (x, y)',
      veri: [
        { etiket: 'A', x: 2, y: 3 },
        { etiket: 'B', x: -3, y: 1 },
        { etiket: 'C', x: 1, y: -2 },
      ],
    },
  },
  {
    id: 'coordinate-graph',
    name: 'Doğrusal Grafik (Fonksiyon)',
    category: 'analitik',
    grafik: {
      tip: 'koordinat_grafigi',
      baslik: 'Yol - Zaman Grafiği',
      x_ekseni: 'Zaman (saat)',
      y_ekseni: 'Yol (km)',
      veri: [
        { etiket: '1s', x: 1, y: 40 },
        { etiket: '2s', x: 2, y: 80 },
        { etiket: '3s', x: 3, y: 120 },
        { etiket: '4s', x: 4, y: 160 },
      ],
    },
  },
  {
    id: 'coordinate-transform',
    name: 'Yansıma / Öteleme',
    category: 'analitik',
    grafik: {
      tip: 'koordinat_donusum',
      baslik: 'Y Eksenine Göre Yansıma',
      ozellikler: { yansimaEkseni: 'y' },
      veri: [
        { etiket: 'A', x: 1, y: 2 },
        { etiket: 'B', x: 4, y: 2 },
        { etiket: 'C', x: 2, y: 4 },
      ],
    },
  },
  {
    id: 'number-line-analytic',
    name: 'Tam Sayı Doğrusu',
    category: 'analitik',
    grafik: {
      tip: 'sayi_dogrusu',
      baslik: '-5 ile +5 Sayı Doğrusu',
      veri: [
        { etiket: 'A', deger: -3 },
        { etiket: 'B', deger: 2 },
      ],
    },
  },

  // 5. Kavramsal & Özel Eğitim (3 tip)
  {
    id: 'fraction-model',
    name: 'Kesir Modeli',
    category: 'kavramsal',
    grafik: {
      tip: 'kesir_modeli',
      baslik: 'Kesir Gösterimi (3/4)',
      ozellikler: { kenarlar: [4, 3] },
      veri: [
        { etiket: 'Payda (Toplam Parça)', deger: 4 },
        { etiket: 'Pay (Boyalı Parça)', deger: 3 },
      ],
    },
  },
  {
    id: 'venn-diagram',
    name: 'Venn Şeması (Kümeler)',
    category: 'kavramsal',
    grafik: {
      tip: 'venn_diyagrami',
      baslik: 'A ve B Kümeleri Kesişimi',
      ozellikler: { etiketler: ['A Kümesi', 'B Kümesi'] },
      veri: [
        { etiket: '1, 3', nesne: 'A' },
        { etiket: '2, 4', nesne: 'AB' },
        { etiket: '6, 8', nesne: 'B' },
      ],
    },
  },
  {
    id: 'probability-wheel',
    name: 'Olasılık Çarkı',
    category: 'kavramsal',
    grafik: {
      tip: 'olaslik_cark',
      baslik: '4 Renkli Olasılık Çarkı',
      veri: [
        { etiket: 'Mavi', deger: 2 },
        { etiket: 'Kırmızı', deger: 1 },
        { etiket: 'Yeşil', deger: 1 },
        { etiket: 'Sarı', deger: 2 },
      ],
    },
  },
];

const COLOR_SWATCHES = ['#4F46E5', '#0D9488', '#F59E0B', '#E11D48', '#0284C7'];

const cloneGrafik = (grafik: GrafikVerisi): GrafikVerisi =>
  JSON.parse(JSON.stringify(grafik)) as GrafikVerisi;

export const ChartDiagramModal: React.FC<ChartDiagramModalProps> = ({
  isOpen,
  onClose,
  onInsert,
  onInsertImage,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ChartPreset['category']>('veri');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESETS[0].id);
  const [draftGrafik, setDraftGrafik] = useState<GrafikVerisi>(() => cloneGrafik(PRESETS[0].grafik));
  const [inserting, setInserting] = useState(false);
  const previewCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const found = PRESETS.find((p) => p.id === selectedPresetId);
    if (found) {
      setDraftGrafik(cloneGrafik(found.grafik));
    }
  }, [selectedPresetId]);

  if (!isOpen) return null;

  const currentPreset = PRESETS.find((p) => p.id === selectedPresetId) ?? PRESETS[0];
  const filteredPresets = PRESETS.filter((p) => p.category === selectedCategory);

  const updateRow = (index: number, patch: Partial<GrafikVeriOgesi>) => {
    setDraftGrafik((prev) => {
      const nextVeri = prev.veri.map((item, idx) => (idx === index ? { ...item, ...patch } : item));
      const next = { ...prev, veri: nextVeri };
      if (prev.tip === 'kesir_modeli' && nextVeri.length >= 2) {
        const payda = Math.max(2, Math.min(16, Number(nextVeri[0].deger) || 4));
        const pay = Math.max(0, Math.min(payda, Number(nextVeri[1].deger) || 0));
        next.ozellikler = { ...prev.ozellikler, kenarlar: [payda, pay] };
      }
      return next;
    });
  };

  const addRow = () => {
    setDraftGrafik((prev) => ({
      ...prev,
      veri: [
        ...prev.veri,
        prev.tip === 'koordinat_sistemi' || prev.tip === 'koordinat_grafigi' || prev.tip === 'koordinat_donusum'
          ? { etiket: `P${prev.veri.length + 1}`, x: 1, y: 1 }
          : { etiket: `Öğe ${prev.veri.length + 1}`, deger: 10 },
      ],
    }));
  };

  const removeRow = (index: number) => {
    setDraftGrafik((prev) => ({
      ...prev,
      veri: prev.veri.filter((_, idx) => idx !== index),
    }));
  };

  const handleInsert = async (mode: 'auto' | 'svg') => {
    const container = previewCardRef.current;
    if (!container) return;

    const svgElement = container.querySelector('svg');
    const hasHtmlOnlyOrMarkers =
      !svgElement ||
      !!container.querySelector('table') ||
      !!svgElement.querySelector('marker, clipPath') ||
      draftGrafik.tip === 'pasta_grafigi' ||
      draftGrafik.tip === 'olaslik_cark' ||
      draftGrafik.tip === 'kesir_modeli' ||
      draftGrafik.tip === 'nesne_grafigi';

    if ((mode === 'auto' && onInsertImage && (hasHtmlOnlyOrMarkers || !!draftGrafik.baslik)) || (!svgElement && onInsertImage)) {
      setInserting(true);
      try {
        const dataUrl = await toPng(container, {
          pixelRatio: 3,
          backgroundColor: '#ffffff',
          cacheBust: true,
        });
        if (dataUrl && dataUrl.startsWith('data:image/')) {
          onInsertImage(dataUrl, draftGrafik.baslik || currentPreset.name);
          onClose();
          return;
        }
      } catch {
        // SVG fallback aşağıda çalışır
      } finally {
        setInserting(false);
      }
    }

    if (!svgElement) return;
    const cloned = svgElement.cloneNode(true) as SVGSVGElement;
    if (!cloned.getAttribute('xmlns')) {
      cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    const vb = cloned.getAttribute('viewBox')?.split(/\s+/).map(Number);
    if (vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      if (!cloned.getAttribute('width')) cloned.setAttribute('width', String(vb[2]));
      if (!cloned.getAttribute('height')) cloned.setAttribute('height', String(vb[3]));
    }

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(cloned);
    if (svgString && svgString.includes('<svg')) {
      onInsert(svgString, draftGrafik.baslik || currentPreset.name);
      onClose();
    }
  };

  const isFraction = draftGrafik.tip === 'kesir_modeli';
  const isVenn = draftGrafik.tip === 'venn_diyagrami';
  const isObjectGraph = draftGrafik.tip === 'nesne_grafigi';
  const hasCoords =
    draftGrafik.tip === 'koordinat_sistemi' ||
    draftGrafik.tip === 'koordinat_grafigi' ||
    draftGrafik.tip === 'koordinat_donusum';
  const hasSvgInPreview =
    draftGrafik.tip !== 'siklik_tablosu' &&
    draftGrafik.tip !== 'cetele_tablosu' &&
    draftGrafik.tip !== 'nesne_grafigi';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden text-[var(--text-primary)] font-['Lexend']">
        <header className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
              <BarChart3 size={18} />
            </span>
            <div>
              <h3 className="text-sm font-black tracking-tight">HD Matematik &amp; Veri Grafik Sihirbazı (33 Tip)</h3>
              <p className="text-[10px] font-bold text-[var(--text-muted)]">
                Verileri özelleştirin, canlı önizleyin ve çalışma kâğıdına yerleştirin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X size={16} />
          </button>
        </header>

        {/* Kategori Sekmeleri */}
        <div className="flex border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/40 px-3 py-1.5 gap-1.5 overflow-x-auto">
          {[
            { id: 'veri', label: 'Veri & İstatistik (6)', icon: <BarChart3 size={13} /> },
            { id: 'geometri', label: '2D Geometri (15)', icon: <Shapes size={13} /> },
            { id: '3d', label: '3D Katı Cisimler (5)', icon: <Box size={13} /> },
            { id: 'analitik', label: 'Analitik & Doğrular (4)', icon: <Compass size={13} /> },
            { id: 'kavramsal', label: 'Kesir & Kümeler (3)', icon: <PieChart size={13} /> },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id as ChartPreset['category']);
                const firstInCat = PRESETS.find((p) => p.category === cat.id);
                if (firstInCat) setSelectedPresetId(firstInCat.id);
              }}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-black transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
              }`}
            >
              {cat.icon}
              <span>{cat.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-1 min-h-0 overflow-hidden max-md:flex-col">
          {/* Sol: Preset Listesi */}
          <div className="w-52 shrink-0 border-r border-[var(--border-color)] p-2 space-y-1 overflow-y-auto custom-scrollbar bg-[var(--bg-secondary)]/20 max-md:w-full max-md:max-h-36">
            {filteredPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPresetId(preset.id)}
                className={`w-full text-left rounded-xl px-2.5 py-2 text-xs font-bold transition-colors ${
                  selectedPresetId === preset.id
                    ? 'bg-blue-500/10 text-blue-600 border border-blue-400/40'
                    : 'text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] border border-transparent'
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>

          {/* Orta: Canlı Önizleme */}
          <div className="flex-1 flex flex-col p-4 overflow-y-auto custom-scrollbar">
            <span className="mb-2 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              <Sparkles size={12} className="text-amber-500" /> {currentPreset.name} — Canlı Önizleme
            </span>
            <div className="flex-1 min-h-[260px] flex items-center justify-center rounded-2xl border border-dashed border-[var(--border-color)] bg-white p-3 shadow-inner overflow-auto">
              <div ref={previewCardRef} className="w-full max-w-md mx-auto bg-white p-2">
                <GraphicRenderer grafik={draftGrafik} className="!my-0 !shadow-none !border-slate-200" />
              </div>
            </div>
          </div>

          {/* Sağ: Veri Özelleştirme */}
          <div className="w-64 shrink-0 border-l border-[var(--border-color)] p-3 space-y-3 overflow-y-auto custom-scrollbar bg-[var(--bg-secondary)]/15 max-md:w-full">
            <div>
              <label className="mb-1 block text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                Başlık
              </label>
              <input
                type="text"
                value={draftGrafik.baslik}
                onChange={(e) => setDraftGrafik((p) => ({ ...p, baslik: e.target.value }))}
                className="h-8 w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 text-xs font-bold outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <span className="mb-1 block text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                Tema Rengi
              </span>
              <div className="flex items-center gap-1.5">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={`Renk ${swatch}`}
                    onClick={() =>
                      setDraftGrafik((p) => ({
                        ...p,
                        ozellikler: { ...p.ozellikler, renk: swatch },
                      }))
                    }
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      (draftGrafik.ozellikler?.renk ?? '#4F46E5') === swatch
                        ? 'scale-110 border-slate-900'
                        : 'border-white'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                  Veriler ({draftGrafik.veri.length})
                </span>
                {!isFraction && (
                  <button
                    type="button"
                    onClick={addRow}
                    className="flex items-center gap-0.5 rounded-md border border-[var(--border-color)] px-1.5 py-0.5 text-[9px] font-black text-blue-600 hover:bg-blue-500/10"
                  >
                    <Plus size={10} /> Satır
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {draftGrafik.veri.map((row, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-paper)] p-1"
                  >
                    {isObjectGraph && (
                      <input
                        type="text"
                        value={row.nesne ?? '⬛'}
                        onChange={(e) => updateRow(idx, { nesne: e.target.value })}
                        aria-label={`İkon ${idx + 1}`}
                        maxLength={4}
                        className="w-8 rounded bg-[var(--bg-secondary)] px-1 py-1 text-center text-[11px] outline-none"
                      />
                    )}
                    {isVenn && (
                      <select
                        value={row.nesne ?? 'A'}
                        onChange={(e) => updateRow(idx, { nesne: e.target.value })}
                        aria-label={`Küme ${idx + 1}`}
                        className="rounded bg-[var(--bg-secondary)] px-1 py-1 text-[10px] font-bold outline-none"
                      >
                        <option value="A">A</option>
                        <option value="AB">A∩B</option>
                        <option value="B">B</option>
                      </select>
                    )}
                    {isFraction ? (
                      <span className="min-w-0 flex-1 px-1.5 text-[10px] font-bold text-[var(--text-secondary)]">
                        {idx === 0 ? 'Payda' : 'Pay'}
                      </span>
                    ) : (
                      <input
                        type="text"
                        value={row.etiket}
                        onChange={(e) => updateRow(idx, { etiket: e.target.value })}
                        aria-label={`Etiket ${idx + 1}`}
                        className="min-w-0 flex-1 rounded bg-[var(--bg-secondary)] px-1.5 py-1 text-[10px] font-bold outline-none"
                      />
                    )}
                    {hasCoords ? (
                      <>
                        <input
                          type="number"
                          value={row.x ?? 0}
                          onChange={(e) => updateRow(idx, { x: Number(e.target.value) || 0 })}
                          aria-label={`X ${idx + 1}`}
                          className="w-10 rounded bg-[var(--bg-secondary)] px-1 py-1 text-[10px] font-bold outline-none"
                        />
                        <input
                          type="number"
                          value={row.y ?? 0}
                          onChange={(e) => updateRow(idx, { y: Number(e.target.value) || 0 })}
                          aria-label={`Y ${idx + 1}`}
                          className="w-10 rounded bg-[var(--bg-secondary)] px-1 py-1 text-[10px] font-bold outline-none"
                        />
                      </>
                    ) : (
                      row.deger !== undefined && (
                        <input
                          type="number"
                          value={Number(row.deger) || 0}
                          onChange={(e) => updateRow(idx, { deger: Number(e.target.value) || 0 })}
                          aria-label={`Değer ${idx + 1}`}
                          className="w-14 rounded bg-[var(--bg-secondary)] px-1.5 py-1 text-[10px] font-bold outline-none"
                        />
                      )
                    )}
                    {!isFraction && draftGrafik.veri.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        aria-label={`Satır ${idx + 1} sil`}
                        className="p-1 text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] px-4 py-3 bg-[var(--bg-secondary)]/30">
          <span className="text-[10px] text-[var(--text-muted)] font-medium">
            Eklendikten sonra tuval üzerinde boyut, konum ve açı serbestçe ayarlanır.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-color)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
            >
              İptal
            </button>
            {hasSvgInPreview && onInsertImage && (
              <button
                type="button"
                onClick={() => void handleInsert('svg')}
                disabled={inserting}
                className="rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs font-bold text-blue-600 hover:bg-blue-500/20 disabled:opacity-50"
              >
                Düzenlenebilir SVG
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleInsert('auto')}
              disabled={inserting}
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-bold text-white shadow-md hover:bg-blue-700 disabled:opacity-50"
            >
              {inserting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Tuvale Yerleştir
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
