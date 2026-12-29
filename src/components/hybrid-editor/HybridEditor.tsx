import React from 'react';
import type { Editor } from '@tiptap/react';
import { FileText, Layers, PenLine, Save } from 'lucide-react';
import DOMPurify from 'isomorphic-dompurify';
import { RichTextBlock } from './components/RichTextBlock';
import { VectorCanvas } from './components/VectorCanvas';
import { TopToolbar } from './components/TopToolbar';
import { LayersAndPropertiesPanel } from './components/LayersAndPropertiesPanel';
import { CollaborationBar } from './components/CollaborationBar';
import { LiveCursorsOverlay } from './components/LiveCursorsOverlay';
import { A4Ruler } from './components/A4Ruler';
import { MathFormulaModal } from './components/modals/MathFormulaModal';
import { AIVectorModal } from './components/modals/AIVectorModal';
import { QRCodeModal } from './components/modals/QRCodeModal';
import { ChartDiagramModal } from './components/modals/ChartDiagramModal';
import { ShortcutsModal } from './components/modals/ShortcutsModal';
import { WhiteboardMinimap, type MinimapViewport } from './components/WhiteboardMinimap';
import { CanvasViewportHUD } from './components/CanvasViewportHUD';
import { PageStrip } from './components/PageStrip';
import { exportDocumentToMarkdown } from './utils/markdownExport';
import { importPdfToHybridPages } from './utils/pdfImportService';
import { useEditorHistory, useEditorShortcuts } from './hooks/useEditorHistory';
import { useHybridCollaboration } from './hooks/useHybridCollaboration';
import {
  computeAnchoredScroll,
  computeWheelZoom,
  observeFitViewport,
} from './embeddedZoom';
import {
  captureElementToPng,
  downloadPngDataUrl,
  exportDataUrlToPdf,
  exportDocumentToDocx,
  exportElementToPng,
  exportVectorPdf,
  exportHybridJson,
  exportSvgFile,
  parseHybridDocumentJson,
} from './utils/exportEngine';
import {
  countDocumentWords,
  getBackgroundPatternStyle,
  type HybridTemplate,
} from './utils/documentTemplates';
import { hasRichTextContent } from './utils/objectAlignment';
import type { VectorStamp } from './utils/vectorStamps';
import {
  A4_HEIGHT,
  A4_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
  WHITEBOARD_HEIGHT,
  WHITEBOARD_WIDTH,
  clamp,
  createEmptyDocument,
  createEmptyPage,
  type BackgroundPattern,
  type CanvasSnapshot,
  type HybridDocumentSchema,
  type HybridObjectSpec,
  type HybridPage,
  type LayerInfo,
  type VectorCanvasHandle,
  type VectorTool,
  readSnapshotObjects,
} from './types/editor.types';

export interface HybridCollaborationOptions {
  /** 4–12 karakterlik oda kodu; paylaşan kişi üretir, katılanlar aynı kodu girer. */
  roomId: string;
  userId: string;
  displayName: string;
}

export interface HybridEditorProps {
  initialDocument?: HybridDocumentSchema;
  onDocumentChange?: (document: HybridDocumentSchema) => void;
  onSave?: (document: HybridDocumentSchema) => void | Promise<void>;
  title?: string;
  className?: string;
  height?: number | string;
  /**
   * Gömülü mod: çalışma kâğıdı görünümünün içinde açılır. Kompakt başlar
   * (katman paneli ve mini harita kapalı), tam ekran davranışı değişmez.
   */
  embedded?: boolean;
  /** Verilirse editör gerçek zamanlı odaya bağlanır (canlı imleç + belge senkronu). */
  collaboration?: HybridCollaborationOptions;
  onCollaborationLeave?: () => void;
  onCopyRoomLink?: (roomId: string) => void;
  /**
   * Jeneratör katmanı artımlı senkronu. İmza değişince yalnız `generator`
   * katmanı tazelenir; tuval yeniden mount edilmediği için kullanıcı
   * eklemeleri ve geri alma yığını korunur (tek Ctrl+Z geri alır).
   */
  generatorSync?: { signature: string; pages: HybridObjectSpec[][] };
}

type Notice = { kind: 'success' | 'error' | 'info'; message: string } | null;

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
 * Hibrit Belge ve Vektör Editörü.
 *
 * Üç çalışma yüzeyi tek çatı altında:
 * 1. A4 belge — Tiptap akan metni + sayfa üzerine bindirilen Fabric vektör katmanı
 * 2. Sınırsız tahta — pan/zoom, şekiller, yapışkan notlar, oklar
 * 3. Her iki yüzeyde FreeHand çizim, katman yönetimi, akıllı hizalama
 *
 * Tüm durum tek bir `HybridDocumentSchema` içinde tutulur; geri alma, JSON
 * içe/dışa aktarma ve PDF/PNG/DOCX çıktıları bu şemadan beslenir.
 */
export const HybridEditor = ({
  initialDocument,
  onDocumentChange,
  onSave,
  title,
  className = '',
  embedded = false,
  height = embedded ? '100%' : 760,
  collaboration,
  onCollaborationLeave,
  onCopyRoomLink,
  generatorSync,
}: HybridEditorProps) => {
  const [initial] = React.useState<HybridDocumentSchema>(
    () => initialDocument ?? createEmptyDocument(title ?? 'Yeni Hibrit Belge')
  );

  const history = useEditorHistory<HybridDocumentSchema>(initial, 50);
  const doc = history.present;
  const docRef = React.useRef(doc);
  docRef.current = doc;

  const [editor, setEditor] = React.useState<Editor | null>(null);
  const [tool, setTool] = React.useState<VectorTool>('select');
  const [zoom, setZoom] = React.useState(1);
  const [layers, setLayers] = React.useState<LayerInfo[]>([]);
  const [selectedLayerIds, setSelectedLayerIds] = React.useState<string[]>([]);
  const [layersOpen, setLayersOpen] = React.useState(!embedded);
  // Gömülü modda tuval doğrudan düzenlenebilir başlar; boş Tiptap katmanı
  // tıklamaları yutmadığı için nesneler hemen seçilip taşınabilir.
  const [vectorEditing, setVectorEditing] = React.useState(embedded);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<Notice>(null);
  const [showRulers, setShowRulers] = React.useState(false);
  const [snapToGrid, setSnapToGrid] = React.useState(false);
  const [mathModalOpen, setMathModalOpen] = React.useState(false);
  const [aiVectorModalOpen, setAiVectorModalOpen] = React.useState(false);
  const [qrModalOpen, setQrModalOpen] = React.useState(false);
  const [chartModalOpen, setChartModalOpen] = React.useState(false);
  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [showMinimap, setShowMinimap] = React.useState(!embedded);
  const [minimapViewport, setMinimapViewport] = React.useState<MinimapViewport | null>(null);
  const [isDragOver, setIsDragOver] = React.useState(false);
  const [panMode, setPanMode] = React.useState(false);
  const [wheelZoomEnabled, setWheelZoomEnabled] = React.useState(true);
  const [isStagePanning, setIsStagePanning] = React.useState(false);
  const [readingTint, setReadingTint] = React.useState(false);

  const userZoomedRef = React.useRef(false);
  const zoomRef = React.useRef(zoom);
  zoomRef.current = zoom;
  const stagePanRef = React.useRef<{
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);

  const scrollStageRef = React.useRef<HTMLDivElement>(null);
  const pageHandles = React.useRef(new Map<string, VectorCanvasHandle | null>());
  const whiteboardHandle = React.useRef<VectorCanvasHandle | null>(null);
  const pageElements = React.useRef(new Map<string, HTMLDivElement>());
  const generatorSyncingRef = React.useRef(false);
  const lastGeneratorSyncRef = React.useRef(initial.generatorSource?.signature ?? '');

  const activePage: HybridPage =
    doc.pages.find((page) => page.id === doc.activePageId) ?? doc.pages[0];
  const isWhiteboard = doc.mode === 'whiteboard';
  const surfaceId: string | null = isWhiteboard ? null : activePage.id;

  const replaceDocument = history.replace;
  const applyRemoteDocument = React.useCallback(
    (remote: HybridDocumentSchema) => {
      // Uzak içerik geri alma yığınına yazılmaz: Ctrl+Z yerel çalışmayı geri alır.
      replaceDocument(remote);
    },
    [replaceDocument]
  );

  const collaborationEnabled = !!collaboration?.roomId;
  const collab = useHybridCollaboration({
    enabled: collaborationEnabled,
    roomId: collaboration?.roomId ?? '',
    userId: collaboration?.userId ?? '',
    displayName: collaboration?.displayName ?? '',
    document: doc,
    onRemoteDocument: applyRemoteDocument,
  });
  const { publishCursor, publishSelection } = collab;

  React.useEffect(() => {
    if (onDocumentChange) onDocumentChange(doc);
  }, [doc, onDocumentChange]);

  /* Yüzey değişince imleç sıfırlanır; eski sayfada asılı kalmaz. */
  React.useEffect(() => {
    if (!collaborationEnabled) return;
    publishCursor(null, surfaceId);
    publishSelection([], surfaceId);
  }, [surfaceId, collaborationEnabled, publishCursor, publishSelection]);

  React.useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const notify = React.useCallback((result: { ok: boolean; message: string }) => {
    setNotice({ kind: result.ok ? 'success' : 'error', message: result.message });
  }, []);

  const commitDoc = React.useCallback(
    (updater: (current: HybridDocumentSchema) => HybridDocumentSchema, coalesceKey?: string) => {
      const current = docRef.current;
      const next = updater(current);
      if (next === current) return;
      history.commit(
        { ...next, updatedAt: new Date().toISOString() },
        coalesceKey ? { coalesceKey } : undefined
      );
    },
    [history]
  );

  const updateActivePage = React.useCallback(
    (
      updater: (page: HybridPage) => HybridPage,
      coalesceKey?: string
    ) => {
      commitDoc(
        (current) => ({
          ...current,
          pages: current.pages.map((page) =>
            page.id === current.activePageId ? updater(page) : page
          ),
        }),
        coalesceKey
      );
    },
    [commitDoc]
  );

  const activeHandle = React.useCallback((): VectorCanvasHandle | null => {
    if (docRef.current.mode === 'whiteboard') return whiteboardHandle.current;
    const activeId = docRef.current.activePageId;
    return pageHandles.current.get(activeId) ?? null;
  }, []);

  React.useEffect(() => {
    const handle = activeHandle();
    if (handle) {
      setLayers(handle.getLayers());
    }
    return () => {};
  }, [doc.activePageId, doc.mode, activeHandle]);

  const updateMinimapViewport = React.useCallback(() => {
    const el = scrollStageRef.current;
    if (!el || docRef.current.mode !== 'whiteboard') {
      setMinimapViewport(null);
      return;
    }
    const safeZoom = Math.max(MIN_ZOOM, zoom);
    setMinimapViewport({
      left: el.scrollLeft / safeZoom,
      top: el.scrollTop / safeZoom,
      width: el.clientWidth / safeZoom,
      height: el.clientHeight / safeZoom,
    });
  }, [zoom]);

  const centerWhiteboardScroll = React.useCallback(() => {
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      const el = scrollStageRef.current;
      if (!el) return;
      el.scrollLeft = Math.max(0, Math.round((WHITEBOARD_WIDTH - el.clientWidth) / 2));
      el.scrollTop = Math.max(0, Math.round((WHITEBOARD_HEIGHT - el.clientHeight) / 2));
      updateMinimapViewport();
    });
  }, [updateMinimapViewport]);

  React.useEffect(() => {
    if (isWhiteboard) {
      updateMinimapViewport();
    } else {
      setMinimapViewport(null);
    }
  }, [isWhiteboard, zoom, layersOpen, updateMinimapViewport]);

  const applyUserZoom = React.useCallback((nextZoom: number) => {
    userZoomedRef.current = true;
    const clamped = clamp(Math.round(nextZoom * 100) / 100, MIN_ZOOM, MAX_ZOOM);
    setZoom((prev) => (Math.abs(prev - clamped) < 0.005 ? prev : clamped));
  }, []);

  React.useEffect(() => {
    const el = scrollStageRef.current;
    if (!el) return undefined;
    const onWheel = (event: WheelEvent) => {
      const shouldZoom =
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (wheelZoomEnabled && (vectorEditing || isWhiteboard));
      if (!shouldZoom) return;
      event.preventDefault();
      event.stopPropagation();

      const prevZoom = zoomRef.current;
      const nextZoom = computeWheelZoom(prevZoom, event.deltaY, MIN_ZOOM, MAX_ZOOM);
      if (Math.abs(nextZoom - prevZoom) < 0.005) return;

      userZoomedRef.current = true;
      const rect = el.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;
      const anchored = computeAnchoredScroll({
        scrollLeft: el.scrollLeft,
        scrollTop: el.scrollTop,
        pointerX,
        pointerY,
        prevZoom,
        nextZoom,
      });
      zoomRef.current = nextZoom;
      setZoom(nextZoom);
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          el.scrollLeft = anchored.scrollLeft;
          el.scrollTop = anchored.scrollTop;
        });
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [isWhiteboard, vectorEditing, wheelZoomEnabled]);

  const handleStageMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollStageRef.current;
    if (!el) return;
    const isMiddleButton = event.button === 1;
    if (!isMiddleButton && !(panMode && event.button === 0)) return;
    event.preventDefault();
    event.stopPropagation();
    stagePanRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    setIsStagePanning(true);
  };

  React.useEffect(() => {
    if (!isStagePanning) return undefined;
    const onMove = (event: MouseEvent) => {
      const state = stagePanRef.current;
      const el = scrollStageRef.current;
      if (!state || !el) return;
      el.scrollLeft = state.scrollLeft - (event.clientX - state.startX);
      el.scrollTop = state.scrollTop - (event.clientY - state.startY);
    };
    const onUp = () => {
      stagePanRef.current = null;
      setIsStagePanning(false);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isStagePanning]);

  const handleUndo = React.useCallback(() => history.undo(), [history]);
  const handleRedo = React.useCallback(() => history.redo(), [history]);

  useEditorShortcuts({
    onUndo: handleUndo,
    onRedo: handleRedo,
    onDelete: () => activeHandle()?.deleteSelection(),
    onDuplicate: () => activeHandle()?.duplicateSelection(),
  });

  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === '?') {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }
      if (event.key === 'Escape') {
        activeHandle()?.clearSelection();
        setTool('select');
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
        const handle = activeHandle();
        if (handle) {
          event.preventDefault();
          handle.nudgeSelection(delta[0] * step, delta[1] * step);
        }
        return;
      }
      const nextTool =
        event.shiftKey && event.key.toLowerCase() === 'a'
          ? 'arrow-double'
          : TOOL_KEYS[event.key.toLowerCase()];
      if (!nextTool) return;
      event.preventDefault();
      setTool(nextTool);
      if (nextTool !== 'select') setVectorEditing(true);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeHandle]);

  /* ------------------------------ Sayfa işlemleri ----------------------------- */
  const addPage = () => {
    const page = createEmptyPage(docRef.current.pages.length);
    commitDoc((current) => ({
      ...current,
      pages: [...current.pages, page],
      activePageId: page.id,
    }));
    setSelectedLayerIds([]);
    setLayers([]);
    setEditor(null);
  };

  const deletePage = () => {
    const current = docRef.current;
    if (current.pages.length <= 1) {
      setNotice({ kind: 'info', message: 'Son sayfa silinemez.' });
      return;
    }
    const remaining = current.pages.filter((page) => page.id !== current.activePageId);
    commitDoc((existing) => ({
      ...existing,
      pages: remaining,
      activePageId: remaining[remaining.length - 1].id,
    }));
    setSelectedLayerIds([]);
    setLayers([]);
    setEditor(null);
  };

  const selectPage = (pageId: string) => {
    commitDoc((current) => ({ ...current, activePageId: pageId }));
    setSelectedLayerIds([]);
    setLayers([]);
    setEditor(null);
  };

  const duplicatePage = () => {
    const current = docRef.current;
    const source = current.pages.find((p) => p.id === current.activePageId) ?? current.pages[0];
    const base = createEmptyPage(current.pages.length);
    const cloned: HybridPage = {
      ...base,
      name: `${source.name} (Kopya)`,
      margins: { ...source.margins },
      background: source.background ?? 'blank',
      doc: source.doc ? (JSON.parse(JSON.stringify(source.doc)) as HybridPage['doc']) : null,
      canvas: { ...source.canvas },
    };
    commitDoc((existing) => ({
      ...existing,
      pages: [...existing.pages, cloned],
      activePageId: cloned.id,
    }));
    setSelectedLayerIds([]);
    setLayers([]);
    setEditor(null);
    setNotice({ kind: 'success', message: 'Sayfa çoğaltıldı.' });
  };

  const handleDocumentTitleChange = (nextTitle: string) => {
    commitDoc((current) => ({ ...current, title: nextTitle }), 'doc-title');
  };

  const renamePage = (pageId: string, name: string) => {
    commitDoc(
      (current) => ({
        ...current,
        pages: current.pages.map((page) => (page.id === pageId ? { ...page, name } : page)),
      }),
      `rename:${pageId}`
    );
  };

  const movePage = (pageId: string, direction: 'up' | 'down') => {
    commitDoc((current) => {
      const idx = current.pages.findIndex((p) => p.id === pageId);
      if (idx === -1) return current;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= current.pages.length) return current;
      const nextPages = [...current.pages];
      const [moved] = nextPages.splice(idx, 1);
      nextPages.splice(targetIdx, 0, moved);
      return { ...current, pages: nextPages };
    });
  };

  const fitDocumentZoom = React.useCallback((force = false) => {
    if (force) userZoomedRef.current = false;
    else if (userZoomedRef.current) return;

    const el = scrollStageRef.current;
    if (!el) {
      setZoom(1);
      return;
    }
    const viewport = el.parentElement ?? el;
    const availW = Math.max(320, viewport.clientWidth - (layersOpen ? 340 : 64));
    const availH = Math.max(320, viewport.clientHeight - 96);
    const fit = Math.min(availW / A4_WIDTH, availH / A4_HEIGHT, 1.15);
    const next = clamp(Math.round(fit * 100) / 100, MIN_ZOOM, MAX_ZOOM);
    setZoom((prev) => (Math.abs(prev - next) < 0.02 ? prev : next));
  }, [layersOpen]);

  /*
   * Gömülü modda A4 sayfa açılışta panel boyutuna sığdırılır; kullanıcı elle
   * zoom yaptığında ResizeObserver kullanıcının zoom'unu ezmez.
   */
  React.useEffect(() => {
    if (!embedded) return undefined;
    fitDocumentZoom(false);
    const el = scrollStageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    return observeFitViewport(el, () => fitDocumentZoom(false));
  }, [embedded, fitDocumentZoom]);

  const handlePrint = () => {
    if (isWhiteboard) {
      setNotice({ kind: 'info', message: 'Tahta baskı için A4 yatay PDF olarak hazırlanıyor…' });
      void handleExportPdf();
      return;
    }
    window.print();
  };

  const currentBackground: BackgroundPattern = isWhiteboard
    ? (doc.whiteboard.background ?? 'blank')
    : (activePage.background ?? 'blank');

  const handleBackgroundChange = (pattern: BackgroundPattern) => {
    if (docRef.current.mode === 'whiteboard') {
      commitDoc(
        (current) => ({
          ...current,
          whiteboard: { ...current.whiteboard, background: pattern },
        }),
        'bg:whiteboard'
      );
      return;
    }
    updateActivePage((page) => ({ ...page, background: pattern }), `bg:${activePage.id}`);
  };

  /* --------------------------- İçerik senkronizasyonu -------------------------- */
  const handlePageDocChange = React.useCallback(
    (pageId: string, nextDoc: NonNullable<HybridPage['doc']>) => {
      commitDoc(
        (current) => ({
          ...current,
          pages: current.pages.map((page) =>
            page.id === pageId ? { ...page, doc: nextDoc } : page
          ),
        }),
        `doc:${pageId}`
      );
    },
    [commitDoc]
  );

  const handleCanvasSnapshot = React.useCallback(
    (pageId: string, snapshot: CanvasSnapshot) => {
      commitDoc(
        (current) => ({
          ...current,
          pages: current.pages.map((page) =>
            page.id === pageId ? { ...page, canvas: snapshot } : page
          ),
        }),
        generatorSyncingRef.current ? 'generator-sync' : `canvas:${pageId}`
      );
    },
    [commitDoc]
  );

  /*
   * Artımlı jeneratör senkronu: sayfa sayısı korunuyorsa tuval yeniden mount
   * edilmez. Her sayfada yalnız `generator` katmanı tazelenir; anlık görüntü
   * commit'leri `generator-sync` anahtarıyla birleştiği için tek Ctrl+Z
   * üretim öncesi duruma döner.
   */
  React.useEffect(() => {
    if (!generatorSync) return undefined;
    if (generatorSync.signature === lastGeneratorSyncRef.current) return undefined;
    lastGeneratorSyncRef.current = generatorSync.signature;
    const current = docRef.current;
    if (current.mode !== 'document') return undefined;

    generatorSyncingRef.current = true;
    const pageCountChanged = generatorSync.pages.length !== current.pages.length;
    current.pages.forEach((page, index) => {
      const handle = pageHandles.current.get(page.id);
      if (!handle) return;
      const newGenPages = generatorSync.pages[index];
      if (!Array.isArray(newGenPages)) return;
      handle.replaceLayerByOrigin('generator', newGenPages);
    });
    if (pageCountChanged) {
      lastGeneratorSyncRef.current = generatorSync.signature;
    }
    const timer = window.setTimeout(() => {
      generatorSyncingRef.current = false;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [generatorSync]);

  const handleWhiteboardSnapshot = React.useCallback(
    (snapshot: CanvasSnapshot) => {
      commitDoc(
        (current) => ({ ...current, whiteboard: { ...current.whiteboard, canvas: snapshot } }),
        'canvas:whiteboard'
      );
    },
    [commitDoc]
  );

  /* --------------------------------- Çıktılar -------------------------------- */
  const collectPageDataUrls = async (): Promise<string[]> => {
    const urls: string[] = [];
    for (const page of docRef.current.pages) {
      const element = pageElements.current.get(page.id);
      if (!element) {
        urls.push('');
        continue;
      }
      try {
        urls.push(await captureElementToPng(element));
      } catch {
        urls.push('');
      }
    }
    return urls;
  };

  const handleExportPdf = async () => {
    setBusy(true);
    try {
      if (isWhiteboard) {
        const dataUrl = whiteboardHandle.current?.exportPng({ multiplier: 2 });
        if (!dataUrl) {
          setNotice({ kind: 'error', message: 'Tahtada dışa aktarılacak nesne yok.' });
          return;
        }
        notify(await exportDataUrlToPdf(dataUrl, docRef.current.title, 'landscape'));
        return;
      }
      const pages = docRef.current.pages.map((page) => ({
        svg: pageHandles.current.get(page.id)?.exportSvg() ?? null,
        objects: readSnapshotObjects(page.canvas.json),
        hasRichText: hasRichTextContent(page.doc),
        hasBackgroundPattern: !!page.background && page.background !== 'blank',
        captureRaster: async (): Promise<string | null> => {
          const element = pageElements.current.get(page.id);
          if (!element) return null;
          try {
            return await captureElementToPng(element);
          } catch {
            return null;
          }
        },
      }));
      if (!pages.length) {
        setNotice({ kind: 'error', message: 'PDF için sayfa bulunamadı.' });
        return;
      }
      notify(await exportVectorPdf(pages, docRef.current.title));
    } finally {
      setBusy(false);
    }
  };

  const handleExportPng = async () => {
    setBusy(true);
    try {
      if (isWhiteboard) {
        const dataUrl = whiteboardHandle.current?.exportPng({ multiplier: 2 });
        if (!dataUrl) {
          setNotice({ kind: 'error', message: 'Tahtada dışa aktarılacak nesne yok.' });
          return;
        }
        notify(downloadPngDataUrl(dataUrl, docRef.current.title || 'hibrit-tahta'));
        return;
      }
      const element = pageElements.current.get(activePage.id);
      if (!element) {
        setNotice({ kind: 'error', message: 'Aktif sayfa bulunamadı.' });
        return;
      }
      notify(
        await exportElementToPng(element, `${docRef.current.title}-${activePage.name}`)
      );
    } finally {
      setBusy(false);
    }
  };

  const handleExportDocx = async () => {
    setBusy(true);
    try {
      const images = await collectPageDataUrls();
      notify(await exportDocumentToDocx(docRef.current, images, docRef.current.title));
    } finally {
      setBusy(false);
    }
  };

  const handleExportJson = () => {
    notify(exportHybridJson(docRef.current, docRef.current.title));
  };

  const handleExportSvg = () => {
    const svg = activeHandle()?.exportSvg();
    if (!svg) {
      setNotice({ kind: 'error', message: 'Vektör katmanında dışa aktarılacak nesne yok.' });
      return;
    }
    notify(exportSvgFile(svg, `${docRef.current.title || 'hibrit'}-vektor`));
  };

  const handleExportMarkdown = () => {
    notify(exportDocumentToMarkdown(docRef.current));
  };

  const handleCopySvg = async () => {
    const svg = activeHandle()?.exportSvg();
    if (!svg) {
      setNotice({ kind: 'error', message: 'Panoya kopyalanacak vektör nesnesi yok.' });
      return;
    }
    try {
      await navigator.clipboard.writeText(svg);
      setNotice({ kind: 'success', message: 'SVG kodu panoya kopyalandı.' });
    } catch {
      setNotice({ kind: 'error', message: 'Panoya kopyalama izni alınamadı.' });
    }
  };

  const handleImportSvg = async (file: File) => {
    try {
      const raw = await file.text();
      if (!raw.includes('<svg')) {
        setNotice({ kind: 'error', message: 'Geçerli bir SVG dosyası seçin.' });
        return;
      }
      const sanitized = DOMPurify.sanitize(raw, { USE_PROFILES: { svg: true, svgFilters: true } });
      if (!sanitized || !sanitized.includes('<svg')) {
        setNotice({ kind: 'error', message: 'SVG dosyası güvenlik kontrolünden geçemedi.' });
        return;
      }
      const handle = activeHandle();
      if (!handle) {
        setNotice({ kind: 'error', message: 'Vektör tuvali hazır değil.' });
        return;
      }
      handle.addSvg(sanitized, 'svg');
      setVectorEditing(true);
      setNotice({ kind: 'success', message: 'SVG vektör katmanına eklendi.' });
    } catch {
      setNotice({ kind: 'error', message: 'SVG dosyası okunamadı.' });
    }
  };

  const handleImportPdf = async (file: File) => {
    setBusy(true);
    setNotice({ kind: 'info', message: 'PDF sayfaları taranıyor ve içe aktarılıyor…' });
    try {
      const result = await importPdfToHybridPages(file, {
        startIndex: docRef.current.pages.length,
      });
      if (!result.ok || !result.pages || result.pages.length === 0) {
        setNotice({ kind: 'error', message: result.error || 'PDF içe aktarılamadı.' });
        return;
      }
      commitDoc((current) => ({
        ...current,
        pages: [...current.pages, ...result.pages!],
        activePageId: result.pages![0].id,
      }));
      setNotice({
        kind: 'success',
        message: `${result.pages.length} sayfalık PDF belgeye başarıyla eklendi.`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        message: err instanceof Error ? err.message : 'PDF işlenirken hata oluştu.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleInsertStamp = (stamp: VectorStamp) => {
    const handle = activeHandle();
    if (!handle) {
      setNotice({ kind: 'error', message: 'Vektör tuvali hazır değil.' });
      return;
    }
    handle.addSvg(stamp.svg, stamp.id);
    setVectorEditing(true);
    setNotice({ kind: 'success', message: `${stamp.label} eklendi.` });
  };

  const handleApplyTemplate = (template: HybridTemplate) => {
    const built = template.build();
    history.commit(built);
    setSelectedLayerIds([]);
    setLayers([]);
    setEditor(null);
    setZoom(1);
    setTool('select');
    setVectorEditing(template.mode === 'whiteboard');
    if (template.mode === 'whiteboard') {
      centerWhiteboardScroll();
    }
    setNotice({ kind: 'success', message: `"${template.title}" şablonu uygulandı.` });
  };

  const wordStats = React.useMemo(() => countDocumentWords(doc), [doc]);

  const handleInsertVectorImage = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setNotice({ kind: 'error', message: 'Yalnızca görsel dosyaları eklenebilir.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const handle = activeHandle();
      if (!dataUrl || !handle) {
        setNotice({ kind: 'error', message: 'Görsel eklenemedi.' });
        return;
      }
      handle.addImage(dataUrl);
      setVectorEditing(true);
      setNotice({ kind: 'success', message: 'Görsel vektör katmanına eklendi.' });
    };
    reader.onerror = () => setNotice({ kind: 'error', message: 'Dosya okunamadı.' });
    reader.readAsDataURL(file);
  };

  const handleImportJson = async (file: File) => {
    try {
      const raw = await file.text();
      const result = parseHybridDocumentJson(raw);
      if (!result.ok) {
        setNotice({ kind: 'error', message: result.error });
        return;
      }
      history.reset(result.doc);
      setSelectedLayerIds([]);
      setLayers([]);
      setEditor(null);
      setNotice({ kind: 'success', message: 'Belge içe aktarıldı.' });
    } catch {
      setNotice({ kind: 'error', message: 'Dosya okunamadı.' });
    }
  };

  const handleSave = React.useCallback(() => {
    if (!onSave) {
      setNotice({ kind: 'info', message: 'Otomatik taslak etkin; JSON olarak da dışa aktarabilirsiniz.' });
      return;
    }
    void Promise.resolve(onSave(docRef.current)).then(() =>
      setNotice({ kind: 'success', message: 'Belge kaydedildi.' })
    );
  }, [onSave]);

  /* ---------------- Klavye: Ctrl+S / Ctrl+0 / Ctrl+A + Yapıştırma ---------------- */
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      const key = event.key.toLowerCase();
      if (key === 's') {
        event.preventDefault();
        handleSave();
        return;
      }
      if (key === '0') {
        event.preventDefault();
        fitDocumentZoom(true);
        return;
      }
      if (key === '1' && !isTypingTarget(event.target)) {
        event.preventDefault();
        applyUserZoom(1);
        return;
      }
      if (key === 'a' && !isTypingTarget(event.target) && (vectorEditing || isWhiteboard)) {
        const handle = activeHandle();
        if (handle) {
          event.preventDefault();
          handle.selectAll();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeHandle, applyUserZoom, fitDocumentZoom, handleSave, isWhiteboard, vectorEditing]);

  React.useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            handleInsertVectorImage(file);
            return;
          }
        }
      }
      const text = event.clipboardData?.getData('text/plain') ?? '';
      if (text.trim().startsWith('<svg') && text.includes('</svg>')) {
        event.preventDefault();
        const sanitized = DOMPurify.sanitize(text, { USE_PROFILES: { svg: true, svgFilters: true } });
        if (sanitized && sanitized.includes('<svg')) {
          activeHandle()?.addSvg(sanitized, 'svg');
          setVectorEditing(true);
          setNotice({ kind: 'success', message: 'SVG panodan vektör katmanına yapıştırıldı.' });
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const handleStageDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleStageDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsDragOver(false);
  };

  const handleStageDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    const files = Array.from(event.dataTransfer.files);
    if (!files.length) return;
    const file = files[0];
    if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
      void handleImportSvg(file);
    } else if (file.type.startsWith('image/')) {
      handleInsertVectorImage(file);
    } else if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      void handleImportPdf(file);
    } else {
      setNotice({ kind: 'info', message: 'Desteklenen dosya türleri: PNG, JPG, WebP, SVG ve PDF.' });
    }
  };

  /* ------------------------------- Katman olayları ----------------------------- */
  const handleLayersChange = (pageId: string | null, nextLayers: LayerInfo[]) => {
    if (pageId === null) {
      if (docRef.current.mode === 'whiteboard') setLayers(nextLayers);
      return;
    }
    if (pageId === docRef.current.activePageId) setLayers(nextLayers);
  };

  const handleSelectionChange = (pageId: string | null, ids: string[]) => {
    publishSelection(ids, pageId);
    if (pageId === null) {
      if (docRef.current.mode === 'whiteboard') setSelectedLayerIds(ids);
      return;
    }
    if (pageId === docRef.current.activePageId) setSelectedLayerIds(ids);
  };

  const selectLayer = (id: string, additive = false) => {
    const next = additive
      ? selectedLayerIds.includes(id)
        ? selectedLayerIds.filter((item) => item !== id)
        : [...selectedLayerIds, id]
      : [id];
    setSelectedLayerIds(next);
    activeHandle()?.selectByIds(next);
  };

  const changeMode = (mode: 'document' | 'whiteboard') => {
    commitDoc((current) => ({ ...current, mode }));
    setEditor(null);
    setSelectedLayerIds([]);
    setLayers([]);
    setZoom(1);
    setTool('select');
    setVectorEditing(false);
    if (mode === 'whiteboard') {
      centerWhiteboardScroll();
    }
  };

  const pageScale = zoom;

  return (
    <div
      className={`hybrid-editor relative flex flex-col overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-primary)] ${className}`}
      style={{ height }}
      aria-label="Hibrit belge ve vektör editörü"
    >
      <TopToolbar
        mode={doc.mode}
        onModeChange={changeMode}
        documentTitle={doc.title}
        onDocumentTitleChange={handleDocumentTitleChange}
        editor={editor}
        pages={doc.pages.map((page) => ({ id: page.id, name: page.name }))}
        activePageId={activePage.id}
        onSelectPage={selectPage}
        onAddPage={addPage}
        onDuplicatePage={duplicatePage}
        onDeletePage={deletePage}
        onRenamePage={renamePage}
        margins={activePage.margins}
        onMarginsChange={(margins) =>
          updateActivePage((page) => ({ ...page, margins }), `margins:${activePage.id}`)
        }
        background={currentBackground}
        onBackgroundChange={handleBackgroundChange}
        snapToGrid={snapToGrid}
        onToggleSnapToGrid={() => setSnapToGrid((v) => !v)}
        showRulers={showRulers}
        onToggleRulers={() => setShowRulers((v) => !v)}
        tool={tool}
        onToolChange={(nextTool) => {
          setTool(nextTool);
          if (nextTool !== 'select') setVectorEditing(true);
        }}
        onClearSelection={() => activeHandle()?.clearSelection()}
        vectorStyle={doc.vectorStyle}
        onVectorStyleChange={(patch) => {
          commitDoc(
            (current) => ({
              ...current,
              vectorStyle: { ...current.vectorStyle, ...patch },
            }),
            'vector-style'
          );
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
        }}
        zoom={zoom}
        onZoomChange={applyUserZoom}
        onFitZoom={() => fitDocumentZoom(true)}
        vectorEditing={vectorEditing}
        onResetViewport={() => activeHandle()?.resetViewport()}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        layersOpen={layersOpen}
        onToggleLayers={() => setLayersOpen((value) => !value)}
        isBusy={busy}
        onExportPdf={() => void handleExportPdf()}
        onExportPng={() => void handleExportPng()}
        onExportDocx={() => void handleExportDocx()}
        onExportSvg={handleExportSvg}
        onExportMarkdown={handleExportMarkdown}
        onCopySvg={() => void handleCopySvg()}
        onExportJson={handleExportJson}
        onImportJson={(file) => void handleImportJson(file)}
        onImportSvg={(file) => void handleImportSvg(file)}
        onInsertVectorImage={handleInsertVectorImage}
        onInsertStamp={handleInsertStamp}
        onApplyTemplate={handleApplyTemplate}
        onOpenChartModal={() => setChartModalOpen(true)}
        onImportPdf={handleImportPdf}
        showMinimap={showMinimap}
        onToggleMinimap={() => setShowMinimap((v) => !v)}
        onOpenMathModal={() => setMathModalOpen(true)}
        onOpenAIVectorModal={() => setAiVectorModalOpen(true)}
        onOpenQRCodeModal={() => setQrModalOpen(true)}
        onPrint={handlePrint}
      />

      {collaborationEnabled && collaboration && (
        <CollaborationBar
          roomCode={collaboration.roomId}
          status={collab.status}
          peers={collab.peers}
          message={collab.message}
          selfColor={collab.selfColor}
          onLeave={() => onCollaborationLeave?.()}
          onCopyLink={() => onCopyRoomLink?.(collaboration.roomId)}
        />
      )}

      {!isWhiteboard && (
        <PageStrip
          pages={doc.pages}
          activePageId={activePage.id}
          onSelectPage={selectPage}
          onAddPage={addPage}
          onDuplicatePage={duplicatePage}
          onDeletePage={deletePage}
          onMovePage={movePage}
        />
      )}

      <div className="relative flex min-h-0 flex-1">
        <div
          ref={scrollStageRef}
          onScroll={isWhiteboard ? updateMinimapViewport : undefined}
          onMouseDownCapture={handleStageMouseDown}
          onDragOver={handleStageDragOver}
          onDragLeave={handleStageDragLeave}
          onDrop={handleStageDrop}
          className={`hybrid-scroll-stage custom-scrollbar relative flex-1 overflow-auto bg-[var(--bg-secondary)] p-6 ${
            isStagePanning ? 'cursor-grabbing select-none' : panMode ? 'cursor-grab' : ''
          }`}
          style={{
            backgroundImage:
              'radial-gradient(rgba(100, 116, 139, 0.18) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          {isDragOver && (
            <div className="no-print pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-indigo-600/15 backdrop-blur-[2px]">
              <div className="rounded-2xl border-2 border-dashed border-indigo-500 bg-[var(--bg-paper)]/95 px-6 py-4 text-center shadow-2xl">
                <p className="text-xs font-black uppercase tracking-widest text-indigo-600">
                  Dosyayı Buraya Bırakın
                </p>
                <p className="mt-1 text-[10px] font-bold text-[var(--text-muted)]">
                  PNG, JPG, WebP, SVG veya PDF doğrudan stüdyoya eklenir
                </p>
              </div>
            </div>
          )}
          <div className="no-print pointer-events-none sticky top-0 z-30 mb-3 flex justify-center">
            <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[var(--border-color)] bg-[var(--bg-paper)]/95 p-1 shadow-lg backdrop-blur">
              <button
                type="button"
                onClick={() => {
                  setVectorEditing(false);
                  setTool('select');
                  activeHandle()?.clearSelection();
                  window.requestAnimationFrame(() => editor?.commands.focus());
                }}
                aria-pressed={!vectorEditing}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[9px] font-black uppercase tracking-wider ${
                  !vectorEditing
                    ? 'bg-[var(--accent-color)] text-[var(--bg-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
                }`}
                title="Metni düzenle — vektör katmanı tıklamaları kapanır"
              >
                <FileText size={12} /> Metin
              </button>
              <button
                type="button"
                onClick={() => setVectorEditing(true)}
                aria-pressed={vectorEditing}
                className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[9px] font-black uppercase tracking-wider ${
                  vectorEditing
                    ? 'bg-[var(--accent-color)] text-[var(--bg-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
                }`}
                title="Çizim katmanını etkinleştir — şekil, kalem, metin kutusu"
              >
                <PenLine size={12} /> Çizim
              </button>
              <span className="mx-1 h-4 w-px bg-[var(--border-color)]" />
              <button
                type="button"
                onClick={() => setLayersOpen((value) => !value)}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[9px] font-black uppercase tracking-wider text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]"
                title="Katman panelini aç/kapat"
              >
                <Layers size={12} /> {layers.length}
              </button>
              {!isWhiteboard && (
                <button
                  type="button"
                  onClick={() => setReadingTint((value) => !value)}
                  aria-pressed={readingTint}
                  className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[9px] font-black uppercase tracking-wider transition-colors ${
                    readingTint
                      ? 'bg-amber-200/80 text-amber-900'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]'
                  }`}
                  title="Disleksi dostu sıcak krem okuma zeminini aç/kapat (baskıda saf beyaz kalır)"
                >
                  Krem
                </button>
              )}
              {onSave && (
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-[9px] font-black uppercase tracking-wider text-[var(--accent-color)] hover:bg-[var(--accent-muted)]"
                >
                  <Save size={12} /> Kaydet
                </button>
              )}
            </div>
          </div>

          {isWhiteboard ? (
            <div className="flex min-h-full items-start justify-center">
              <div
                className="relative shrink-0 rounded-xl border border-[var(--border-color)] bg-white shadow-2xl"
                style={{
                  width: doc.whiteboard.canvas.width || WHITEBOARD_WIDTH,
                  height: doc.whiteboard.canvas.height || WHITEBOARD_HEIGHT,
                  overflow: 'hidden',
                  ...getBackgroundPatternStyle(doc.whiteboard.background),
                }}
              >
                <VectorCanvas
                  ref={(handle) => {
                    whiteboardHandle.current = handle;
                  }}
                  mode="whiteboard"
                  width={doc.whiteboard.canvas.width || WHITEBOARD_WIDTH}
                  height={doc.whiteboard.canvas.height || WHITEBOARD_HEIGHT}
                  zoom={pageScale}
                  tool={tool}
                  snapToGrid={snapToGrid}
                  style={doc.vectorStyle}
                  snapshot={doc.whiteboard.canvas}
                  onSnapshotChange={handleWhiteboardSnapshot}
                  onLayersChange={(nextLayers) => handleLayersChange(null, nextLayers)}
                  onSelectionChange={(ids) => handleSelectionChange(null, ids)}
                  onZoomChange={applyUserZoom}
                  onToolConsumed={() => setTool('select')}
                  onPointerActivity={(point) => publishCursor(point, null)}
                />
                <LiveCursorsOverlay
                  peers={collab.peers}
                  surfaceId={null}
                  layers={layers}
                  showSelection={false}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-8 print:gap-0">
              {doc.pages.map((page, index) => {
                const isActive = page.id === activePage.id;
                return (
                  <div
                    key={page.id}
                    onMouseDown={() => {
                      if (!isActive) selectPage(page.id);
                    }}
                    className="hybrid-page-frame relative shrink-0"
                    style={{
                      width: A4_WIDTH * pageScale,
                      height: A4_HEIGHT * pageScale,
                      marginTop: showRulers ? 24 : 0,
                      marginLeft: showRulers ? 24 : 0,
                    }}
                  >
                    {showRulers && (
                      <div className="no-print absolute -top-5 left-0 z-20">
                        <A4Ruler orientation="horizontal" scale={pageScale} />
                      </div>
                    )}
                    {showRulers && (
                      <div className="no-print absolute top-0 -left-5 z-20">
                        <A4Ruler orientation="vertical" scale={pageScale} />
                      </div>
                    )}
                    <div
                      ref={(element) => {
                        if (element) pageElements.current.set(page.id, element);
                        else pageElements.current.delete(page.id);
                      }}
                      className={`hybrid-page relative overflow-hidden text-black shadow-2xl print:!bg-white ${
                        readingTint ? 'bg-[#FEF9E7]' : 'bg-white'
                      } ${
                        isActive ? 'ring-2 ring-[var(--accent-color)]/60' : ''
                      }`}
                      style={{
                        width: A4_WIDTH,
                        height: A4_HEIGHT,
                        transform: `scale(${pageScale})`,
                        transformOrigin: 'top left',
                        willChange: 'transform',
                        backfaceVisibility: 'hidden',
                        fontFamily: 'Lexend, sans-serif',
                        ...getBackgroundPatternStyle(page.background),
                      }}
                      data-page-index={index}
                    >
                      <div
                        className="absolute inset-0 z-0"
                        style={{
                          pointerEvents: isActive && vectorEditing ? 'auto' : 'none',
                        }}
                      >
                        <VectorCanvas
                          ref={(handle) => {
                            pageHandles.current.set(page.id, handle);
                          }}
                          mode="document"
                          width={A4_WIDTH}
                          height={A4_HEIGHT}
                          zoom={1}
                          tool={isActive ? tool : 'select'}
                          snapToGrid={snapToGrid}
                          style={doc.vectorStyle}
                          snapshot={page.canvas}
                          onSnapshotChange={(snapshot) => handleCanvasSnapshot(page.id, snapshot)}
                          onLayersChange={(nextLayers) => handleLayersChange(page.id, nextLayers)}
                          onSelectionChange={(ids) => handleSelectionChange(page.id, ids)}
                          onZoomChange={applyUserZoom}
                          onToolConsumed={() => setTool('select')}
                          onPointerActivity={(point) => publishCursor(point, page.id)}
                        />
                      </div>

                      <div
                        className="absolute inset-0 z-10"
                        style={{
                          paddingTop: page.margins.top,
                          paddingRight: page.margins.right,
                          paddingBottom: page.margins.bottom,
                          paddingLeft: page.margins.left,
                          pointerEvents: isActive && !vectorEditing ? 'auto' : 'none',
                        }}
                      >
                        <RichTextBlock
                          content={page.doc}
                          editable={isActive && !vectorEditing}
                          onChange={(nextDoc) => handlePageDocChange(page.id, nextDoc)}
                          onReady={isActive ? setEditor : undefined}
                          ariaLabel={`${page.name} belge metni`}
                        />
                      </div>

                      <LiveCursorsOverlay
                        peers={collab.peers}
                        surfaceId={page.id}
                        layers={isActive ? layers : []}
                        showSelection={isActive}
                      />

                      <span className="no-print pointer-events-none absolute bottom-2 right-3 z-20 text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">
                        {index + 1} / {doc.pages.length}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <CanvasViewportHUD
          zoom={zoom}
          onZoomChange={applyUserZoom}
          onFit={() => fitDocumentZoom(true)}
          panMode={panMode}
          onTogglePanMode={() => setPanMode((v) => !v)}
          wheelZoomEnabled={wheelZoomEnabled}
          onToggleWheelZoom={() => setWheelZoomEnabled((v) => !v)}
          showRulers={showRulers}
          onToggleRulers={() => setShowRulers((v) => !v)}
          snapToGrid={snapToGrid}
          onToggleSnapToGrid={() => setSnapToGrid((v) => !v)}
          onResetViewport={() => {
            activeHandle()?.resetViewport();
            applyUserZoom(1);
          }}
          isWhiteboard={isWhiteboard}
        />

        {isWhiteboard && showMinimap && (
          <div
            className={`no-print pointer-events-none absolute bottom-4 z-30 transition-all ${
              layersOpen ? 'right-[296px]' : 'right-4'
            }`}
          >
            <WhiteboardMinimap
              layers={layers}
              zoom={pageScale}
              viewport={minimapViewport}
              onNavigate={(boardX, boardY) => {
                const el = scrollStageRef.current;
                if (!el) return;
                el.scrollLeft = Math.max(0, boardX * pageScale - el.clientWidth / 2);
                el.scrollTop = Math.max(0, boardY * pageScale - el.clientHeight / 2);
                updateMinimapViewport();
              }}
            />
          </div>
        )}

        {layersOpen && (
          <LayersAndPropertiesPanel
            layers={layers}
            selectedIds={selectedLayerIds}
            mode={doc.mode}
            onSelect={selectLayer}
            onSelectAll={() => activeHandle()?.selectAll()}
            onAlign={(action) => activeHandle()?.alignSelection(action)}
            onFlip={(axis) => activeHandle()?.flipSelection(axis)}
            onResetRotation={() => activeHandle()?.resetRotation()}
            onReorder={(action) => activeHandle()?.reorder(action)}
            onToggleLock={(id) => activeHandle()?.toggleLock(id)}
            onToggleVisible={(id) => activeHandle()?.toggleVisible(id)}
            onGroup={() => activeHandle()?.groupSelection()}
            onUngroup={() => activeHandle()?.ungroupSelection()}
            onDuplicate={() => activeHandle()?.duplicateSelection()}
            onDelete={() => activeHandle()?.deleteSelection()}
            onChange={(patch) => activeHandle()?.updateSelection(patch)}
            onApplyImageFilter={(type, opt) => activeHandle()?.applyImageFilter(type, opt)}
            onClose={() => setLayersOpen(false)}
          />
        )}
      </div>

      <footer className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] bg-[var(--bg-paper)] px-3 py-1.5 text-[8px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
        <span>
          {isWhiteboard
            ? `Sınırsız tahta • ${layers.length} katman`
            : `${activePage.name} • ${doc.pages.length} sayfa • ${layers.length} katman • ${wordStats.words} kelime`}
        </span>
        <span className="flex items-center gap-3">
          <span>Ctrl+Z geri • Ctrl+Y yinele • Ctrl+D çoğalt • Ctrl+A tümü • Ctrl+V yapıştır • Ctrl+S kaydet</span>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="rounded border border-[var(--border-color)] px-1.5 py-0.5 font-black text-[var(--text-secondary)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
          >
            Kısayollar (?)
          </button>
          <span>%{Math.round(zoom * 100)}</span>
        </span>
      </footer>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print absolute bottom-12 left-1/2 z-50 -translate-x-1/2 rounded-xl border px-3 py-2 text-[10px] font-bold shadow-2xl ${
            notice.kind === 'error'
              ? 'border-rose-400/40 bg-rose-500/10 text-rose-500'
              : notice.kind === 'success'
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-600'
                : 'border-[var(--border-color)] bg-[var(--bg-paper)] text-[var(--text-secondary)]'
          }`}
        >
          {notice.message}
        </div>
      )}

      <MathFormulaModal
        isOpen={mathModalOpen}
        onClose={() => setMathModalOpen(false)}
        onInsert={(svg) => {
          activeHandle()?.addSvg(svg, 'formula');
          setVectorEditing(true);
        }}
        onInsertImage={(dataUrl, label) => {
          activeHandle()?.addImage(dataUrl, label ?? 'formula');
          setVectorEditing(true);
        }}
      />
      <AIVectorModal
        isOpen={aiVectorModalOpen}
        onClose={() => setAiVectorModalOpen(false)}
        onInsert={(svg, label) => {
          activeHandle()?.addSvg(svg, label);
          setVectorEditing(true);
        }}
      />
      <QRCodeModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        onInsert={(svg, label) => {
          activeHandle()?.addSvg(svg, label);
          setVectorEditing(true);
        }}
      />
      <ChartDiagramModal
        isOpen={chartModalOpen}
        onClose={() => setChartModalOpen(false)}
        onInsert={(svg, label) => {
          activeHandle()?.addSvg(svg, label);
          setVectorEditing(true);
        }}
        onInsertImage={(dataUrl, label) => {
          activeHandle()?.addImage(dataUrl, label ?? 'grafik');
          setVectorEditing(true);
        }}
      />
      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
};

/** Editörü herhangi bir sayfaya gömmek için hazır örnek sarmalayıcı. */
export const HybridEditorExample = () => (
  <div className="mx-auto w-full max-w-6xl p-4">
    <header className="mb-3">
      <h1 className="text-lg font-black text-[var(--text-primary)]">Hibrit Belge Editörü</h1>
      <p className="text-[11px] text-[var(--text-muted)]">
        Word + FreeHand + sınırsız tahta. Veri kaydetmek için <code>onDocumentChange</code> veya{' '}
        <code>onSave</code> bağlayın.
      </p>
    </header>
    <HybridEditor height={820} />
  </div>
);

export default HybridEditor;
