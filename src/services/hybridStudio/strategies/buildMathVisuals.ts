import { arc } from 'd3-shape';
import type {
  HybridGeneratorMeta,
  HybridObjectSpec,
} from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  type PageFlow,
  createLineSpec,
  createRectSpec,
  createTextSpec,
} from '../layout';
import type { NormalizedMathVisual } from '../normalizeWorksheet';

export interface MathVisualGridInput {
  kind: 'fraction' | 'symmetry-grid' | 'visual-matrix';
  label?: string;
  numerator?: number;
  denominator?: number;
  gridBounds?: { minX: number; maxX: number; minY: number; maxY: number };
  mirrorAxis?: 'y-axis' | 'x-axis' | 'diagonal';
  sourcePoints?: Array<[number, number]>;
  showSolution?: boolean;
  gridSize?: 2 | 3;
  cells?: Array<{
    row: number;
    col: number;
    shape: 'circle' | 'square' | 'triangle' | 'diamond';
    pattern: 'solid' | 'striped' | 'empty';
    rotationDeg: number;
    isMissing?: boolean;
  }>;
}

/** 1. Parçalı Kesir Çemberi (Her dilim ayrı seçilebilir) */
export function buildFractionCircleSpecs(params: {
  idPrefix: string;
  centerX: number;
  centerY: number;
  radius: number;
  denominator: number;
  numerator: number;
  meta: HybridGeneratorMeta;
}): HybridObjectSpec[] {
  const { idPrefix, centerX, centerY, radius, denominator, numerator, meta } = params;
  const safeDenom = Math.max(denominator, 1);
  const stepAngle = (Math.PI * 2) / safeDenom;

  const arcGen = arc<number>()
    .innerRadius(0)
    .outerRadius(radius)
    .startAngle((i) => i * stepAngle)
    .endAngle((i) => (i + 1) * stepAngle);

  return Array.from({ length: safeDenom }, (_, i) => ({
    type: 'path',
    hxId: `${idPrefix}_frac_${i}`,
    hxKind: 'fraction-slice',
    hxOrigin: 'generator',
    hxLayer: 'content',
    hxGenerator: { ...meta, itemIndex: i },
    path: arcGen(i) ?? '',
    left: centerX,
    top: centerY,
    originX: 'center',
    originY: 'center',
    fill: i < numerator ? '#bfdbfe' : '#ffffff',
    stroke: '#0f172a',
    strokeWidth: 1.6,
    strokeUniform: true,
  }));
}

/** 2. Koordinat Simetri Izgarası (Öğrenci çokgeni + kırmızı simetri ekseni) */
export function buildSymmetryGridSpecs(params: {
  idPrefix: string;
  left: number;
  top: number;
  size: number;
  visual: MathVisualGridInput;
  meta: HybridGeneratorMeta;
}): HybridObjectSpec[] {
  const { idPrefix, left, top, size, visual, meta } = params;
  const bounds = visual.gridBounds ?? { minX: -4, maxX: 4, minY: -4, maxY: 4 };
  const cols = Math.max(1, bounds.maxX - bounds.minX);
  const rows = Math.max(1, bounds.maxY - bounds.minY);
  const cellW = size / cols;
  const cellH = size / rows;
  const specs: HybridObjectSpec[] = [];

  for (let c = 0; c <= cols; c++) {
    const x = left + c * cellW;
    specs.push({
      type: 'line',
      hxId: `${idPrefix}_gx_${c}`,
      hxKind: 'symmetry-grid-line',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      x1: x,
      y1: top,
      x2: x,
      y2: top + size,
      stroke: '#cbd5e1',
      strokeWidth: 1,
      strokeUniform: true,
    });
  }

  for (let r = 0; r <= rows; r++) {
    const y = top + r * cellH;
    specs.push({
      type: 'line',
      hxId: `${idPrefix}_gy_${r}`,
      hxKind: 'symmetry-grid-line',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      x1: left,
      y1: y,
      x2: left + size,
      y2: y,
      stroke: '#cbd5e1',
      strokeWidth: 1,
      strokeUniform: true,
    });
  }

  const originX = left + Math.abs(bounds.minX) * cellW;
  const originY = top + bounds.maxY * cellH;
  const axis = visual.mirrorAxis ?? 'y-axis';

  specs.push({
    type: 'line',
    hxId: `${idPrefix}_axis`,
    hxKind: 'symmetry-axis',
    hxOrigin: 'generator',
    hxLayer: 'content',
    hxGenerator: meta,
    x1: axis === 'y-axis' ? originX : left,
    y1: axis === 'x-axis' ? originY : top + (axis === 'diagonal' ? size : 0),
    x2: axis === 'y-axis' ? originX : left + size,
    y2: axis === 'x-axis' ? originY : top + (axis === 'diagonal' ? 0 : size),
    stroke: '#dc2626',
    strokeWidth: 2.2,
    strokeDashArray: [6, 4],
    strokeUniform: true,
  });

  const pts = visual.sourcePoints ?? [];
  if (pts.length >= 2) {
    const toPx = ([gx, gy]: [number, number]): [number, number] => [
      (gx - bounds.minX) * cellW,
      (bounds.maxY - gy) * cellH,
    ];
    const pxPts = pts.map(toPx);
    const d =
      pxPts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`).join(' ') +
      ' Z';

    specs.push({
      type: 'path',
      hxId: `${idPrefix}_poly`,
      hxKind: 'symmetry-polygon',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      path: d,
      left,
      top,
      fill: 'rgba(30, 41, 59, 0.14)',
      stroke: '#0f172a',
      strokeWidth: 2,
      strokeUniform: true,
    });
  }

  return specs;
}

/** 3. Görsel Algı Örüntü Matrisi (2x2 veya 3x3) */
export function buildVisualMatrixSpecs(params: {
  idPrefix: string;
  left: number;
  top: number;
  size: number;
  visual: MathVisualGridInput;
  meta: HybridGeneratorMeta;
}): HybridObjectSpec[] {
  const { idPrefix, left, top, size, visual, meta } = params;
  const gridSize = visual.gridSize ?? 3;
  const paddingRatio = 0.08;
  const totalStep = size / gridSize;
  const cellW = totalStep * (1 - paddingRatio);
  const gap = totalStep * paddingRatio;
  const specs: HybridObjectSpec[] = [];

  for (const cell of visual.cells ?? []) {
    if (
      !Number.isInteger(cell.row) ||
      !Number.isInteger(cell.col) ||
      cell.row < 0 ||
      cell.col < 0 ||
      cell.row >= gridSize ||
      cell.col >= gridSize
    ) {
      continue;
    }
    const cx = left + cell.col * (cellW + gap);
    const cy = top + cell.row * (cellW + gap);

    specs.push({
      type: 'rect',
      hxId: `${idPrefix}_mcell_${cell.row}_${cell.col}`,
      hxKind: 'matrix-cell',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      left: cx,
      top: cy,
      width: cellW,
      height: cellW,
      rx: 4,
      ry: 4,
      fill: cell.isMissing ? '#f8fafc' : '#ffffff',
      stroke: cell.isMissing ? '#dc2626' : '#475569',
      strokeWidth: cell.isMissing ? 1.8 : 1.2,
      strokeDashArray: cell.isMissing ? [4, 3] : undefined,
      strokeUniform: true,
    });

    if (cell.isMissing) {
      if (visual.showSolution) continue;
      specs.push({
        type: 'textbox',
        hxId: `${idPrefix}_mq_${cell.row}_${cell.col}`,
        hxKind: 'matrix-cell',
        hxOrigin: 'generator',
        hxLayer: 'content',
        hxGenerator: meta,
        text: '?',
        left: cx,
        top: cy + cellW * 0.24,
        width: cellW,
        textAlign: 'center',
        fontSize: Math.round(cellW * 0.42),
        fontWeight: 'bold',
        fontFamily: 'Lexend',
        fill: '#64748b',
      });
      continue;
    }

    const shapeSize = cellW * 0.48;
    const shapeSpec: HybridObjectSpec = {
      type: cell.shape === 'circle' ? 'circle' : cell.shape === 'triangle' ? 'triangle' : 'rect',
      hxId: `${idPrefix}_shape_${cell.row}_${cell.col}`,
      hxKind: 'matrix-shape',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      left: cx + (cellW - shapeSize) / 2,
      top: cy + (cellW - shapeSize) / 2,
      width: shapeSize,
      height: shapeSize,
      ...(cell.shape === 'circle' ? { radius: shapeSize / 2 } : {}),
      angle: cell.rotationDeg + (cell.shape === 'diamond' ? 45 : 0),
      fill:
        cell.pattern === 'solid'
          ? PALETTE.accent
          : cell.pattern === 'striped'
            ? PALETTE.accentSoft
            : PALETTE.paper,
      stroke: PALETTE.ink,
      strokeWidth: 1.5,
      ...(cell.pattern === 'striped' ? { strokeDashArray: [3, 2] } : {}),
      strokeUniform: true,
    };
    specs.push(shapeSpec);
  }

  return specs;
}

const addVisualLabel = (flow: PageFlow, visual: NormalizedMathVisual, fallback: string): void => {
  flow.text(visual.label ?? fallback, {
    fontSize: 12,
    bold: true,
    fill: PALETTE.ink,
    gapAfter: 6,
    kind: 'math-visual-label',
  });
};

const buildPatternSpecs = (flow: PageFlow, visual: NormalizedMathVisual): void => {
  addVisualLabel(flow, visual, 'Örüntü');
  const stages = visual.stages ?? [];
  if (!stages.length) {
    flow.text('Örüntü adımları bu veride belirtilmemiş.', {
      fontSize: 11,
      fill: PALETTE.muted,
      kind: 'math-pattern-empty',
    });
    return;
  }

  const columns = Math.min(5, stages.length);
  const gap = 8;
  const cellWidth = (CONTENT_WIDTH - gap * (columns - 1)) / columns;
  const cellHeight = 48;

  for (let offset = 0; offset < stages.length; offset += columns) {
    const row = stages.slice(offset, offset + columns);
    flow.ensure(cellHeight + 8);
    const top = flow.y;
    const specs: HybridObjectSpec[] = [];

    row.forEach((stage, index) => {
      const left = PAGE_MARGIN.left + index * (cellWidth + gap);
      const itemIndex = offset + index;
      specs.push(
        createRectSpec(flow.nextId('math-pattern-cell'), {
          left,
          top,
          width: cellWidth,
          height: cellHeight,
          fill: itemIndex === stages.length - 1 && stage === '?' ? PALETTE.accentSoft : PALETTE.paper,
          stroke: PALETTE.gridLine,
          rx: 6,
          meta: flow.generatorMeta,
          kind: 'math-pattern-step',
        }),
        createTextSpec(flow.nextId('math-pattern-value'), {
          text: stage,
          left: left + 4,
          top: top + 13,
          width: cellWidth - 8,
          fontSize: 15,
          bold: true,
          align: 'center',
          fill: PALETTE.ink,
          meta: flow.generatorMeta,
          kind: 'math-pattern-value',
        })
      );
    });

    flow.addObjects(specs, cellHeight + 8);
  }
};

const buildAngleSpecs = (flow: PageFlow, visual: NormalizedMathVisual): void => {
  addVisualLabel(flow, visual, 'Açı');
  const degrees = visual.degrees;
  if (degrees === undefined || !Number.isFinite(degrees)) {
    flow.text('Açı ölçüsü bu veride belirtilmemiş.', {
      fontSize: 11,
      fill: PALETTE.muted,
      kind: 'math-angle-empty',
    });
    return;
  }

  const diagramSize = 136;
  flow.ensure(diagramSize + 12);
  const centerX = PAGE_MARGIN.left + 72;
  const centerY = flow.y + 104;
  const rayLength = 62;
  const radius = 36;
  const validAngle = degrees >= 0 && degrees <= 360;
  const radians = (degrees * Math.PI) / 180;
  const endX = centerX + rayLength * Math.cos(radians);
  const endY = centerY - rayLength * Math.sin(radians);
  const arcEndX = radius * Math.cos(radians);
  const arcEndY = -radius * Math.sin(radians);
  const arcPath =
    degrees === 360
      ? `M ${radius} 0 A ${radius} ${radius} 0 0 0 ${-radius} 0 A ${radius} ${radius} 0 0 0 ${radius} 0`
      : `M ${radius} 0 A ${radius} ${radius} 0 ${degrees > 180 ? 1 : 0} 0 ${arcEndX.toFixed(2)} ${arcEndY.toFixed(2)}`;
  const specs: HybridObjectSpec[] = [
    createLineSpec(flow.nextId('math-angle-ray'), {
      x1: centerX,
      y1: centerY,
      x2: centerX + rayLength,
      y2: centerY,
      stroke: PALETTE.ink,
      strokeWidth: 2,
      meta: flow.generatorMeta,
    }),
  ];
  if (validAngle) {
    specs.push(
      createLineSpec(flow.nextId('math-angle-ray'), {
        x1: centerX,
        y1: centerY,
        x2: endX,
        y2: endY,
        stroke: PALETTE.ink,
        strokeWidth: 2,
        meta: flow.generatorMeta,
      })
    );
    const arcSpec: HybridObjectSpec = {
      type: 'Path',
      hxId: flow.nextId('math-angle-arc'),
      hxKind: 'math-angle-arc',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: flow.generatorMeta,
      path: arcPath,
      left: centerX - radius,
      top: centerY - radius,
      fill: 'transparent',
      stroke: PALETTE.accent,
      strokeWidth: 2,
      strokeUniform: true,
    };
    specs.push(arcSpec);
  }
  specs.push(
    createTextSpec(flow.nextId('math-angle-value'), {
      text: `${degrees}°`,
      left: centerX + radius + 8,
      top: centerY - 18,
      width: 72,
      fontSize: 13,
      bold: true,
      fill: PALETTE.accent,
      meta: flow.generatorMeta,
      kind: 'math-angle-value',
    })
  );
  flow.addObjects(specs, diagramSize + 12);
};

const buildBarModelSpecs = (flow: PageFlow, visual: NormalizedMathVisual): void => {
  addVisualLabel(flow, visual, 'Çubuk Modeli');
  const values = visual.values ?? [];
  if (!values.length) {
    flow.text('Model değerleri bu veride belirtilmemiş.', {
      fontSize: 11,
      fill: PALETTE.muted,
      kind: 'math-bar-empty',
    });
    return;
  }

  const maxMagnitude = Math.max(...values.map(Math.abs), 0);
  const barWidth = CONTENT_WIDTH - 84;
  const rowHeight = 28;
  values.forEach((value) => {
    flow.ensure(rowHeight + 6);
    const top = flow.y;
    const width = maxMagnitude > 0 ? (barWidth * Math.abs(value)) / maxMagnitude : 0;
    const specs: HybridObjectSpec[] = [];
    if (width > 0) {
      specs.push(
        createRectSpec(flow.nextId('math-bar'), {
          left: PAGE_MARGIN.left,
          top: top + 4,
          width,
          height: 20,
          fill: PALETTE.accentSoft,
          stroke: PALETTE.accent,
          rx: 4,
          meta: flow.generatorMeta,
          kind: 'math-bar',
        })
      );
    }
    specs.push(
      createTextSpec(flow.nextId('math-bar-value'), {
        text: String(value),
        left: PAGE_MARGIN.left + barWidth + 8,
        top: top + 4,
        width: 72,
        fontSize: 12,
        bold: true,
        fill: PALETTE.ink,
        meta: flow.generatorMeta,
        kind: 'math-bar-value',
      })
    );
    flow.addObjects(specs, rowHeight + 6);
  });
};

/**
 * `hybridImportService.ts` için PageFlow tabanlı matematik görseli üreticisi.
 */
export function buildMathVisualSpecs(flow: PageFlow, visual: NormalizedMathVisual): void {
  const idPrefix = flow.nextId('mv');

  if (visual.kind === 'fraction') {
    const blockSize = 140;
    flow.ensure(blockSize + 24);
    const radius = 54;
    const specs = buildFractionCircleSpecs({
      idPrefix,
      centerX: PAGE_MARGIN.left + radius + 16,
      centerY: flow.y + radius + 8,
      radius,
      denominator: visual.denominator ?? 4,
      numerator: visual.numerator ?? 1,
      meta: flow.generatorMeta,
    });
    flow.addObjects(specs, radius * 2 + 24);
    return;
  }

  if (visual.kind === 'symmetry') {
    const blockSize = 140;
    flow.ensure(blockSize + 24);
    const specs = buildSymmetryGridSpecs({
      idPrefix,
      left: PAGE_MARGIN.left + 16,
      top: flow.y + 8,
      size: blockSize,
      visual: { kind: 'symmetry-grid' },
      meta: flow.generatorMeta,
    });
    flow.addObjects(specs, blockSize + 24);
    return;
  }

  if (visual.kind === 'pattern') {
    buildPatternSpecs(flow, visual);
    return;
  }

  if (visual.kind === 'angle') {
    buildAngleSpecs(flow, visual);
    return;
  }

  if (visual.kind === 'visual-matrix') {
    const blockSize = 140;
    flow.ensure(blockSize + 24);
    const specs = buildVisualMatrixSpecs({
      idPrefix,
      left: PAGE_MARGIN.left + 16,
      top: flow.y + 8,
      size: blockSize,
      visual: {
        kind: 'visual-matrix',
        gridSize: visual.gridSize ?? 3,
        cells: visual.cells ?? [],
      },
      meta: flow.generatorMeta,
    });
    flow.addObjects(specs, blockSize + 24);
    return;
  }

  buildBarModelSpecs(flow, visual);
}
