import React from 'react';
import DOMPurify from 'isomorphic-dompurify';
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Calculator,
  Circle,
  Cloud as CloudIcon,
  Cylinder,
  Eraser,
  FileCode2,
  Highlighter,
  Hexagon as HexagonIcon,
  ImagePlus,
  Layers,
  Magnet,
  Minus,
  MousePointer2,
  Pencil,
  QrCode,
  Radio,
  Ruler,
  Shapes,
  Sparkles,
  Square,
  Star,
  StickyNote,
  Triangle,
  Type,
} from 'lucide-react';
import { useA4EditorStore } from '../../store/useA4EditorStore';
import { getWorksheetVectorHandle } from '../SheetRenderer/WorksheetVectorOverlay';
import type { VectorTool } from '../hybrid-editor/types/editor.types';
import { VECTOR_STAMPS } from '../hybrid-editor/utils/vectorStamps';
import { MathFormulaModal } from '../hybrid-editor/components/modals/MathFormulaModal';
import { ChartDiagramModal } from '../hybrid-editor/components/modals/ChartDiagramModal';
import { AIVectorModal } from '../hybrid-editor/components/modals/AIVectorModal';
import { QRCodeModal } from '../hybrid-editor/components/modals/QRCodeModal';
import { useToastStore } from '../../store/useToastStore';

const DRAW_TOOLS: Array<{ id: VectorTool; label: string; icon: React.ReactNode }> = [
  { id: 'select', label: 'Seç (V)', icon: <MousePointer2 size={14} /> },
  { id: 'pencil', label: 'Serbest kalem (P)', icon: <Pencil size={14} /> },
  { id: 'highlighter', label: 'Fosforlu vurgulayıcı (H)', icon: <Highlighter size={14} className="text-amber-500" /> },
  { id: 'laser', label: 'Lazer işaretçi', icon: <Radio size={14} className="text-rose-500" /> },
  { id: 'rect', label: 'Dikdörtgen (R)', icon: <Square size={14} /> },
  { id: 'ellipse', label: 'Elips / Daire (O)', icon: <Circle size={14} /> },
  { id: 'triangle', label: 'Üçgen (T)', icon: <Triangle size={14} /> },
  { id: 'diamond', label: 'Eşkenar dörtgen', icon: <Square size={14} className="rotate-45" /> },
  { id: 'parallelogram', label: 'Paralelkenar', icon: <Square size={14} className="-skew-x-12" /> },
  { id: 'hexagon', label: 'Altıgen', icon: <HexagonIcon size={14} /> },
  { id: 'cylinder', label: 'Silindir', icon: <Cylinder size={14} /> },
  { id: 'cloud', label: 'Bulut', icon: <CloudIcon size={14} /> },
  { id: 'star', label: 'Yıldız (Y)', icon: <Star size={14} /> },
  { id: 'line', label: 'Çizgi (L)', icon: <Minus size={14} /> },
  { id: 'arrow', label: 'Ok (A)', icon: <ArrowRight size={14} /> },
  { id: 'arrow-double', label: 'Çift ok (Shift+A)', icon: <ArrowLeftRight size={14} /> },
  { id: 'text', label: 'Metin kutusu (M)', icon: <Type size={14} /> },
  { id: 'sticky', label: 'Yapışkan not (N)', icon: <StickyNote size={14} /> },
];

const TOOL_KEYS: Record<string, VectorTool> = {
  v: 'select',
  p: 'pencil',
  h: 'highlighter',
  r: 'rect',
  o: 'ellipse',
  t: 'triangle',
  y: 'star',
  l: 'line',
  a: 'arrow',
  m: 'text',
  n: 'sticky',
};

const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    !!target.closest('.ProseMirror'));

/**
 * Global çalışma kâğıdı üst toolbar'ının ikinci katmanı:
 * Hibrit Belge & Vektör Stüdyosu'nun tüm çizim, şekil, KaTeX formül,
 * 33 tip HD grafik, AI vektör, ISO QR kod, damga ve stil araçlarını sunar.
 */
export const HybridVectorToolbar: React.FC = () => {
  const vectorEditing = useA4EditorStore((s) => s.vectorEditing);
  const activeVectorTool = useA4EditorStore((s) => s.activeVectorTool);
  const setActiveVectorTool = useA4EditorStore((s) => s.setActiveVectorTool);
  const vectorStyle = useA4EditorStore((s) => s.vectorStyle);
  const setVectorStyle = useA4EditorStore((s) => s.setVectorStyle);
  const activePageIndex = useA4EditorStore((s) => s.activePageIndex);
  const snapToGrid = useA4EditorStore((s) => s.snapToGrid);
  const setSnapToGrid = useA4EditorStore((s) => s.setSnapToGrid);
  const showRulers = useA4EditorStore((s) => s.showRulers);
  const setShowRulers = useA4EditorStore((s) => s.setShowRulers);
  const setVectorLayers = useA4EditorStore((s) => s.setVectorLayers);

  const [stampsOpen, setStampsOpen] = React.useState(false);
  const [mathOpen, setMathOpen] = React.useState(false);
  const [chartOpen, setChartOpen] = React.useState(false);
  const [aiOpen, setAiOpen] = React.useState(false);
  const [qrOpen, setQrOpen] = React.useState(false);

  const imgInputRef = React.useRef<HTMLInputElement>(null);
  const svgInputRef = React.useRef<HTMLInputElement>(null);
  const toast = useToastStore();

  const activeHandle = React.useCallback(
    () => getWorksheetVectorHandle(useA4EditorStore.getState().activePageIndex),
    []
  );

  React.useEffect(() => {
    const handle = getWorksheetVectorHandle(activePageIndex);
    setVectorLayers(handle ? handle.getLayers() : []);
  }, [activePageIndex, setVectorLayers]);

  React.useEffect(() => {
    if (!vectorEditing) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (mod && key === 'd') {
        event.preventDefault();
        activeHandle()?.duplicateSelection();
        return;
      }
      if (!mod && (key === 'delete' || key === 'backspace')) {
        activeHandle()?.deleteSelection();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === 'Escape') {
        if (stampsOpen) {
          setStampsOpen(false);
          return;
        }
        activeHandle()?.clearSelection();
        setActiveVectorTool('select');
        return;
      }

      const nudge: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      const delta = nudge[event.key];
      if (delta) {
        const step = event.shiftKey ? 10 : 1;
        event.preventDefault();
        activeHandle()?.nudgeSelection(delta[0] * step, delta[1] * step);
        return;
      }

      const nextTool =
        event.shiftKey && key === 'a' ? 'arrow-double' : TOOL_KEYS[key];
      if (nextTool) {
        event.preventDefault();
        setActiveVectorTool(nextTool);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [vectorEditing, stampsOpen, activeHandle, setActiveVectorTool]);

  if (!vectorEditing) return null;

  const handleStyleChange = (patch: Partial<typeof vectorStyle>) => {
    setVectorStyle(patch);
    const layerPatch: {
      stroke?: string;
      fill?: string;
      strokeWidth?: number;
      opacity?: number;
      fontSize?: number;
    } = {};
    if (typeof patch.stroke === 'string') layerPatch.stroke = patch.stroke;
    if (typeof patch.fill === 'string') layerPatch.fill = patch.fill;
    if (typeof patch.strokeWidth === 'number') layerPatch.strokeWidth = patch.strokeWidth;
    if (typeof patch.opacity === 'number') layerPatch.opacity = patch.opacity;
    if (typeof patch.fontSize === 'number') layerPatch.fontSize = patch.fontSize;
    if (Object.keys(layerPatch).length > 0) {
      activeHandle()?.updateSelection(layerPatch);
    }
  };

  const handleInsertImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Yalnızca görsel dosyaları eklenebilir.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const handle = activeHandle();
      if (!dataUrl || !handle) {
        toast.error('Görsel eklenemedi.');
        return;
      }
      handle.addImage(dataUrl);
      toast.success('Görsel vektör katmanına eklendi.');
    };
    reader.readAsDataURL(file);
  };

  const handleImportSvgFile = async (file: File) => {
    try {
      const raw = await file.text();
      if (!raw.includes('<svg')) {
        toast.error('Geçerli bir SVG dosyası seçin.');
        return;
      }
      const sanitized = DOMPurify.sanitize(raw, { USE_PROFILES: { svg: true, svgFilters: true } });
      const handle = activeHandle();
      if (!sanitized || !sanitized.includes('<svg') || !handle) {
        toast.error('SVG vektör katmanına eklenemedi.');
        return;
      }
      handle.addSvg(sanitized, 'svg');
      toast.success('SVG vektör katmanına eklendi.');
    } catch {
      toast.error('SVG dosyası okunamadı.');
    }
  };

  return (
    <>
      <div className="w-full flex flex-wrap items-center gap-1.5 pt-1.5 mt-1 border-t border-[var(--border-color)]/70">
        {/* Çizim ve Şekil Araçları */}
        <div
          role="group"
          aria-label="Vektör araçları"
          className="flex flex-wrap items-center gap-0.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 p-1"
        >
          {DRAW_TOOLS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              title={entry.label}
              aria-label={entry.label}
              aria-pressed={activeVectorTool === entry.id}
              onClick={() => setActiveVectorTool(entry.id)}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                activeVectorTool === entry.id
                  ? 'bg-[var(--accent-color)] text-[var(--bg-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              {entry.icon}
            </button>
          ))}
          <button
            type="button"
            title="Seçimi temizle"
            aria-label="Seçimi temizle"
            onClick={() => {
              activeHandle()?.clearSelection();
              setActiveVectorTool('select');
            }}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <Eraser size={14} />
          </button>

          <div className="relative">
            <button
              type="button"
              title="Pedagojik vektör damgaları"
              onClick={() => setStampsOpen((v) => !v)}
              className={`flex h-7 items-center gap-1 rounded-lg px-2 text-[10px] font-bold transition-colors ${
                stampsOpen
                  ? 'bg-[var(--accent-color)] text-[var(--bg-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
              }`}
            >
              <Shapes size={13} />
              <span className="hidden xl:inline">Damga</span>
            </button>
            {stampsOpen && (
              <>
                <button
                  type="button"
                  aria-label="Damga menüsünü kapat"
                  className="fixed inset-0 z-30 cursor-default"
                  onClick={() => setStampsOpen(false)}
                />
                <div className="absolute left-0 top-full z-40 mt-2 w-60 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-1.5 shadow-2xl">
                  {VECTOR_STAMPS.map((stamp) => (
                    <button
                      key={stamp.id}
                      type="button"
                      onClick={() => {
                        setStampsOpen(false);
                        activeHandle()?.addSvg(stamp.svg, stamp.id);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] font-bold text-[var(--text-secondary)] hover:bg-[var(--accent-muted)] hover:text-[var(--accent-color)]"
                    >
                      <Shapes size={12} />
                      <span className="truncate">{stamp.label}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            title="Vektör katmanına görsel ekle"
            onClick={() => imgInputRef.current?.click()}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            <ImagePlus size={14} />
          </button>
          <button
            type="button"
            title="SVG vektör içe aktar"
            onClick={() => svgInputRef.current?.click()}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            <FileCode2 size={14} />
          </button>
        </div>

        {/* Zengin Eğitim Bileşenleri */}
        <div className="flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 p-1">
          <button
            type="button"
            onClick={() => setChartOpen(true)}
            title="33 tip HD matematik & veri grafiği ekle"
            className="flex h-7 items-center gap-1 rounded-lg px-2 text-[10px] font-bold text-blue-600 hover:bg-blue-500/10"
          >
            <BarChart3 size={14} />
            <span className="hidden lg:inline">Grafik</span>
          </button>
          <button
            type="button"
            onClick={() => setMathOpen(true)}
            title="KaTeX Matematik / Fen formülü ekle"
            className="flex h-7 items-center gap-1 rounded-lg px-2 text-[10px] font-bold text-indigo-600 hover:bg-indigo-500/10"
          >
            <Calculator size={14} />
            <span className="hidden lg:inline">Formül</span>
          </button>
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            title="AI ile saf SVG vektör üret"
            className="flex h-7 items-center gap-1 rounded-lg px-2 text-[10px] font-bold text-purple-600 hover:bg-purple-500/10"
          >
            <Sparkles size={14} />
            <span className="hidden lg:inline">AI Çizim</span>
          </button>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            title="Taranabilir ISO QR Kod ekle"
            className="flex h-7 items-center gap-1 rounded-lg px-2 text-[10px] font-bold text-emerald-600 hover:bg-emerald-500/10"
          >
            <QrCode size={14} />
            <span className="hidden lg:inline">QR Kod</span>
          </button>
        </div>

        {/* Çizim Stili */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--surface-glass)]/60 px-2 py-1">
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]">
            Çizgi
            <input
              type="color"
              aria-label="Çizgi rengi"
              value={vectorStyle.stroke}
              onChange={(e) => handleStyleChange({ stroke: e.target.value })}
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]">
            Dolgu
            <input
              type="color"
              aria-label="Dolgu rengi"
              value={vectorStyle.fill.startsWith('#') ? vectorStyle.fill : '#4f46e5'}
              onChange={(e) => handleStyleChange({ fill: e.target.value })}
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]">
            Kalınlık
            <input
              type="range"
              min={1}
              max={16}
              value={vectorStyle.strokeWidth}
              onChange={(e) => handleStyleChange({ strokeWidth: Number(e.target.value) })}
              className="h-1 w-14 accent-[var(--accent-color)]"
            />
          </label>
          <label className="flex items-center gap-1 text-[9px] font-bold text-[var(--text-muted)]">
            Opaklık
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={vectorStyle.opacity}
              onChange={(e) => handleStyleChange({ opacity: Number(e.target.value) })}
              className="h-1 w-12 accent-[var(--accent-color)]"
            />
          </label>
          <button
            type="button"
            title="Izgaraya yapış (Snap)"
            aria-pressed={snapToGrid}
            onClick={() => setSnapToGrid(!snapToGrid)}
            className={`flex h-6 w-6 items-center justify-center rounded ${
              snapToGrid ? 'bg-[var(--accent-color)] text-white' : 'text-[var(--text-muted)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <Magnet size={12} />
          </button>
          <button
            type="button"
            title="Cetveli göster/gizle"
            aria-pressed={showRulers}
            onClick={() => setShowRulers(!showRulers)}
            className={`flex h-6 w-6 items-center justify-center rounded ${
              showRulers ? 'bg-[var(--accent-color)] text-white' : 'text-[var(--text-muted)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <Ruler size={12} />
          </button>
          <button
            type="button"
            title="Vektör Katman Panelini Aç"
            onClick={() => {
              const store = useA4EditorStore.getState();
              store.setEditorOpen(true);
              store.setEditorTab('vector');
            }}
            className="flex h-6 items-center gap-1 rounded px-1.5 text-[9px] font-black text-[var(--accent-color)] hover:bg-[var(--accent-muted)]"
          >
            <Layers size={12} /> Katmanlar
          </button>
        </div>
      </div>

      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleInsertImageFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={svgInputRef}
        type="file"
        accept="image/svg+xml,.svg"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleImportSvgFile(f);
          e.target.value = '';
        }}
      />

      <MathFormulaModal
        isOpen={mathOpen}
        onClose={() => setMathOpen(false)}
        onInsert={(svg) => activeHandle()?.addSvg(svg, 'formula')}
        onInsertImage={(dataUrl, label) => activeHandle()?.addImage(dataUrl, label ?? 'formula')}
      />
      <ChartDiagramModal
        isOpen={chartOpen}
        onClose={() => setChartOpen(false)}
        onInsert={(svg, label) => activeHandle()?.addSvg(svg, label)}
        onInsertImage={(dataUrl, label) => activeHandle()?.addImage(dataUrl, label ?? 'grafik')}
      />
      <AIVectorModal
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        onInsert={(svg, label) => activeHandle()?.addSvg(svg, label)}
      />
      <QRCodeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        onInsert={(svg, label) => activeHandle()?.addSvg(svg, label)}
      />
    </>
  );
};
