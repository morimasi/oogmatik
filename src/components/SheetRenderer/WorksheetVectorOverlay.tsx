import React from 'react';
import { VectorCanvas } from '../hybrid-editor/components/VectorCanvas';
import {
  A4_HEIGHT,
  A4_WIDTH,
  emptySnapshot,
  type CanvasSnapshot,
  type VectorCanvasHandle,
} from '../hybrid-editor/types/editor.types';
import { useA4EditorStore } from '../../store/useA4EditorStore';

const vectorHandles = new Map<number, VectorCanvasHandle>();

export const getWorksheetVectorHandle = (pageIndex: number): VectorCanvasHandle | null =>
  vectorHandles.get(pageIndex) ?? null;

export const discardAllWorksheetVectorSelections = (): void => {
  vectorHandles.forEach((handle) => {
    try {
      handle.clearSelection();
    } catch {
      // Tuval henüz hazır değilse yok say
    }
  });
};

const snapshotHasObjects = (snapshot?: CanvasSnapshot): boolean => {
  if (!snapshot?.json) return false;
  try {
    const parsed = JSON.parse(snapshot.json) as { objects?: unknown[] };
    return Array.isArray(parsed.objects) && parsed.objects.length > 0;
  } catch {
    return false;
  }
};

interface WorksheetVectorOverlayProps {
  pageIndex: number;
  snapshot?: CanvasSnapshot;
}

/**
 * Global çalışma kâğıdı sayfalarının (`.worksheet-page`) üzerine bindirilen
 * şeffaf Fabric.js vektör/çizim katmanı.
 *
 * - `ResizeObserver` ile üst `.worksheet-page` boyutlarını (A4, Extreme_Dikey,
 *   Letter, dikey/yatay) milimetrik izler.
 * - Yalnızca `vectorEditing` açıkken veya sayfada kayıtlı vektör nesnesi
 *   varken tuvali mount eder.
 * - `vectorEditing` kapalıyken `pointer-events: none` kalır; alttaki blok ve
 *   şablon düzenlemelerini asla engellemez.
 */
export const WorksheetVectorOverlay: React.FC<WorksheetVectorOverlayProps> = ({
  pageIndex,
  snapshot,
}) => {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState<{ width: number; height: number }>({
    width: snapshot?.width || A4_WIDTH,
    height: snapshot?.height || A4_HEIGHT,
  });

  const vectorEditing = useA4EditorStore((s) => s.vectorEditing);
  const activeVectorTool = useA4EditorStore((s) => s.activeVectorTool);
  const setActiveVectorTool = useA4EditorStore((s) => s.setActiveVectorTool);
  const vectorStyle = useA4EditorStore((s) => s.vectorStyle);
  const activePageIndex = useA4EditorStore((s) => s.activePageIndex);
  const isPrintPreview = useA4EditorStore((s) => s.isPrintPreview);
  const snapToGrid = useA4EditorStore((s) => s.snapToGrid);
  const setVectorLayers = useA4EditorStore((s) => s.setVectorLayers);
  const setSelectedVectorIds = useA4EditorStore((s) => s.setSelectedVectorIds);
  const updatePageVectorOverlay = useA4EditorStore((s) => s.updatePageVectorOverlay);

  const hasObjects = React.useMemo(() => snapshotHasObjects(snapshot), [snapshot]);
  const shouldMount = vectorEditing || hasObjects;
  const isInteractive = vectorEditing && !isPrintPreview && activePageIndex === pageIndex;

  React.useEffect(() => {
    const el = containerRef.current?.parentElement;
    if (!el) return undefined;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(el.clientWidth || rect.width || A4_WIDTH);
      const h = Math.round(el.clientHeight || rect.height || A4_HEIGHT);
      if (w > 100 && h > 100) {
        setSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      }
    };

    updateSize();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    if (isPrintPreview) {
      discardAllWorksheetVectorSelections();
    }
  }, [isPrintPreview]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onBeforePrint = () => discardAllWorksheetVectorSelections();
    window.addEventListener('beforeprint', onBeforePrint);
    return () => window.removeEventListener('beforeprint', onBeforePrint);
  }, []);

  if (!shouldMount) {
    return <div ref={containerRef} className="pointer-events-none absolute inset-0 z-20" aria-hidden />;
  }

  const effectiveSnapshot = snapshot ?? emptySnapshot(size.width, size.height);

  return (
    <div
      ref={containerRef}
      className="worksheet-vector-overlay absolute inset-0 z-20 overflow-hidden"
      style={{ pointerEvents: isInteractive ? 'auto' : 'none' }}
    >
      <VectorCanvas
        ref={(handle) => {
          if (handle) vectorHandles.set(pageIndex, handle);
          else vectorHandles.delete(pageIndex);
        }}
        mode="document"
        width={size.width}
        height={size.height}
        zoom={1}
        tool={isInteractive ? activeVectorTool : 'select'}
        snapToGrid={snapToGrid}
        style={vectorStyle}
        snapshot={effectiveSnapshot}
        onSnapshotChange={(nextSnapshot) => updatePageVectorOverlay(pageIndex, nextSnapshot)}
        onLayersChange={(layers) => {
          if (useA4EditorStore.getState().activePageIndex === pageIndex) {
            setVectorLayers(layers);
          }
        }}
        onSelectionChange={(ids) => {
          if (useA4EditorStore.getState().activePageIndex === pageIndex) {
            setSelectedVectorIds(ids);
          }
        }}
        onZoomChange={() => undefined}
        onToolConsumed={() => setActiveVectorTool('select')}
      />
    </div>
  );
};
