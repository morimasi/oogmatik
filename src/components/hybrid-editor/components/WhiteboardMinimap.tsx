import React from 'react';
import { WHITEBOARD_WIDTH, WHITEBOARD_HEIGHT, type LayerInfo } from '../types/editor.types';

export interface MinimapViewport {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface WhiteboardMinimapProps {
  layers: LayerInfo[];
  zoom: number;
  viewport?: MinimapViewport | null;
  onNavigate?: (boardX: number, boardY: number) => void;
  onClose?: () => void;
}

/**
 * Sınırsız Tahta Canlı Mini Haritası (Miro / Figma Style Minimap).
 *
 * 3000×2000 piksellik tahta üzerindeki görünür nesneleri ve aktif ekran
 * çerçevesini gösterir; tıklama/sürükleme ile tahtanın herhangi bir noktasına
 * doğrudan geçiş yapılmasını sağlar.
 */
export const WhiteboardMinimap: React.FC<WhiteboardMinimapProps> = ({
  layers,
  zoom,
  viewport,
  onNavigate,
}) => {
  const mapWidth = 168;
  const mapHeight = (mapWidth * WHITEBOARD_HEIGHT) / WHITEBOARD_WIDTH; // 112px
  const scaleX = mapWidth / WHITEBOARD_WIDTH;
  const scaleY = mapHeight / WHITEBOARD_HEIGHT;
  const mapRef = React.useRef<HTMLDivElement>(null);
  const draggingRef = React.useRef(false);

  const navigateFromClient = React.useCallback(
    (clientX: number, clientY: number) => {
      if (!onNavigate || !mapRef.current) return;
      const rect = mapRef.current.getBoundingClientRect();
      const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const relY = Math.max(0, Math.min(rect.height, clientY - rect.top));
      onNavigate((relX / rect.width) * WHITEBOARD_WIDTH, (relY / rect.height) * WHITEBOARD_HEIGHT);
    },
    [onNavigate]
  );

  React.useEffect(() => {
    const handleMove = (event: MouseEvent) => {
      if (draggingRef.current) navigateFromClient(event.clientX, event.clientY);
    };
    const handleUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [navigateFromClient]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onNavigate || !viewport) return;
    const step = event.shiftKey ? 300 : 120;
    const cx = viewport.left + viewport.width / 2;
    const cy = viewport.top + viewport.height / 2;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      onNavigate(Math.max(0, cx - step), cy);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      onNavigate(Math.min(WHITEBOARD_WIDTH, cx + step), cy);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      onNavigate(cx, Math.max(0, cy - step));
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      onNavigate(cx, Math.min(WHITEBOARD_HEIGHT, cy + step));
    } else if (event.key === 'Home') {
      event.preventDefault();
      onNavigate(WHITEBOARD_WIDTH / 2, WHITEBOARD_HEIGHT / 2);
    }
  };

  return (
    <div
      className="no-print pointer-events-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)]/95 p-1.5 shadow-xl backdrop-blur select-none"
      aria-label="Tahta mini haritası"
    >
      <div className="flex items-center justify-between pb-1 px-0.5 text-[8px] font-black uppercase tracking-wider text-[var(--text-muted)]">
        <span>Tahta Haritası</span>
        <span>%{Math.round(zoom * 100)}</span>
      </div>
      <div
        ref={mapRef}
        role={onNavigate ? 'button' : undefined}
        tabIndex={onNavigate ? 0 : undefined}
        aria-label="Tahta üzerinde konuma git"
        onKeyDown={handleKeyDown}
        onMouseDown={(e) => {
          draggingRef.current = true;
          navigateFromClient(e.clientX, e.clientY);
        }}
        className="relative cursor-crosshair overflow-hidden rounded-lg border border-[var(--border-color)] bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-color)]"
        style={{ width: mapWidth, height: mapHeight }}
      >
        {layers
          .filter((layer) => layer.visible)
          .map((layer) => {
            const x = Math.max(0, Math.min(mapWidth, layer.x * scaleX));
            const y = Math.max(0, Math.min(mapHeight, layer.y * scaleY));
            const w = Math.max(2, Math.min(mapWidth, layer.width * scaleX));
            const h = Math.max(2, Math.min(mapHeight, layer.height * scaleY));

            return (
              <div
                key={layer.id}
                className="pointer-events-none absolute rounded-[1px] bg-indigo-500/65"
                style={{
                  left: x,
                  top: y,
                  width: w,
                  height: h,
                }}
              />
            );
          })}

        {viewport && (
          <div
            className="pointer-events-none absolute rounded-[2px] border-2 border-indigo-600 bg-indigo-500/10"
            style={{
              left: Math.max(0, Math.min(mapWidth - 8, viewport.left * scaleX)),
              top: Math.max(0, Math.min(mapHeight - 8, viewport.top * scaleY)),
              width: Math.max(8, Math.min(mapWidth, viewport.width * scaleX)),
              height: Math.max(8, Math.min(mapHeight, viewport.height * scaleY)),
            }}
          />
        )}
      </div>
    </div>
  );
};
