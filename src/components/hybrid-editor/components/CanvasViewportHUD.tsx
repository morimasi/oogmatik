import React from 'react';
import {
  Grid3x3,
  Hand,
  Magnet,
  Maximize,
  Minus,
  MousePointerClick,
  Plus,
  Ruler,
  ScanSearch,
} from 'lucide-react';
import { MAX_ZOOM, MIN_ZOOM, clamp } from '../types/editor.types';

const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3];

export interface CanvasViewportHUDProps {
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  onFit: () => void;
  panMode: boolean;
  onTogglePanMode: () => void;
  wheelZoomEnabled: boolean;
  onToggleWheelZoom: () => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  snapToGrid: boolean;
  onToggleSnapToGrid: () => void;
  onResetViewport?: () => void;
  isWhiteboard?: boolean;
}

/**
 * Figma / Canva / Miro standardında yüzen (floating) tuval kontrol çubuğu.
 * Alt-sol köşede sabit durur; zoom presetleri, sayfaya sığdırma, el aracı (pan),
 * tekerlek davranışı ve kılavuz/ızgara kontrollerini tek tıkta sunar.
 */
export const CanvasViewportHUD: React.FC<CanvasViewportHUDProps> = ({
  zoom,
  onZoomChange,
  onFit,
  panMode,
  onTogglePanMode,
  wheelZoomEnabled,
  onToggleWheelZoom,
  showRulers,
  onToggleRulers,
  snapToGrid,
  onToggleSnapToGrid,
  onResetViewport,
  isWhiteboard = false,
}) => {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const hudRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (event: MouseEvent) => {
      if (hudRef.current && !hudRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const stepZoom = (delta: number) => {
    const next = clamp(Math.round((zoom + delta) * 100) / 100, MIN_ZOOM, MAX_ZOOM);
    onZoomChange(next);
  };

  const percent = Math.round(zoom * 100);

  return (
    <div
      ref={hudRef}
      className="no-print pointer-events-auto absolute bottom-3 left-3 z-40 flex items-center gap-0.5 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-paper)]/95 p-1 shadow-xl backdrop-blur-md"
      role="toolbar"
      aria-label="Tuval görünüm kontrolleri"
    >
      <button
        type="button"
        onClick={onTogglePanMode}
        aria-pressed={panMode}
        title="El aracı / Kaydırma modu (veya Space + sürükle / Orta tuş)"
        className={`flex h-7 w-7 items-center justify-center rounded-xl transition-colors ${
          panMode
            ? 'bg-[var(--accent-color)] text-[var(--bg-primary)] shadow-sm'
            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
        }`}
      >
        <Hand size={13} />
      </button>

      <button
        type="button"
        onClick={onToggleWheelZoom}
        aria-pressed={wheelZoomEnabled}
        title={
          wheelZoomEnabled
            ? 'Fare tekerleği doğrudan yakınlaştırır (tıklayarak kaydırmaya geç)'
            : 'Fare tekerleği sayfayı kaydırır (Ctrl+tekerlek her zaman yakınlaştırır)'
        }
        className={`flex h-7 items-center gap-1 rounded-xl px-1.5 text-[9px] font-black uppercase tracking-wider transition-colors ${
          wheelZoomEnabled
            ? 'bg-indigo-500/15 text-indigo-600'
            : 'text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]'
        }`}
      >
        <ScanSearch size={12} />
        <span className="hidden sm:inline">{wheelZoomEnabled ? 'Tekerlek: Zoom' : 'Tekerlek: Kaydır'}</span>
      </button>

      <span className="mx-0.5 h-4 w-px bg-[var(--border-color)]" />

      <button
        type="button"
        onClick={() => stepZoom(-0.1)}
        disabled={zoom <= MIN_ZOOM}
        aria-label="Uzaklaştır"
        title="Uzaklaştır"
        className="flex h-7 w-7 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-elevated)] disabled:opacity-35"
      >
        <Minus size={13} />
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          title="Yakınlaştırma oranı seç"
          className="flex h-7 min-w-[48px] items-center justify-center rounded-xl px-1.5 font-mono text-[10px] font-black text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-elevated)]"
        >
          %{percent}
        </button>

        {menuOpen && (
          <div className="absolute bottom-9 left-1/2 z-50 w-28 -translate-x-1/2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)] p-1 shadow-2xl">
            {ZOOM_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onZoomChange(preset);
                  setMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${
                  Math.abs(zoom - preset) < 0.02
                    ? 'bg-[var(--accent-muted)] text-[var(--accent-color)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <span>%{Math.round(preset * 100)}</span>
                {preset === 1 && <span className="text-[8px] opacity-60">Gerçek</span>}
              </button>
            ))}
            <div className="my-1 h-px bg-[var(--border-color)]" />
            <button
              type="button"
              onClick={() => {
                onFit();
                setMenuOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-[10px] font-bold text-[var(--accent-color)] hover:bg-[var(--accent-muted)]"
            >
              <span>Sığdır</span>
              <span className="font-mono text-[8px] opacity-70">Ctrl+0</span>
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => stepZoom(0.1)}
        disabled={zoom >= MAX_ZOOM}
        aria-label="Yakınlaştır"
        title="Yakınlaştır"
        className="flex h-7 w-7 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-elevated)] disabled:opacity-35"
      >
        <Plus size={13} />
      </button>

      <button
        type="button"
        onClick={onFit}
        title="Sayfaya sığdır (Ctrl+0)"
        aria-label="Sayfaya sığdır"
        className="flex h-7 w-7 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-elevated)]"
      >
        <Maximize size={13} />
      </button>

      {isWhiteboard && onResetViewport && (
        <button
          type="button"
          onClick={onResetViewport}
          title="Tahta görünümünü sıfırla"
          aria-label="Tahta görünümünü sıfırla"
          className="flex h-7 w-7 items-center justify-center rounded-xl text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-elevated)]"
        >
          <MousePointerClick size={13} />
        </button>
      )}

      {!isWhiteboard && (
        <>
          <span className="mx-0.5 h-4 w-px bg-[var(--border-color)]" />
          <button
            type="button"
            onClick={onToggleRulers}
            aria-pressed={showRulers}
            title="Cetvelleri aç / kapat"
            aria-label="Cetvelleri aç veya kapat"
            className={`flex h-7 w-7 items-center justify-center rounded-xl transition-colors ${
              showRulers
                ? 'bg-[var(--accent-muted)] text-[var(--accent-color)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <Ruler size={13} />
          </button>
        </>
      )}

      <button
        type="button"
        onClick={onToggleSnapToGrid}
        aria-pressed={snapToGrid}
        title="Izgaraya yapıştır (Snap to Grid)"
        aria-label="Izgaraya yapıştır"
        className={`flex h-7 w-7 items-center justify-center rounded-xl transition-colors ${
          snapToGrid
            ? 'bg-[var(--accent-muted)] text-[var(--accent-color)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
        }`}
      >
        {snapToGrid ? <Magnet size={13} /> : <Grid3x3 size={13} />}
      </button>
    </div>
  );
};

export default CanvasViewportHUD;
