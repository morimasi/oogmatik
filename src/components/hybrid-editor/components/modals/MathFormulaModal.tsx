import React, { useState, useMemo, useRef } from 'react';
import { X, Check, Calculator, Sparkles, Loader2 } from 'lucide-react';
import { toPng } from 'html-to-image';
import 'katex/dist/katex.min.css';
import { renderLatexToHtml, renderLatexToSvg, QUICK_FORMULAS } from '../../utils/mathRenderer';

interface MathFormulaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (svgContent: string) => void;
  onInsertImage?: (dataUrl: string, label?: string) => void;
}

const SNIPPETS = [
  { label: 'a/b', snippet: '\\frac{}{}' },
  { label: '√x', snippet: '\\sqrt{}' },
  { label: 'x²', snippet: '^{2}' },
  { label: 'x₁', snippet: '_{1}' },
  { label: 'π', snippet: '\\pi ' },
  { label: '°', snippet: '^{\\circ}' },
  { label: '×', snippet: '\\times ' },
  { label: '÷', snippet: '\\div ' },
  { label: '≤', snippet: '\\le ' },
  { label: '≥', snippet: '\\ge ' },
  { label: '≠', snippet: '\\neq ' },
  { label: '∈', snippet: '\\in ' },
];

export const MathFormulaModal: React.FC<MathFormulaModalProps> = ({
  isOpen,
  onClose,
  onInsert,
  onInsertImage,
}) => {
  const [latex, setLatex] = useState('\\frac{a}{b}');
  const [fontSize, setFontSize] = useState(28);
  const [color, setColor] = useState('#0f172a');
  const [inserting, setInserting] = useState(false);
  const previewFormulaRef = useRef<HTMLDivElement>(null);

  const preview = useMemo(() => {
    return renderLatexToHtml(latex);
  }, [latex]);

  React.useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleInsert = async () => {
    if (!preview.ok) return;
    setInserting(true);
    try {
      const node = previewFormulaRef.current;
      if (node && onInsertImage) {
        const dataUrl = await toPng(node, {
          pixelRatio: 3,
          backgroundColor: 'transparent',
          cacheBust: true,
        });
        if (dataUrl && dataUrl.startsWith('data:image/')) {
          onInsertImage(dataUrl, 'formula');
          onClose();
          return;
        }
      }
      const rect = node?.getBoundingClientRect();
      const result = renderLatexToSvg(latex, {
        fontSize,
        color,
        width: rect?.width ? Math.ceil(rect.width + 16) : undefined,
        height: rect?.height ? Math.ceil(rect.height + 16) : undefined,
      });
      if (result.ok && result.svg) {
        onInsert(result.svg);
        onClose();
      }
    } catch {
      const result = renderLatexToSvg(latex, { fontSize, color });
      if (result.ok && result.svg) {
        onInsert(result.svg);
        onClose();
      }
    } finally {
      setInserting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden text-[var(--text-primary)] font-['Lexend']">
        <header className="flex items-center justify-between border-b border-[var(--border-color)] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
              <Calculator size={18} />
            </span>
            <div>
              <h3 className="text-sm font-black tracking-tight">Matematik &amp; Fen Formülü</h3>
              <p className="text-[10px] font-bold text-[var(--text-muted)]">
                KaTeX / LaTeX ile net denklem ve sembol ekleyin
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

        <div className="p-4 space-y-3 overflow-y-auto">
          {/* Hızlı Şablonlar */}
          <div>
            <span className="mb-1.5 block text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Hızlı Formüller
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar p-1.5 rounded-xl bg-[var(--bg-secondary)]/50 border border-[var(--border-color)]">
              {QUICK_FORMULAS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setLatex(item.latex)}
                  className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-paper)] px-2 py-1 text-[10px] font-bold hover:border-indigo-500 hover:text-indigo-600 transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sembol Ekleme Çubuğu */}
          <div>
            <span className="mb-1 block text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Sembol Ekle
            </span>
            <div className="flex flex-wrap gap-1">
              {SNIPPETS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setLatex((prev) => `${prev}${item.snippet}`)}
                  className="h-7 min-w-8 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 text-xs font-bold hover:border-indigo-500 hover:text-indigo-600 transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* LaTeX Input */}
          <div>
            <label className="mb-1 block text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              LaTeX Kodu
            </label>
            <textarea
              value={latex}
              onChange={(e) => setLatex(e.target.value)}
              rows={3}
              placeholder="LaTeX kodunu buraya yazın..."
              className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-2.5 text-xs font-mono outline-none focus:border-indigo-500"
            />
          </div>

          {/* Ayarlar */}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-bold">
              <span>Punto:</span>
              <input
                type="number"
                min={14}
                max={72}
                value={fontSize}
                onChange={(e) => setFontSize(Math.max(14, Math.min(72, Number(e.target.value) || 28)))}
                className="h-8 w-16 rounded-lg border border-[var(--border-color)] bg-[var(--bg-secondary)] px-2 text-xs font-bold outline-none"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-bold">
              <span>Renk:</span>
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-8 w-8 cursor-pointer rounded-lg border-0 bg-transparent p-0"
              />
            </label>
          </div>

          {/* Canlı Önizleme */}
          <div>
            <span className="mb-1.5 flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              <Sparkles size={11} className="text-amber-500" /> Canlı Önizleme
            </span>
            <div className="flex min-h-[84px] items-center justify-center rounded-xl border border-dashed border-[var(--border-color)] bg-white p-3 text-slate-900 shadow-inner overflow-x-auto">
              {preview.ok && preview.html ? (
                <div
                  ref={previewFormulaRef}
                  className="inline-block px-3 py-1.5"
                  style={{ fontSize: `${fontSize}px`, color }}
                  dangerouslySetInnerHTML={{ __html: preview.html }}
                />
              ) : (
                <span className="text-xs text-rose-500 font-bold">
                  {preview.error || 'Geçersiz LaTeX sözdizimi'}
                </span>
              )}
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-[var(--border-color)] px-4 py-3 bg-[var(--bg-secondary)]/30">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--border-color)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
          >
            İptal
          </button>
          <button
            type="button"
            onClick={() => void handleInsert()}
            disabled={!preview.ok || inserting}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-md hover:bg-indigo-700 disabled:opacity-50"
          >
            {inserting ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Tuvale Ekle
          </button>
        </footer>
      </div>
    </div>
  );
};
