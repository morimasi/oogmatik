import { arc } from 'd3-shape';
import type {
  HybridGeneratorMeta,
  HybridObjectSpec,
} from '../../../components/hybrid-editor/types/editor.types';
import { PAGE_MARGIN, type PageFlow } from '../layout';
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

    if (cell.isMissing && !visual.showSolution) {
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
    }
  }

  return specs;
}

/**
 * `hybridImportService.ts` için PageFlow tabanlı matematik görseli üreticisi.
 */
export function buildMathVisualSpecs(flow: PageFlow, visual: NormalizedMathVisual): void {
  const blockSize = 140;
  flow.ensure(blockSize + 24);
  const idPrefix = flow.nextId('mv');

  if (visual.kind === 'fraction') {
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

  const specs = buildVisualMatrixSpecs({
    idPrefix,
    left: PAGE_MARGIN.left + 16,
    top: flow.y + 8,
    size: blockSize,
    visual: { kind: 'visual-matrix', gridSize: 3, cells: [] },
    meta: flow.generatorMeta,
  });
  flow.addObjects(specs, blockSize + 24);
}
