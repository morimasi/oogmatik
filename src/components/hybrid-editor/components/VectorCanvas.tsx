import React from 'react';
import {
  ActiveSelection,
  Canvas as FabricCanvas,
  Ellipse,
  FabricImage,
  FabricObject,
  Group,
  IText,
  Line,
  Path,
  PencilBrush,
  Point,
  Polygon,
  Rect,
  Textbox,
  Triangle,
  filters,
  loadSVGFromString,
  util,
  type TPointerEvent,
} from 'fabric';
import { attachAligningGuidelines } from '../utils/aligningGuidelines';
import { resolveImageGeometry } from '../utils/imageGeometry';
import { computeAlignDeltas } from '../utils/objectAlignment';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  clamp,
  type CanvasSnapshot,
  type EditorMode,
  type HybridGeneratorMeta,
  type HybridObjectSpec,
  type HybridOrigin,
  type LayerInfo,
  type LayerPatch,
  type VectorCanvasHandle,
  type VectorStyle,
  type VectorTool,
} from '../types/editor.types';

type TaggedObject = FabricObject & {
  hxId?: string;
  hxKind?: string;
  hxOrigin?: HybridOrigin;
  hxGenerator?: HybridGeneratorMeta;
  hxLayer?: string;
};

interface PointerEventInfo {
  e: TPointerEvent;
}

interface VectorCanvasProps {
  mode: EditorMode;
  width: number;
  height: number;
  zoom: number;
  tool: VectorTool;
  style: VectorStyle;
  snapshot: CanvasSnapshot;
  snapToGrid?: boolean;
  className?: string;
  onSnapshotChange: (snapshot: CanvasSnapshot) => void;
  onLayersChange: (layers: LayerInfo[]) => void;
  onSelectionChange: (ids: string[]) => void;
  onZoomChange: (zoom: number) => void;
  onToolConsumed?: (tool: VectorTool) => void;
  /** Ortak çalışma imleci: tuval yüzeyine göre piksel konumu; tuvalden çıkışta `null`. */
  onPointerActivity?: (point: { x: number; y: number } | null) => void;
}

const CUSTOM_SERIALIZE_PROPS = ['hxId', 'hxKind', 'hxOrigin', 'hxGenerator', 'hxLayer'];

const SHAPE_TOOLS: VectorTool[] = [
  'rect',
  'ellipse',
  'triangle',
  'diamond',
  'parallelogram',
  'hexagon',
  'cylinder',
  'cloud',
  'star',
  'line',
  'arrow',
  'arrow-double',
];

const KIND_LABELS: Record<string, string> = {
  path: 'Serbest çizim',
  drawing: 'Serbest çizim',
  highlighter: 'Fosforlu vurgu',
  group: 'Grup',
  rect: 'Dikdörtgen',
  ellipse: 'Elips',
  circle: 'Daire',
  triangle: 'Üçgen',
  diamond: 'Eşkenar dörtgen',
  parallelogram: 'Paralelkenar',
  hexagon: 'Altıgen',
  cylinder: 'Silindir',
  cloud: 'Bulut',
  star: 'Yıldız',
  polygon: 'Çokgen',
  line: 'Çizgi',
  arrow: 'Ok',
  'arrow-double': 'Çift ok',
  'i-text': 'Metin kutusu',
  textbox: 'Metin kutusu',
  text: 'Metin kutusu',
  sticky: 'Yapışkan not',
  image: 'Görsel',
  formula: 'Formül',
  'qr-kod': 'QR Kod',
  'pdf-bg': 'PDF Sayfa',
  svg: 'Vektör SVG',
};

const hexToRgba = (color: string, alpha: number): string => {
  const clean = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) {
    const r = Number.parseInt(clean.slice(1, 3), 16);
    const g = Number.parseInt(clean.slice(3, 5), 16);
    const b = Number.parseInt(clean.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0.05, 1)})`;
  }
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    const r = Number.parseInt(clean[1] + clean[1], 16);
    const g = Number.parseInt(clean[2] + clean[2], 16);
    const b = Number.parseInt(clean[3] + clean[3], 16);
    return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0.05, 1)})`;
  }
  return clean;
};

const newObjectId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `obj_${crypto.randomUUID()}`;
  }
  return `obj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
};

const ensureId = (object: FabricObject, kind?: string): string => {
  const tagged = object as TaggedObject;
  if (!tagged.hxId) tagged.hxId = newObjectId();
  if (kind && !tagged.hxKind) tagged.hxKind = kind;
  // Etiketsiz nesne kullanıcı katmanıdır: eski belgeler açıldığında ve elle
  // eklenen her nesnede güvenli taraf korunur (yeniden üretimde silinmez).
  if (!tagged.hxOrigin) tagged.hxOrigin = 'user';
  return tagged.hxId;
};

const isSpecLike = (value: unknown): value is HybridObjectSpec => {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return typeof record.type === 'string' && typeof record.hxId === 'string';
};

/** Tuvaldeki tüm nesneleri (etiketleriyle) JSON tanımı olarak okur. */
const readCanvasObjects = (canvas: FabricCanvas): HybridObjectSpec[] => {
  const root = canvas.toObject(CUSTOM_SERIALIZE_PROPS) as unknown;
  if (!root || typeof root !== 'object') return [];
  const objects = (root as { objects?: unknown }).objects;
  if (!Array.isArray(objects)) return [];
  return objects.filter(isSpecLike);
};

const originOf = (object: HybridObjectSpec): HybridOrigin => object.hxOrigin ?? 'user';

const tagSpec = (
  object: HybridObjectSpec,
  origin: HybridOrigin,
  meta?: HybridGeneratorMeta
): HybridObjectSpec => ({
  ...object,
  hxId: object.hxId,
  hxKind: object.hxKind ?? object.type,
  hxOrigin: origin,
  ...(meta ? { hxGenerator: object.hxGenerator ?? meta } : {}),
});

const objectsJson = (objects: HybridObjectSpec[]): string =>
  JSON.stringify({ version: '6.0.0', objects });

const findById = (canvas: FabricCanvas, id: string): FabricObject | undefined =>
  canvas.getObjects().find((object) => (object as TaggedObject).hxId === id);

/**
 * Yüklenen görsellerin hedef boyutunu doğal boyut + ölçek olarak düzeltir.
 *
 * Fabric'te görselin `width/height` değeri hedef boyut değil kaynak kırpma
 * penceresidir. Yüksek çözünürlüklü raster arka planlar (birebir modda 2.4×
 * yakalanan A4 sayfaları) bu yüzden yalnız sol üst dilimiyle ve büyük
 * görünüyordu. Burada eski taslaklar dahil her görsel tek biçime çekilir.
 */
const normalizeLoadedImages = (canvas: FabricCanvas): void => {
  canvas.getObjects().forEach((object) => {
    if (!(object instanceof FabricImage)) return;
    const element = object.getElement() as unknown as {
      naturalWidth?: number;
      naturalHeight?: number;
    } | null;
    const geometry = resolveImageGeometry({
      naturalWidth: element?.naturalWidth ?? 0,
      naturalHeight: element?.naturalHeight ?? 0,
      width: object.width,
      height: object.height,
      scaleX: object.scaleX,
      scaleY: object.scaleY,
    });
    if (!geometry) return;
    object.set(geometry);
    object.setCoords();
  });
};

const textContentOf = (object: FabricObject): string => {
  if (object instanceof IText || object instanceof Textbox) return object.text ?? '';
  if (object instanceof Group) {
    const texts = object
      .getObjects()
      .map((child) => textContentOf(child))
      .filter(Boolean);
    return texts.join(' ');
  }
  return '';
};

const toLayer = (object: FabricObject): LayerInfo => {
  const tagged = object as TaggedObject;
  const id = ensureId(object);
  const text = textContentOf(object).replace(/\s+/g, ' ').trim();
  const kind = tagged.hxKind ?? object.type;
  const label = text
    ? `${kind === 'sticky' ? 'Not' : 'Metin'}: ${text.slice(0, 28)}`
    : KIND_LABELS[kind] ?? 'Nesne';

  let fill = typeof object.fill === 'string' ? object.fill : '';
  let stroke = typeof object.stroke === 'string' ? object.stroke : '';
  let strokeWidth = typeof object.strokeWidth === 'number' ? object.strokeWidth : 0;
  let fontSize =
    object instanceof IText || object instanceof Textbox ? (object.fontSize ?? 16) : 0;

  if (object instanceof Group) {
    const children = object.getObjects();
    const firstShape = children.find((c) => !(c instanceof IText || c instanceof Textbox));
    const firstText = children.find(
      (c): c is IText | Textbox => c instanceof Textbox || c instanceof IText
    );
    if (!fill && firstShape && typeof firstShape.fill === 'string') fill = firstShape.fill;
    if (!stroke && firstShape && typeof firstShape.stroke === 'string') stroke = firstShape.stroke;
    if (!strokeWidth && firstShape && typeof firstShape.strokeWidth === 'number') {
      strokeWidth = firstShape.strokeWidth;
    }
    if (!fontSize && firstText) {
      fontSize = firstText.fontSize ?? 16;
    }
  }

  return {
    id,
    type: kind,
    label,
    visible: object.visible !== false,
    locked: object.lockMovementX === true && object.lockMovementY === true,
    x: Math.round(object.left ?? 0),
    y: Math.round(object.top ?? 0),
    width: Math.round(object.getScaledWidth()),
    height: Math.round(object.getScaledHeight()),
    angle: Math.round(object.angle ?? 0),
    opacity: Math.round((object.opacity ?? 1) * 100) / 100,
    fill,
    stroke,
    strokeWidth,
    fontSize,
    isGroup: object.type === 'group',
    hasText: text.length > 0,
  };
};

const collectLayers = (canvas: FabricCanvas): LayerInfo[] =>
  canvas
    .getObjects()
    .slice()
    .reverse()
    .map((object) => toLayer(object));

const starPoints = (
  outerRadius: number,
  innerRadius: number,
  points = 5
): Array<{ x: number; y: number }> => {
  const result: Array<{ x: number; y: number }> = [];
  for (let index = 0; index < points * 2; index += 1) {
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const angle = (Math.PI / points) * index - Math.PI / 2;
    result.push({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
  }
  return result;
};

const buildBoxShape = (
  shapeTool: VectorTool,
  left: number,
  top: number,
  w: number,
  h: number,
  currentStyle: VectorStyle
): FabricObject | null => {
  const common = {
    fill: currentStyle.fill,
    stroke: currentStyle.stroke,
    strokeWidth: currentStyle.strokeWidth,
    opacity: currentStyle.opacity,
  };

  switch (shapeTool) {
    case 'rect':
      return new Rect({ left, top, width: w, height: h, rx: 6, ry: 6, ...common });
    case 'ellipse':
      return new Ellipse({ left, top, rx: w / 2, ry: h / 2, ...common });
    case 'triangle':
      return new Triangle({ left, top, width: w, height: h, ...common });
    case 'diamond':
      return new Polygon(
        [
          { x: w / 2, y: 0 },
          { x: w, y: h / 2 },
          { x: w / 2, y: h },
          { x: 0, y: h / 2 },
        ],
        { left, top, ...common }
      );
    case 'parallelogram': {
      const skew = Math.min(w * 0.28, 44);
      return new Polygon(
        [
          { x: skew, y: 0 },
          { x: w, y: 0 },
          { x: w - skew, y: h },
          { x: 0, y: h },
        ],
        { left, top, ...common }
      );
    }
    case 'hexagon': {
      const inset = w * 0.25;
      return new Polygon(
        [
          { x: inset, y: 0 },
          { x: w - inset, y: 0 },
          { x: w, y: h / 2 },
          { x: w - inset, y: h },
          { x: inset, y: h },
          { x: 0, y: h / 2 },
        ],
        { left, top, ...common }
      );
    }
    case 'cylinder': {
      const rx = w / 2;
      const ry = Math.max(10, Math.min(28, h * 0.16));
      const bodyH = Math.max(20, h - ry * 2);
      const bottomEl = new Ellipse({
        left: 0,
        top: bodyH,
        rx,
        ry,
        fill: currentStyle.fill,
        stroke: currentStyle.stroke,
        strokeWidth: currentStyle.strokeWidth,
      });
      const body = new Rect({
        left: 0,
        top: ry,
        width: w,
        height: bodyH,
        fill: currentStyle.fill,
        stroke: currentStyle.stroke,
        strokeWidth: currentStyle.strokeWidth,
      });
      const topEl = new Ellipse({
        left: 0,
        top: 0,
        rx,
        ry,
        fill: currentStyle.fill,
        stroke: currentStyle.stroke,
        strokeWidth: currentStyle.strokeWidth,
      });
      return new Group([bottomEl, body, topEl], { left, top, opacity: currentStyle.opacity });
    }
    case 'cloud': {
      const cloudSvg =
        'M25 45 a20 20 0 0 1 35 -12 a25 25 0 0 1 45 5 a20 20 0 0 1 35 15 a15 15 0 0 1 -10 22 h-95 a15 15 0 0 1 -10 -30 z';
      const path = new Path(cloudSvg, {
        left,
        top,
        objectCaching: false,
        ...common,
      });
      const baseW = path.width || 140;
      const baseH = path.height || 75;
      path.set({
        scaleX: Math.max(0.15, w / baseW),
        scaleY: Math.max(0.15, h / baseH),
      });
      return path;
    }
    case 'star': {
      const star = new Polygon(starPoints(50, 22, 5), {
        left,
        top,
        objectCaching: false,
        ...common,
      });
      star.set({
        scaleX: Math.max(0.1, w / 100),
        scaleY: Math.max(0.1, h / 100),
      });
      return star;
    }
    default:
      return null;
  }
};

const serializeCanvas = (canvas: FabricCanvas): string =>
  JSON.stringify(canvas.toObject(CUSTOM_SERIALIZE_PROPS));

/**
 * Fabric.js v6 tabanlı vektör katmanı.
 *
 * - Serbest kalem (renk/kalınlık/opaklık), fosforlu vurgu, lazer işaretçi, tüm şekiller, oklar, metin ve düzenlenebilir yapışkan not
 * - Akıllı hizalama kılavuzları (merkez + diğer nesne kenarları) + opsiyonel ızgaraya yapışma
 * - Sınırsız tahtada Space+sürükle pan, Ctrl+tekerlek zoom
 * - Katman/özellik paneli için seçim, sıralama, kilit, gizleme, gruplama API'si
 */
export const VectorCanvas = React.forwardRef<VectorCanvasHandle, VectorCanvasProps>(
  (
    {
      mode,
      width,
      height,
      zoom,
      tool,
      style,
      snapshot,
      snapToGrid = false,
      className = '',
      onSnapshotChange,
      onLayersChange,
      onSelectionChange,
      onZoomChange,
      onToolConsumed,
      onPointerActivity,
    },
    ref
  ) => {
    const containerRef = React.useRef<HTMLDivElement>(null);
    const canvasElRef = React.useRef<HTMLCanvasElement>(null);
    const canvasRef = React.useRef<FabricCanvas | null>(null);
    const [laserPoint, setLaserPoint] = React.useState<{ x: number; y: number } | null>(null);

    const toolRef = React.useRef(tool);
    const styleRef = React.useRef(style);
    const modeRef = React.useRef(mode);
    const zoomRef = React.useRef(zoom);
    const snapToGridRef = React.useRef(snapToGrid);
    snapToGridRef.current = snapToGrid;
    const lastEmittedRef = React.useRef<string>('');
    const isLoadingRef = React.useRef(false);
    const loadSeqRef = React.useRef(0);
    const isSpaceDownRef = React.useRef(false);
    const isPanningRef = React.useRef(false);
    const panOriginRef = React.useRef<{ x: number; y: number; vpt: number[] } | null>(null);
    const dragRef = React.useRef<{ start: Point; temp: FabricObject | null } | null>(null);

    const callbacksRef = React.useRef({
      onSnapshotChange,
      onLayersChange,
      onSelectionChange,
      onZoomChange,
      onToolConsumed,
      onPointerActivity,
    });
    callbacksRef.current = {
      onSnapshotChange,
      onLayersChange,
      onSelectionChange,
      onZoomChange,
      onToolConsumed,
      onPointerActivity,
    };

    toolRef.current = tool;
    styleRef.current = style;
    modeRef.current = mode;
    zoomRef.current = zoom;

    const emit = React.useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas || isLoadingRef.current) return;
      const json = serializeCanvas(canvas);
      lastEmittedRef.current = json;
      callbacksRef.current.onSnapshotChange({
        json,
        width: canvas.getWidth(),
        height: canvas.getHeight(),
        zoom: canvas.getZoom(),
      });
      callbacksRef.current.onLayersChange(collectLayers(canvas));
      callbacksRef.current.onSelectionChange(
        canvas.getActiveObjects().map((object) => ensureId(object))
      );
    }, []);

    /** Yalnızca katman/seçim listesini yayınlar; belge geçmişini kirletmez. */
    const emitSelection = React.useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas || isLoadingRef.current) return;
      callbacksRef.current.onLayersChange(collectLayers(canvas));
      callbacksRef.current.onSelectionChange(
        canvas.getActiveObjects().map((object) => ensureId(object))
      );
    }, []);

    const loadJsonSafe = React.useCallback((canvas: FabricCanvas, json: string, notifyAfter = false) => {
      if (!json) return;
      const seq = ++loadSeqRef.current;
      lastEmittedRef.current = json;
      isLoadingRef.current = true;
      void canvas
        .loadFromJSON(json)
        .then(() => {
          if (seq !== loadSeqRef.current) return;
          // Şeffaf arka plan sayesinde kağıt desenleri (çizgili, kareli, noktalı) görünür kalır.
          canvas.backgroundColor = '';
          canvas.getObjects().forEach((object) => ensureId(object));
          normalizeLoadedImages(canvas);
          canvas.requestRenderAll();
        })
        .finally(() => {
          if (seq !== loadSeqRef.current) return;
          isLoadingRef.current = false;
          if (notifyAfter) {
            emit();
          } else {
            callbacksRef.current.onLayersChange(collectLayers(canvas));
            callbacksRef.current.onSelectionChange(
              canvas.getActiveObjects().map((object) => ensureId(object))
            );
          }
        });
    }, [emit]);

    /* ------------------------------ Kurulum ------------------------------ */
    React.useEffect(() => {
      const element = canvasElRef.current;
      if (!element) return undefined;

      const canvas = new FabricCanvas(element, {
        width,
        height,
        backgroundColor: '',
        preserveObjectStacking: true,
        selection: true,
        fireRightClick: false,
        stopContextMenu: true,
        controlsAboveOverlay: true,
      });
      canvasRef.current = canvas;

      /*
       * CSS ölçek düzeltmesi.
       *
       * Sayfa `transform: scale(pageScale)` ile küçültüldüğünde tarayıcı
       * işaretçiyi görsel pikselde verir; Fabric ise tuval pikseli bekler. Bu
       * yüzden nesneler yanlış yerde seçiliyor/taşınıyordu. Upper-canvas'ın
       * gerçek/genişlik oranı kadar bölerek koordinatlar tuval uzayına çekilir.
       */
      const originalGetPointer = canvas.getPointer.bind(canvas);
      canvas.getPointer = (event: TPointerEvent, ignoreVpt = false): Point => {
        const point = originalGetPointer(event, ignoreVpt);
        const upper = canvas.upperCanvasEl;
        if (!upper) return point;
        const rect = upper.getBoundingClientRect();
        const canvasWidth = canvas.getWidth() || 1;
        const canvasHeight = canvas.getHeight() || 1;
        const scaleX = rect.width > 0 ? rect.width / canvasWidth : 1;
        const scaleY = rect.height > 0 ? rect.height / canvasHeight : 1;
        if (Math.abs(scaleX - 1) < 0.01 && Math.abs(scaleY - 1) < 0.01) return point;
        return new Point(point.x / scaleX, point.y / scaleY);
      };

      loadJsonSafe(canvas, snapshot.json, false);
      callbacksRef.current.onLayersChange(collectLayers(canvas));

      const handleAdded = (event: { target?: FabricObject }) => {
        if (event.target) ensureId(event.target);
        emit();
      };
      const handleModified = () => emit();
      const handleRemoved = () => emit();
      const handleSelection = () => emitSelection();

      canvas.on('object:added', handleAdded);
      canvas.on('object:modified', handleModified);
      canvas.on('object:removed', handleRemoved);
      canvas.on('text:editing:exited', (event) => {
      if (!canvasRef.current) return;
        const grp = event.target?.group;
        if (grp) {
          grp.set({ dirty: true });
          grp.setCoords();
        }
        emit();
      });
      canvas.on('selection:created', handleSelection);
      canvas.on('selection:updated', handleSelection);
      canvas.on('selection:cleared', handleSelection);
      canvas.on('path:created', (event) => {
        if (event.path) {
          const isHighlighter = toolRef.current === 'highlighter';
          ensureId(event.path, isHighlighter ? 'highlighter' : 'drawing');
          if (!isHighlighter && styleRef.current.opacity < 1) {
            event.path.set({ opacity: styleRef.current.opacity });
          }
        }
        emit();
      });

      /* ------------------------- Akıllı kılavuzlar ------------------------- */
      // Kılavuzlar tuvale nesne olarak eklenmez; `contextTop` üzerine çizilir.
      // Böylece undo, serileştirme ve dışa aktarma etkilenmez.
      const alignSession = attachAligningGuidelines(canvas, {
        thresholdPx: 6,
        snapToGrid: () => snapToGridRef.current,
      });

      /* --------------------------- Şekil çizimi --------------------------- */
      const createArrow = (
        start: Point,
        end: Point,
        currentStyle: VectorStyle,
        doubleHeaded: boolean
      ): Group => {
        const line = new Line([start.x, start.y, end.x, end.y], {
          stroke: currentStyle.stroke,
          strokeWidth: currentStyle.strokeWidth,
          strokeLineCap: 'round',
        });
        const angle = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI;
        const headSize = 10 + currentStyle.strokeWidth * 2;
        const head = new Triangle({
          width: headSize,
          height: headSize * 1.5,
          fill: currentStyle.stroke,
          left: end.x,
          top: end.y,
          originX: 'center',
          originY: 'center',
          angle: angle + 90,
        });
        const parts: FabricObject[] = [line, head];
        if (doubleHeaded) {
          parts.push(
            new Triangle({
              width: headSize,
              height: headSize * 1.5,
              fill: currentStyle.stroke,
              left: start.x,
              top: start.y,
              originX: 'center',
              originY: 'center',
              angle: angle - 90,
            })
          );
        }
        return new Group(parts, { opacity: currentStyle.opacity });
      };

      const createSticky = (point: Point, currentStyle: VectorStyle): Group => {
        const note = new Rect({
          width: 220,
          height: 160,
          fill: '#FEF3C7',
          stroke: '#F59E0B',
          strokeWidth: 2,
          rx: 12,
          ry: 12,
        });
        const label = new Textbox('Yapışkan not…', {
          width: 196,
          left: 12,
          top: 12,
          fontFamily: currentStyle.fontFamily,
          fontSize: 16,
          fill: '#78350F',
          lineHeight: 1.35,
        });
        const group = new Group([note, label], {
          left: point.x,
          top: point.y,
          subTargetCheck: true,
          interactive: true,
        });
        ensureId(group, 'sticky');
        return group;
      };

      const handleDblClick = (info: { target?: FabricObject; subTargets?: FabricObject[] }) => {
        const subText = info.subTargets?.find((c) => c instanceof Textbox || c instanceof IText);
        if (subText instanceof Textbox || subText instanceof IText) {
          canvas.setActiveObject(subText);
          subText.enterEditing();
          subText.selectAll();
          canvas.requestRenderAll();
          return;
        }
        const target = info.target;
        if (!target) return;
        if (target instanceof Group && (target as TaggedObject).hxKind === 'sticky') {
          const textChild = target.getObjects().find((c) => c instanceof Textbox || c instanceof IText);
          if (textChild instanceof Textbox || textChild instanceof IText) {
            canvas.setActiveObject(textChild);
            textChild.enterEditing();
            textChild.selectAll();
            canvas.requestRenderAll();
          }
        }
      };
      canvas.on('mouse:dblclick', handleDblClick);

      const handleMouseDown = (info: PointerEventInfo) => {
        const pointer = info.e as MouseEvent;
        const activeTool = toolRef.current;

        if (modeRef.current === 'whiteboard' && (isSpaceDownRef.current || pointer.button === 1)) {
          isPanningRef.current = true;
          canvas.selection = false;
          panOriginRef.current = {
            x: pointer.clientX,
            y: pointer.clientY,
            vpt: [...(canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0])],
          };
          canvas.defaultCursor = 'grabbing';
          return;
        }

        if (activeTool === 'select') return;

        const point = canvas.getScenePoint(info.e);
        const currentStyle = styleRef.current;

        if (activeTool === 'text') {
          const text = new IText('Metin yazın', {
            left: point.x,
            top: point.y,
            fontFamily: currentStyle.fontFamily,
            fontSize: currentStyle.fontSize,
            fill: currentStyle.textColor,
            opacity: currentStyle.opacity,
          });
          ensureId(text, 'text');
          canvas.add(text);
          canvas.setActiveObject(text);
          text.enterEditing();
          text.selectAll();
          canvas.requestRenderAll();
          callbacksRef.current.onToolConsumed?.('select');
          return;
        }

        if (activeTool === 'sticky') {
          const sticky = createSticky(point, currentStyle);
          canvas.add(sticky);
          canvas.setActiveObject(sticky);
          canvas.requestRenderAll();
          callbacksRef.current.onToolConsumed?.('select');
          return;
        }

        if (activeTool === 'pencil' || activeTool === 'highlighter' || activeTool === 'laser') return;

        if (SHAPE_TOOLS.includes(activeTool)) {
          let temp: FabricObject | null = null;
          if (activeTool === 'rect') {
            temp = new Rect({
              left: point.x,
              top: point.y,
              width: 1,
              height: 1,
              fill: currentStyle.fill,
              stroke: currentStyle.stroke,
              strokeWidth: currentStyle.strokeWidth,
              opacity: currentStyle.opacity,
              rx: 6,
              ry: 6,
            });
          } else if (activeTool === 'ellipse') {
            temp = new Ellipse({
              left: point.x,
              top: point.y,
              rx: 1,
              ry: 1,
              fill: currentStyle.fill,
              stroke: currentStyle.stroke,
              strokeWidth: currentStyle.strokeWidth,
              opacity: currentStyle.opacity,
            });
          } else if (activeTool === 'triangle') {
            temp = new Triangle({
              left: point.x,
              top: point.y,
              width: 1,
              height: 1,
              fill: currentStyle.fill,
              stroke: currentStyle.stroke,
              strokeWidth: currentStyle.strokeWidth,
              opacity: currentStyle.opacity,
            });
          } else if (activeTool === 'line' || activeTool === 'arrow' || activeTool === 'arrow-double') {
            temp = new Line([point.x, point.y, point.x, point.y], {
              stroke: currentStyle.stroke,
              strokeWidth: currentStyle.strokeWidth,
              opacity: currentStyle.opacity,
              strokeLineCap: 'round',
            });
          } else {
            // diamond, parallelogram, hexagon, cylinder, cloud, star — canlı sürükleme kılavuz çerçevesi
            temp = new Rect({
              left: point.x,
              top: point.y,
              width: 1,
              height: 1,
              fill: currentStyle.fill,
              stroke: currentStyle.stroke,
              strokeWidth: Math.max(1, currentStyle.strokeWidth),
              strokeDashArray: [5, 4],
              opacity: Math.max(0.35, currentStyle.opacity * 0.7),
              rx: 4,
              ry: 4,
            });
          }

          if (temp) {
            ensureId(temp, activeTool);
            isLoadingRef.current = true;
            canvas.add(temp);
            isLoadingRef.current = false;
            dragRef.current = { start: point, temp };
          }
          return;
        }

        dragRef.current = { start: point, temp: null };
      };

      const handleMouseMove = (info: PointerEventInfo) => {
        const pointer = info.e as MouseEvent;

        if (isPanningRef.current && panOriginRef.current) {
          const origin = panOriginRef.current;
          const vpt = [...origin.vpt];
          vpt[4] += pointer.clientX - origin.x;
          vpt[5] += pointer.clientY - origin.y;
          canvas.setViewportTransform(vpt as [number, number, number, number, number, number]);
          return;
        }

        const drag = dragRef.current;
        if (!drag) return;
        const point = canvas.getScenePoint(info.e);
        const minX = Math.min(drag.start.x, point.x);
        const minY = Math.min(drag.start.y, point.y);
        const shapeWidth = Math.max(1, Math.abs(point.x - drag.start.x));
        const shapeHeight = Math.max(1, Math.abs(point.y - drag.start.y));
        const temp = drag.temp;

        if (temp instanceof Rect || temp instanceof Triangle) {
          temp.set({ left: minX, top: minY, width: shapeWidth, height: shapeHeight });
        } else if (temp instanceof Ellipse) {
          temp.set({
            left: minX,
            top: minY,
            rx: shapeWidth / 2,
            ry: shapeHeight / 2,
          });
        } else if (temp instanceof Line) {
          temp.set({ x2: point.x, y2: point.y });
        }

        temp?.setCoords();
        canvas.requestRenderAll();
      };

      const handleMouseUp = (info: PointerEventInfo) => {
        if (isPanningRef.current) {
          isPanningRef.current = false;
          panOriginRef.current = null;
          canvas.selection = true;
          canvas.defaultCursor = toolRef.current === 'pencil' ? 'crosshair' : 'default';
          return;
        }

        const drag = dragRef.current;
        dragRef.current = null;
        if (!drag) return;

        const point = canvas.getScenePoint(info.e);
        const activeTool = toolRef.current;
        const currentStyle = styleRef.current;
        const dragWidth = Math.abs(point.x - drag.start.x);
        const dragHeight = Math.abs(point.y - drag.start.y);
        const temp = drag.temp;
        const minX = Math.min(drag.start.x, point.x);
        const minY = Math.min(drag.start.y, point.y);

        if (temp instanceof Line && (activeTool === 'arrow' || activeTool === 'arrow-double')) {
          isLoadingRef.current = true;
          canvas.remove(temp);
          isLoadingRef.current = false;
          const end =
            dragWidth < 4 && dragHeight < 4
              ? new Point(drag.start.x + 160, drag.start.y + 40)
              : point;
          const arrow = createArrow(drag.start, end, currentStyle, activeTool === 'arrow-double');
          ensureId(arrow, activeTool);
          canvas.add(arrow);
          canvas.setActiveObject(arrow);
          canvas.requestRenderAll();
          callbacksRef.current.onToolConsumed?.('select');
          return;
        }

        if (
          activeTool === 'diamond' ||
          activeTool === 'parallelogram' ||
          activeTool === 'hexagon' ||
          activeTool === 'cylinder' ||
          activeTool === 'cloud' ||
          activeTool === 'star'
        ) {
          if (temp) {
            isLoadingRef.current = true;
            canvas.remove(temp);
            isLoadingRef.current = false;
          }
          const finalW = dragWidth < 8 ? 140 : dragWidth;
          const finalH = dragHeight < 8 ? (activeTool === 'star' ? 140 : 100) : dragHeight;
          const left = dragWidth < 8 ? drag.start.x : minX;
          const top = dragHeight < 8 ? drag.start.y : minY;
          const shape = buildBoxShape(activeTool, left, top, finalW, finalH, currentStyle);
          if (shape) {
            ensureId(shape, activeTool);
            canvas.add(shape);
            canvas.setActiveObject(shape);
            canvas.requestRenderAll();
            callbacksRef.current.onToolConsumed?.('select');
          }
          return;
        }

        if (temp) {
          if (dragWidth < 8 && dragHeight < 8) {
            if (temp instanceof Rect || temp instanceof Triangle) {
              temp.set({ width: 140, height: 90 });
            } else if (temp instanceof Ellipse) {
              temp.set({ rx: 70, ry: 45 });
            } else if (temp instanceof Line) {
              temp.set({ x2: drag.start.x + 160, y2: drag.start.y + 40 });
            }
            temp.setCoords();
          }
          canvas.setActiveObject(temp);
          canvas.requestRenderAll();
          emit();
          callbacksRef.current.onToolConsumed?.('select');
        }
      };

      canvas.on('mouse:down', handleMouseDown);
      canvas.on('mouse:move', handleMouseMove);
      canvas.on('mouse:up', handleMouseUp);

      /* --------------------------- Ortak çalışma imleci --------------------------- */
      const handlePointerMove = (info: PointerEventInfo) => {
        const viewport = canvas.getViewportPoint(info.e);
        const point = { x: Math.round(viewport.x), y: Math.round(viewport.y) };

        if (toolRef.current === 'laser') {
          setLaserPoint(point);
        } else {
          setLaserPoint(null);
        }

        callbacksRef.current.onPointerActivity?.(point);
      };
      const handlePointerLeave = () => {
        setLaserPoint(null);
        callbacksRef.current.onPointerActivity?.(null);
      };
      canvas.on('mouse:move', handlePointerMove);
      element.addEventListener('mouseleave', handlePointerLeave);

      /* ----------------------------- Zoom/pan ----------------------------- */
      const handleWheel = (event: WheelEvent) => {
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        event.stopPropagation();
        if (modeRef.current === 'whiteboard') {
          const rect = element.getBoundingClientRect();
          const nextZoom = clamp(
            canvas.getZoom() * (event.deltaY < 0 ? 1.08 : 0.92),
            MIN_ZOOM,
            MAX_ZOOM
          );
          canvas.zoomToPoint(new Point(event.clientX - rect.left, event.clientY - rect.top), nextZoom);
          callbacksRef.current.onZoomChange(nextZoom);
        } else {
          const nextZoom = clamp(
            Math.round(zoomRef.current * (event.deltaY < 0 ? 1.08 : 0.92) * 100) / 100,
            MIN_ZOOM,
            MAX_ZOOM
          );
          callbacksRef.current.onZoomChange(nextZoom);
        }
      };
      containerRef.current?.addEventListener('wheel', handleWheel, { passive: false });

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.code !== 'Space') return;
        const target = event.target;
        if (
          target instanceof HTMLElement &&
          (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
        ) {
          return;
        }
        if (modeRef.current !== 'whiteboard') return;
        event.preventDefault();
        isSpaceDownRef.current = true;
        canvas.defaultCursor = 'grab';
      };
      const handleKeyUp = (event: KeyboardEvent) => {
        if (event.code !== 'Space') return;
        isSpaceDownRef.current = false;
        if (!isPanningRef.current) canvas.defaultCursor = 'default';
      };
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);

      const containerEl = containerRef.current;
      return () => {
        containerEl?.removeEventListener('wheel', handleWheel);
        element.removeEventListener('mouseleave', handlePointerLeave);
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        alignSession.dispose();
        canvas.dispose();
        canvasRef.current = null;
      };
    }, [emit, loadJsonSafe]);

    /* ------------------------- Prop senkronizasyonu ------------------------- */
    React.useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (!snapshot.json || snapshot.json === lastEmittedRef.current) return;
      loadJsonSafe(canvas, snapshot.json, false);
    }, [snapshot.json, loadJsonSafe]);

    React.useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.getWidth() !== width || canvas.getHeight() !== height) {
        canvas.setDimensions({ width, height });
        canvas.requestRenderAll();
      }
    }, [width, height]);

    React.useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas || mode !== 'whiteboard') return;
      if (Math.abs(canvas.getZoom() - zoom) < 0.001) return;
      canvas.setZoom(zoom);
      canvas.requestRenderAll();
    }, [zoom, mode]);

    React.useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const pencil = tool === 'pencil';
      const highlighter = tool === 'highlighter';
      const laser = tool === 'laser';

      canvas.isDrawingMode = pencil || highlighter;
      canvas.selection = !pencil && !highlighter && !laser && tool === 'select';
      canvas.skipTargetFind = pencil || highlighter || laser;

      if (highlighter) {
        const brush = new PencilBrush(canvas);
        const isDefaultDark = style.stroke.toLowerCase() === '#1e293b' || style.stroke.toLowerCase() === '#0f172a';
        brush.color = isDefaultDark ? 'rgba(250, 204, 21, 0.42)' : hexToRgba(style.stroke, 0.36);
        brush.width = Math.max(18, style.strokeWidth * 6);
        brush.decimate = 3;
        canvas.freeDrawingBrush = brush;
      } else {
        const brush = new PencilBrush(canvas);
        brush.color = style.stroke;
        brush.width = Math.max(1, style.strokeWidth * 2);
        brush.decimate = 3;
        canvas.freeDrawingBrush = brush;
      }

      if (!laser) setLaserPoint(null);

      canvas.defaultCursor =
        mode === 'whiteboard' && isSpaceDownRef.current
          ? 'grab'
          : laser
            ? 'none'
            : pencil || highlighter || SHAPE_TOOLS.includes(tool) || tool === 'text' || tool === 'sticky'
              ? 'crosshair'
              : 'default';
      canvas.requestRenderAll();
    }, [mode, style.stroke, style.strokeWidth, tool]);

    /* ------------------------------ İmperatif API ------------------------------ */
    const addShapeAtCenter = React.useCallback(
      (shapeTool: VectorTool) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const currentStyle = styleRef.current;
        const centerX = canvas.getWidth() / 2;
        const centerY = canvas.getHeight() / 2;

        if (shapeTool === 'text') {
          const text = new IText('Metin yazın', {
            left: centerX - 90,
            top: centerY - 20,
            fontFamily: currentStyle.fontFamily,
            fontSize: currentStyle.fontSize,
            fill: currentStyle.textColor,
          });
          ensureId(text, 'text');
          canvas.add(text);
          canvas.setActiveObject(text);
          text.enterEditing();
          canvas.requestRenderAll();
          emit();
          return;
        }

        if (shapeTool === 'sticky') {
          const note = new Rect({
            width: 220,
            height: 160,
            fill: '#FEF3C7',
            stroke: '#F59E0B',
            strokeWidth: 2,
            rx: 12,
            ry: 12,
          });
          const label = new Textbox('Yapışkan not…', {
            width: 196,
            left: 12,
            top: 12,
            fontFamily: currentStyle.fontFamily,
            fontSize: 16,
            fill: '#78350F',
          });
          const group = new Group([note, label], {
            left: centerX - 110,
            top: centerY - 80,
            subTargetCheck: true,
            interactive: true,
          });
          ensureId(group, 'sticky');
          canvas.add(group);
          canvas.setActiveObject(group);
          canvas.requestRenderAll();
          emit();
          return;
        }

        if (shapeTool === 'line') {
          const line = new Line([centerX - 100, centerY, centerX + 100, centerY], {
            stroke: currentStyle.stroke,
            strokeWidth: currentStyle.strokeWidth,
            opacity: currentStyle.opacity,
            strokeLineCap: 'round',
          });
          ensureId(line, 'line');
          canvas.add(line);
          canvas.setActiveObject(line);
          canvas.requestRenderAll();
          emit();
          return;
        }

        if (shapeTool === 'arrow' || shapeTool === 'arrow-double') {
          const start = new Point(centerX - 100, centerY);
          const end = new Point(centerX + 100, centerY);
          const head = new Triangle({
            width: 14,
            height: 20,
            fill: currentStyle.stroke,
            left: end.x,
            top: end.y,
            originX: 'center',
            originY: 'center',
            angle: 90,
          });
          const parts: FabricObject[] = [
            new Line([start.x, start.y, end.x, end.y], {
              stroke: currentStyle.stroke,
              strokeWidth: currentStyle.strokeWidth,
              strokeLineCap: 'round',
            }),
            head,
          ];
          if (shapeTool === 'arrow-double') {
            parts.push(
              new Triangle({
                width: 14,
                height: 20,
                fill: currentStyle.stroke,
                left: start.x,
                top: start.y,
                originX: 'center',
                originY: 'center',
                angle: -90,
              })
            );
          }
          const group = new Group(parts, { opacity: currentStyle.opacity });
          ensureId(group, shapeTool);
          canvas.add(group);
          canvas.setActiveObject(group);
          canvas.requestRenderAll();
          emit();
          return;
        }

        const object = buildBoxShape(shapeTool, centerX - 80, centerY - 60, 160, 120, currentStyle);
        if (object) {
          ensureId(object, shapeTool);
          canvas.add(object);
          canvas.setActiveObject(object);
          canvas.requestRenderAll();
          emit();
        }
      },
      [emit]
    );

    React.useImperativeHandle(
      ref,
      (): VectorCanvasHandle => ({
        addShape: (shapeTool) => addShapeAtCenter(shapeTool),
        addText: () => addShapeAtCenter('text'),
        addSticky: () => addShapeAtCenter('sticky'),
        getLayers: () => {
          const canvas = canvasRef.current;
          return canvas ? collectLayers(canvas) : [];
        },
        deleteSelection: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas
            .getActiveObjects()
            .filter((object) => !(object.lockMovementX === true && object.lockMovementY === true));
          if (!targets.length) return;
          targets.forEach((object) => canvas.remove(object));
          canvas.discardActiveObject();
          canvas.requestRenderAll();
          emit();
        },
        duplicateSelection: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas
            .getActiveObjects()
            .filter((object) => !(object.lockMovementX === true && object.lockMovementY === true));
          if (!targets.length) return;
          void Promise.all(
            targets.map((object) =>
              object.clone().then((clone) => ({ clone, source: object }))
            )
          ).then((pairs) => {
            if (!canvasRef.current || !pairs.length) return;
            isLoadingRef.current = true;
            const clones: FabricObject[] = [];
            pairs.forEach(({ clone, source }) => {
              clone.set({ left: (source.left ?? 0) + 24, top: (source.top ?? 0) + 24 });
              ensureId(clone, (source as TaggedObject).hxKind);
              canvas.add(clone);
              clones.push(clone);
            });
            isLoadingRef.current = false;
            if (clones.length === 1) {
              canvas.setActiveObject(clones[0]);
            } else {
              canvas.setActiveObject(new ActiveSelection(clones, { canvas }));
            }
            canvas.requestRenderAll();
            emit();
          });
        },
        groupSelection: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas.getActiveObjects().filter((object) => object.type !== 'activeSelection');
          if (targets.length < 2) return;
          canvas.discardActiveObject();
          targets.forEach((object) => canvas.remove(object));
          const group = new Group(targets, {});
          ensureId(group, 'group');
          canvas.add(group);
          canvas.setActiveObject(group);
          canvas.requestRenderAll();
          emit();
        },
        ungroupSelection: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const active = canvas.getActiveObject();
          if (!active || active.type !== 'group') return;
          const group = active as Group;
          const left = group.left ?? 0;
          const top = group.top ?? 0;
          const scaleX = group.scaleX ?? 1;
          const scaleY = group.scaleY ?? 1;
          const children = group.removeAll();
          canvas.remove(group);
          children.forEach((child) => {
            child.set({
              left: (child.left ?? 0) * scaleX + left,
              top: (child.top ?? 0) * scaleY + top,
            });
            child.setCoords();
            ensureId(child);
            canvas.add(child);
          });
          if (children.length) canvas.setActiveObject(new ActiveSelection(children, { canvas }));
          canvas.requestRenderAll();
          emit();
        },
        reorder: (action) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas.getActiveObjects();
          if (!targets.length) return;
          const ordered = action === 'front' || action === 'forward' ? targets : [...targets].reverse();
          ordered.forEach((object) => {
            if (action === 'front') canvas.bringObjectToFront(object);
            else if (action === 'forward') canvas.bringObjectForward(object);
            else if (action === 'backward') canvas.sendObjectBackwards(object);
            else canvas.sendObjectToBack(object);
          });
          canvas.requestRenderAll();
          emit();
        },
        toggleLock: (id) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const direct = id ? findById(canvas, id) : undefined;
          const targets = direct ? [direct] : canvas.getActiveObjects();
          if (!targets.length) return;
          const shouldLock = !targets.every((object) => object.lockMovementX);
          targets.forEach((object) => {
            object.set({
              lockMovementX: shouldLock,
              lockMovementY: shouldLock,
              lockScalingX: shouldLock,
              lockScalingY: shouldLock,
              lockRotation: shouldLock,
              selectable: !shouldLock,
              hoverCursor: shouldLock ? 'not-allowed' : 'move',
            });
          });
          if (shouldLock && !direct) canvas.discardActiveObject();
          canvas.requestRenderAll();
          emit();
        },
        toggleVisible: (id) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const direct = id ? findById(canvas, id) : undefined;
          const targets = direct ? [direct] : canvas.getActiveObjects();
          if (!targets.length) return;
          const shouldHide = targets.some((object) => object.visible !== false);
          targets.forEach((object) => object.set({ visible: !shouldHide }));
          if (shouldHide) canvas.discardActiveObject();
          canvas.requestRenderAll();
          emit();
        },
        selectByIds: (ids) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const objects = ids
            .map((id) => findById(canvas, id))
            .filter((object): object is FabricObject => !!object && object.visible !== false);
          if (!objects.length) {
            canvas.discardActiveObject();
          } else if (objects.length === 1) {
            canvas.setActiveObject(objects[0]);
          } else {
            canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
          }
          canvas.requestRenderAll();
          emitSelection();
        },
        selectAll: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const objects = canvas
            .getObjects()
            .filter(
              (object) =>
                object.visible !== false &&
                !(object.lockMovementX === true && object.lockMovementY === true) &&
                (object as TaggedObject).hxOrigin !== 'generator-bg'
            );
          if (!objects.length) {
            canvas.discardActiveObject();
          } else if (objects.length === 1) {
            canvas.setActiveObject(objects[0]);
          } else {
            canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
          }
          canvas.requestRenderAll();
          emitSelection();
        },
        alignSelection: (action) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas
            .getActiveObjects()
            .filter((object) => !(object.lockMovementX === true && object.lockMovementY === true));
          if (!targets.length) return;
          const boxes = targets.map((object) => {
            const rect = object.getBoundingRect();
            return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
          });
          const deltas = computeAlignDeltas(boxes, action, {
            left: 0,
            top: 0,
            width: canvas.getWidth(),
            height: canvas.getHeight(),
          });
          let changed = false;
          targets.forEach((object, index) => {
            const { dx, dy } = deltas[index];
            if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
            object.set({ left: (object.left ?? 0) + dx, top: (object.top ?? 0) + dy });
            object.setCoords();
            changed = true;
          });
          if (!changed) return;
          canvas.requestRenderAll();
          emit();
        },
        flipSelection: (axis) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas
            .getActiveObjects()
            .filter((object) => !(object.lockMovementX === true && object.lockMovementY === true));
          if (!targets.length) return;
          targets.forEach((object) => {
            if (axis === 'horizontal') object.set({ flipX: !object.flipX });
            else object.set({ flipY: !object.flipY });
            object.setCoords();
          });
          canvas.requestRenderAll();
          emit();
        },
        resetRotation: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas
            .getActiveObjects()
            .filter((object) => !(object.lockMovementX === true && object.lockMovementY === true));
          if (!targets.length) return;
          targets.forEach((object) => {
            object.set({ angle: 0 });
            object.setCoords();
          });
          canvas.requestRenderAll();
          emit();
        },
        updateSelection: (patch: LayerPatch) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas.getActiveObjects();
          if (!targets.length) return;
          targets.forEach((object) => {
            if (typeof patch.x === 'number') object.set({ left: patch.x });
            if (typeof patch.y === 'number') object.set({ top: patch.y });
            if (typeof patch.width === 'number' && (object.width ?? 0) > 0) {
              object.set({ scaleX: Math.max(0.05, patch.width / (object.width as number)) });
            }
            if (typeof patch.height === 'number' && (object.height ?? 0) > 0) {
              object.set({ scaleY: Math.max(0.05, patch.height / (object.height as number)) });
            }
            if (typeof patch.angle === 'number') object.set({ angle: patch.angle });
            if (typeof patch.opacity === 'number') object.set({ opacity: clamp(patch.opacity, 0, 1) });

            if (object instanceof Group) {
              const kind = (object as TaggedObject).hxKind;
              object.getObjects().forEach((child) => {
                if (child instanceof IText || child instanceof Textbox) {
                  if (typeof patch.fontSize === 'number') child.set({ fontSize: patch.fontSize });
                  if (typeof patch.fill === 'string' && kind !== 'sticky') {
                    child.set({ fill: patch.fill });
                  }
                } else if (kind === 'arrow' || kind === 'arrow-double') {
                  if (typeof patch.stroke === 'string') {
                    if (child instanceof Line) child.set({ stroke: patch.stroke });
                    else child.set({ fill: patch.stroke });
                  }
                  if (typeof patch.strokeWidth === 'number' && child instanceof Line) {
                    child.set({ strokeWidth: patch.strokeWidth });
                  }
                } else {
                  if (typeof patch.fill === 'string') child.set({ fill: patch.fill });
                  if (typeof patch.stroke === 'string') child.set({ stroke: patch.stroke });
                  if (typeof patch.strokeWidth === 'number') child.set({ strokeWidth: patch.strokeWidth });
                }
                child.set({ dirty: true });
              });
              object.set({ dirty: true });
            } else {
              if (typeof patch.fill === 'string') object.set({ fill: patch.fill });
              if (typeof patch.stroke === 'string') object.set({ stroke: patch.stroke });
              if (typeof patch.strokeWidth === 'number') object.set({ strokeWidth: patch.strokeWidth });
              if (typeof patch.fontSize === 'number' && (object instanceof IText || object instanceof Textbox)) {
                object.set({ fontSize: patch.fontSize });
              }
            }
            object.setCoords();
          });
          canvas.requestRenderAll();
          emit();
        },
        applyStyle: (nextStyle) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas.getActiveObjects();
          if (!targets.length) return;
          targets.forEach((object) => {
            if (object instanceof IText || object instanceof Textbox) {
              object.set({
                fontFamily: nextStyle.fontFamily,
                fontSize: nextStyle.fontSize,
                fill: nextStyle.textColor,
                opacity: nextStyle.opacity,
              });
            } else if (object instanceof Line || object.type === 'path') {
              object.set({
                stroke: nextStyle.stroke,
                strokeWidth: nextStyle.strokeWidth,
                opacity: nextStyle.opacity,
              });
            } else {
              object.set({
                fill: nextStyle.fill,
                stroke: nextStyle.stroke,
                strokeWidth: nextStyle.strokeWidth,
                opacity: nextStyle.opacity,
              });
            }
            object.setCoords();
          });
          canvas.requestRenderAll();
          emit();
        },
        getSnapshot: () => {
          const canvas = canvasRef.current;
          if (!canvas) {
            return { json: snapshot.json, width, height, zoom };
          }
          return {
            json: serializeCanvas(canvas),
            width: canvas.getWidth(),
            height: canvas.getHeight(),
            zoom: canvas.getZoom(),
          };
        },
        loadSnapshot: (nextSnapshot) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          loadJsonSafe(canvas, nextSnapshot.json, true);
        },
        exportPng: (options = {}) => {
          const canvas = canvasRef.current;
          if (!canvas) return null;
          const multiplier = options.multiplier ?? 2;
          const previousBackground = canvas.backgroundColor;
          const previousVpt = [...(canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0])] as [
            number,
            number,
            number,
            number,
            number,
            number,
          ];
          canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
          canvas.backgroundColor = options.transparent ? '' : '#ffffff';

          const active = canvas.getActiveObjects();
          const targets =
            options.selectionOnly && active.length ? active : canvas.getObjects();
          if (!targets.length) {
            canvas.backgroundColor = previousBackground;
            canvas.setViewportTransform(previousVpt);
            return null;
          }

          let minLeft = Number.POSITIVE_INFINITY;
          let minTop = Number.POSITIVE_INFINITY;
          let maxRight = Number.NEGATIVE_INFINITY;
          let maxBottom = Number.NEGATIVE_INFINITY;
          targets.forEach((object) => {
            const box = object.getBoundingRect();
            minLeft = Math.min(minLeft, box.left);
            minTop = Math.min(minTop, box.top);
            maxRight = Math.max(maxRight, box.left + box.width);
            maxBottom = Math.max(maxBottom, box.top + box.height);
          });

          const pad = 16;
          const dataUrl = canvas.toDataURL({
            format: 'png',
            multiplier,
            left: Math.max(0, minLeft - pad),
            top: Math.max(0, minTop - pad),
            width: Math.max(1, maxRight - minLeft + pad * 2),
            height: Math.max(1, maxBottom - minTop + pad * 2),
          });
          canvas.backgroundColor = previousBackground;
          canvas.setViewportTransform(previousVpt);
          canvas.requestRenderAll();
          return dataUrl;
        },
        exportSvg: () => {
          const canvas = canvasRef.current;
          if (!canvas || !canvas.getObjects().length) return null;
          return canvas.toSVG();
        },
        applyImageFilter: (filterType, options) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas.getActiveObjects();
          if (!targets.length) return;

          targets.forEach((obj) => {
            if (obj instanceof FabricImage) {
              const activeFilters = [];
              if (filterType === 'grayscale') {
                activeFilters.push(new filters.Grayscale());
              } else if (filterType === 'sepia') {
                activeFilters.push(new filters.Sepia());
              } else if (filterType === 'invert') {
                activeFilters.push(new filters.Invert());
              }

              if (typeof options?.brightness === 'number' && options.brightness !== 0) {
                activeFilters.push(new filters.Brightness({ brightness: options.brightness }));
              }
              if (typeof options?.contrast === 'number' && options.contrast !== 0) {
                activeFilters.push(new filters.Contrast({ contrast: options.contrast }));
              }

              obj.filters = activeFilters;
              obj.applyFilters();
            }
          });

          canvas.requestRenderAll();
          emit();
        },
        addSvg: (svgString, label) => {
          const canvas = canvasRef.current;
          if (!canvas || !svgString.trim()) return;
          const placeOnCanvas = (object: FabricObject, w: number, h: number) => {
            const maxWidth = Math.min(360, canvas.getWidth() * 0.6);
            const maxHeight = Math.min(360, canvas.getHeight() * 0.6);
            const scale = Math.min(1, maxWidth / Math.max(1, w), maxHeight / Math.max(1, h));
            object.set({
              left: canvas.getWidth() / 2 - (w * scale) / 2,
              top: canvas.getHeight() / 2 - (h * scale) / 2,
              scaleX: scale,
              scaleY: scale,
              opacity: styleRef.current.opacity,
            });
            ensureId(object, label ?? 'svg');
            canvas.add(object);
            canvas.setActiveObject(object);
            canvas.requestRenderAll();
            emit();
          };

          void loadSVGFromString(svgString)
            .then(({ objects, options }) => {
              const valid = objects.filter((item): item is FabricObject => item !== null);
              if (valid.length > 0) {
                const group = util.groupSVGElements(valid, options);
                placeOnCanvas(group, group.width ?? 120, group.height ?? 120);
                return;
              }
              // <foreignObject> gibi yalnızca tarayıcıda rasterleşen SVG'ler için güvenli fallback
              const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
              void FabricImage.fromURL(svgUrl).then((img) => {
                if ((img.width ?? 0) > 0 && (img.height ?? 0) > 0) {
                  placeOnCanvas(img, img.width ?? 160, img.height ?? 80);
                }
              });
            })
            .catch(() => undefined);
        },
        resetViewport: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
          canvas.requestRenderAll();
          callbacksRef.current.onZoomChange(1);
        },
        addImage: (dataUrl, label) => {
          const canvas = canvasRef.current;
          if (!canvas || !dataUrl) return;
          void FabricImage.fromURL(dataUrl)
            .then((image) => {
              const naturalWidth = image.width ?? 0;
              const naturalHeight = image.height ?? 0;
              if (!naturalWidth || !naturalHeight) return;
              const maxWidth = Math.min(520, canvas.getWidth() * 0.7);
              const maxHeight = Math.min(420, canvas.getHeight() * 0.7);
              const scale = Math.min(1, maxWidth / naturalWidth, maxHeight / naturalHeight);
              image.set({
                left: canvas.getWidth() / 2 - (naturalWidth * scale) / 2,
                top: canvas.getHeight() / 2 - (naturalHeight * scale) / 2,
                scaleX: scale,
                scaleY: scale,
                opacity: styleRef.current.opacity,
              });
              ensureId(image, label ?? 'image');
              canvas.add(image);
              canvas.setActiveObject(image);
              canvas.requestRenderAll();
              emit();
            })
            .catch(() => undefined);
        },
        nudgeSelection: (dx, dy) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const targets = canvas
            .getActiveObjects()
            .filter((object) => !(object.lockMovementX === true && object.lockMovementY === true));
          if (!targets.length) return;
          targets.forEach((object) => {
            object.set({ left: (object.left ?? 0) + dx, top: (object.top ?? 0) + dy });
            object.setCoords();
          });
          canvas.requestRenderAll();
          emit();
        },
        clearSelection: () => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          canvas.discardActiveObject();
          canvas.requestRenderAll();
          emitSelection();
        },
        addObjectsFromJson: (objects, origin = 'generator', meta) => {
          const canvas = canvasRef.current;
          if (!canvas || !objects.length) return;
          const tagged = objects.map((object) => tagSpec(object, origin, meta));
          const current = readCanvasObjects(canvas);
          // Arka plan her zaman en altta kalır; içerik ve kullanıcı katmanı üstte.
          const merged = origin === 'generator-bg' ? [...tagged, ...current] : [...current, ...tagged];
          loadJsonSafe(canvas, objectsJson(merged), true);
        },
        replaceLayerByOrigin: (origin, objects, meta) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const kept = readCanvasObjects(canvas).filter((object) => originOf(object) !== origin);
          const tagged = objects.map((object) => tagSpec(object, origin, meta));
          const merged = origin === 'generator-bg' ? [...tagged, ...kept] : [...kept, ...tagged];
          loadJsonSafe(canvas, objectsJson(merged), true);
        },
        removeByOrigin: (origin) => {
          const canvas = canvasRef.current;
          if (!canvas) return 0;
          const current = readCanvasObjects(canvas);
          const kept = current.filter((object) => originOf(object) !== origin);
          const removed = current.length - kept.length;
          if (!removed) return 0;
          loadJsonSafe(canvas, objectsJson(kept), true);
          return removed;
        },
        getObjectsByOrigin: (origin) => {
          const canvas = canvasRef.current;
          if (!canvas) return [];
          return readCanvasObjects(canvas).filter((object) => originOf(object) === origin);
        },
        getSnapshotObjects: () => {
          const canvas = canvasRef.current;
          return canvas ? readCanvasObjects(canvas) : [];
        },
        getGeneratorSignature: () => {
          const canvas = canvasRef.current;
          if (!canvas) return '';
          const match = readCanvasObjects(canvas).find((object) => object.hxGenerator?.signature);
          return match?.hxGenerator?.signature ?? '';
        },
        selectByOrigin: (origin) => {
          const canvas = canvasRef.current;
          if (!canvas) return 0;
          const targets = canvas
            .getObjects()
            .filter(
              (object) =>
                ((object as TaggedObject).hxOrigin ?? 'user') === origin && object.visible !== false
            );
          if (!targets.length) {
            canvas.discardActiveObject();
            canvas.requestRenderAll();
            emitSelection();
            return 0;
          }
          if (targets.length === 1) canvas.setActiveObject(targets[0]);
          else canvas.setActiveObject(new ActiveSelection(targets, { canvas }));
          canvas.requestRenderAll();
          emitSelection();
          return targets.length;
        },
        groupByOrigin: (origin, label) => {
          const canvas = canvasRef.current;
          if (!canvas) return 0;
          const targets = canvas
            .getObjects()
            .filter((object) => ((object as TaggedObject).hxOrigin ?? 'user') === origin);
          if (targets.length < 2) return 0;
          canvas.discardActiveObject();
          targets.forEach((object) => canvas.remove(object));
          const group = new Group(targets, {});
          ensureId(group, label ?? 'group');
          const taggedGroup = group as TaggedObject;
          taggedGroup.hxOrigin = origin;
          taggedGroup.hxKind = 'group';
          canvas.add(group);
          canvas.setActiveObject(group);
          canvas.requestRenderAll();
          emit();
          return targets.length;
        },
        clear: () => {
          const canvas = canvasRef.current;
          if (!canvas || !canvas.upperCanvasEl) return;
          canvas.clear();
          canvas.backgroundColor = '';
          canvas.requestRenderAll();
          emit();
        },
      }),
      [addShapeAtCenter, emit, emitSelection, height, loadJsonSafe, snapshot.json, width, zoom]
    );

    return (
      <div
        ref={containerRef}
        className={`hybrid-canvas relative overflow-hidden ${className}`}
        style={{ width, height }}
        data-mode={mode}
        data-tool={tool}
      >
        <canvas ref={canvasElRef} />
        {laserPoint !== null && (
          <div
            className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform"
            style={{
              left: laserPoint.x,
              top: laserPoint.y,
              width: 18,
              height: 18,
              backgroundColor: '#ef4444',
              boxShadow: '0 0 16px 6px rgba(239, 68, 68, 0.75), 0 0 4px 2px #ffffff',
            }}
          />
        )}
      </div>
    );
  }
);

VectorCanvas.displayName = 'VectorCanvas';

export default VectorCanvas;
