import {
  ActiveSelection,
  type Canvas as FabricCanvas,
  type FabricObject,
} from 'fabric';

/**
 * Mıknatıslı hizalama kılavuzları — Fabric.js v6.
 *
 * Tasarım kararları:
 * - Kılavuzlar tuvale **nesne olarak eklenmez**; `contextTop` üzerine
 *   `after:render` sırasında çizilir. Böylece `toObject()`/`getSnapshot()`,
 *   50 adımlık undo yığını ve PDF/PNG/SVG çıktıları etkilenmez.
 * - Yakalama, nesnenin `getBoundingRect()` kutusu ile `left/top` arasındaki
 *   delta üzerinden yapılır. `originX/originY`, ölçek ve dönüş ne olursa olsun
 *   doğru sonuç verir (v5'teki `getBoundingRect(true, true)` v6'da yok).
 * - `generator-bg` (raster arka plan) ve `tracing-guide` (yazı kılavuzu)
 *   yakalama hedefi değildir.
 * - A4 sayfa merkezi ve baskı marjları da hedef listesindedir.
 */

export interface AlignBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface AlignTargets {
  vertical: number[];
  horizontal: number[];
}

export interface AlignSnap {
  deltaX: number | null;
  deltaY: number | null;
  lineX: number | null;
  lineY: number | null;
}

export interface AlignGuideOptions {
  /** Ekran pikseli cinsinden yakalama eşiği (varsayılan 6). */
  thresholdPx?: number;
  includePageCenter?: boolean;
  includeMargins?: boolean;
  /** Sayfa kenar boşlukları (px). */
  margins?: { left: number; right: number; top: number; bottom: number };
  /** Yakalama adayı olmayan `hxKind` değerleri. */
  excludeKinds?: string[];
  /** Izgaraya yuvarlama açık mı (mevcut `snapToGrid` davranışı). */
  snapToGrid?: () => boolean;
  gridSize?: number;
}

export interface AlignGuideSession {
  dispose: () => void;
  getTargets: () => AlignTargets;
}

export interface BoxWithTags extends AlignBox {
  hxOrigin?: string;
  hxKind?: string;
}

const DEFAULT_EXCLUDED = ['tracing-guide'];
const GUIDE_COLOR = '#EC4899';

/** A4 varsayılanları — çağıran taraf kendi sayfa ölçüsünü geçebilir. */
const DEFAULT_MARGINS = { left: 56, right: 56, top: 64, bottom: 64 };

export const collectAlignTargets = (
  boxes: readonly BoxWithTags[],
  pageWidth: number,
  pageHeight: number,
  options: AlignGuideOptions = {}
): AlignTargets => {
  const excluded = new Set([...(options.excludeKinds ?? []), ...DEFAULT_EXCLUDED]);
  const vertical: number[] = [];
  const horizontal: number[] = [];

  boxes.forEach((box) => {
    if (box.hxOrigin === 'generator-bg') return;
    if (box.hxKind && excluded.has(box.hxKind)) return;
    vertical.push(box.left, box.left + box.width / 2, box.left + box.width);
    horizontal.push(box.top, box.top + box.height / 2, box.top + box.height);
  });

  if (options.includePageCenter !== false) {
    vertical.push(pageWidth / 2);
    horizontal.push(pageHeight / 2);
  }

  if (options.includeMargins !== false) {
    const margins = options.margins ?? DEFAULT_MARGINS;
    vertical.push(margins.left, pageWidth - margins.right);
    horizontal.push(margins.top, pageHeight - margins.bottom);
  }

  return {
    vertical: Array.from(new Set(vertical.map((value) => Math.round(value * 100) / 100))),
    horizontal: Array.from(new Set(horizontal.map((value) => Math.round(value * 100) / 100))),
  };
};

/** En yakın kenar/orta çizgi yakalamasını bulur (saf fonksiyon). */
export const findSnapForBox = (
  box: AlignBox,
  targets: AlignTargets,
  threshold: number
): AlignSnap => {
  const candidatesX = [box.left, box.left + box.width / 2, box.left + box.width];
  const candidatesY = [box.top, box.top + box.height / 2, box.top + box.height];

  const xMatches: Array<{ delta: number; line: number }> = [];
  targets.vertical.forEach((target) => {
    candidatesX.forEach((candidate) => {
      const delta = target - candidate;
      if (Math.abs(delta) <= threshold) xMatches.push({ delta, line: target });
    });
  });
  const bestX = xMatches.reduce<{ delta: number; line: number } | null>(
    (best, candidate) => (!best || Math.abs(candidate.delta) < Math.abs(best.delta) ? candidate : best),
    null
  );

  const yMatches: Array<{ delta: number; line: number }> = [];
  targets.horizontal.forEach((target) => {
    candidatesY.forEach((candidate) => {
      const delta = target - candidate;
      if (Math.abs(delta) <= threshold) yMatches.push({ delta, line: target });
    });
  });
  const bestY = yMatches.reduce<{ delta: number; line: number } | null>(
    (best, candidate) => (!best || Math.abs(candidate.delta) < Math.abs(best.delta) ? candidate : best),
    null
  );

  return {
    deltaX: bestX ? bestX.delta : null,
    deltaY: bestY ? bestY.delta : null,
    lineX: bestX ? bestX.line : null,
    lineY: bestY ? bestY.line : null,
  };
};

interface TaggedObject extends FabricObject {
  hxOrigin?: string;
  hxKind?: string;
}

const boxOf = (object: FabricObject): AlignBox => {
  const rect = object.getBoundingRect();
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
};

const isAligned = (object: FabricObject): boolean =>
  object.visible !== false && object.selectable !== false;

export const attachAligningGuidelines = (
  canvas: FabricCanvas,
  options: AlignGuideOptions = {}
): AlignGuideSession => {
  const guide = { x: null as number | null, y: null as number | null };
  let targets: AlignTargets = { vertical: [], horizontal: [] };

  const collect = (moving: FabricObject): AlignTargets => {
    const boxes: BoxWithTags[] = [];
    canvas.getObjects().forEach((object) => {
      if (object === moving) return;
      if (object instanceof ActiveSelection) return;
      if (!isAligned(object)) return;
      const tagged = object as TaggedObject;
      boxes.push({
        ...boxOf(object),
        ...(tagged.hxOrigin ? { hxOrigin: tagged.hxOrigin } : {}),
        ...(tagged.hxKind ? { hxKind: tagged.hxKind } : {}),
      });
    });
    return collectAlignTargets(boxes, canvas.getWidth(), canvas.getHeight(), options);
  };

  const clearGuides = (): void => {
    if (guide.x === null && guide.y === null) return;
    guide.x = null;
    guide.y = null;
    canvas.requestRenderAll();
  };

  const onMoving = (event: { target?: FabricObject }): void => {
    const moving = event.target;
    if (!moving) return;
    const zoom = canvas.getZoom() || 1;
    const threshold = (options.thresholdPx ?? 6) / zoom;
    const snap = findSnapForBox(boxOf(moving), targets, threshold);

    if (snap.deltaX !== null) {
      moving.left = (moving.left ?? 0) + snap.deltaX;
      guide.x = snap.lineX;
    } else {
      guide.x = null;
    }
    if (snap.deltaY !== null) {
      moving.top = (moving.top ?? 0) + snap.deltaY;
      guide.y = snap.lineY;
    } else {
      guide.y = null;
    }

    if (options.snapToGrid?.()) {
      const gridSize = Math.max(2, options.gridSize ?? 16);
      if (snap.deltaX === null) {
        moving.left = Math.round((moving.left ?? 0) / gridSize) * gridSize;
      }
      if (snap.deltaY === null) {
        moving.top = Math.round((moving.top ?? 0) / gridSize) * gridSize;
      }
    }

    moving.setCoords();
    canvas.requestRenderAll();
  };

  const onMouseDown = (event: { target?: FabricObject }): void => {
    if (event.target) targets = collect(event.target);
  };

  const onAfterRender = (): void => {
    const ctx = canvas.contextTop;
    if (!ctx) return;
    if (guide.x === null && guide.y === null) return;

    const retina = canvas.getRetinaScaling();
    const viewport = canvas.viewportTransform ?? [1, 0, 0, 1, 0, 0];
    const toViewport = (x: number, y: number): { x: number; y: number } => ({
      x: x * viewport[0] + y * viewport[2] + viewport[4],
      y: x * viewport[1] + y * viewport[3] + viewport[5],
    });

    ctx.save();
    ctx.setTransform(retina, 0, 0, retina, 0, 0);
    ctx.strokeStyle = GUIDE_COLOR;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.globalAlpha = 0.9;

    if (guide.x !== null) {
      const start = toViewport(guide.x, 0);
      const end = toViewport(guide.x, canvas.getHeight());
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }
    if (guide.y !== null) {
      const start = toViewport(0, guide.y);
      const end = toViewport(canvas.getWidth(), guide.y);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }

    ctx.restore();
  };

  canvas.on('mouse:down', onMouseDown);
  canvas.on('object:moving', onMoving);
  canvas.on('mouse:up', clearGuides);
  canvas.on('selection:cleared', clearGuides);
  canvas.on('after:render', onAfterRender);

  return {
    dispose: (): void => {
      canvas.off('mouse:down', onMouseDown);
      canvas.off('object:moving', onMoving);
      canvas.off('mouse:up', clearGuides);
      canvas.off('selection:cleared', clearGuides);
      canvas.off('after:render', onAfterRender);
      guide.x = null;
      guide.y = null;
    },
    getTargets: (): AlignTargets => targets,
  };
};
