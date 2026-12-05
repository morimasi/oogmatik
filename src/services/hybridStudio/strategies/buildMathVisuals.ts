import { arc as d3Arc } from 'd3-shape';
import { scaleBand } from '@visx/scale';
import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PALETTE,
  PAGE_MARGIN,
  PageFlow,
  SERIES_COLORS,
  createCircleSpec,
  createLineSpec,
  createRectSpec,
  createTextSpec,
} from '../layout';

/**
 * Matematik görselleri — `d3-shape` yay üreteci + `@visx/scale` bant ölçeği.
 *
 * Kesir daireleri, simetri ızgarası, örüntü dizisi ve açı gösterimi **saf
 * Fabric şekilleri** olarak üretilir; hiçbiri raster değildir. Böylece öğretmen
 * dilimi, ekseni veya örüntü adımını tek tek taşıyıp renklendirebilir.
 *
 * Kural: yay yolları lokal (0, 0) merkezinde üretilir, sayfa konumu
 * `originX/originY: 'center'` + `left/top` ile verilir.
 */

export type MathVisualKind = 'fraction' | 'symmetry' | 'pattern' | 'angle' | 'bar-model';

export interface MathVisualInput {
  kind: MathVisualKind;
  /** Kesir: pay. */
  numerator?: number;
  /** Kesir: payda (1–24). */
  denominator?: number;
  /** Simetri: eksen sayısı (1 = dikey, 2 = dikey+yatay, 4 = dört eksen). */
  axes?: 1 | 2 | 4;
  /** Örüntü: adım etiketleri (şekil veya harf). */
  stages?: string[];
  /** Açı: derece (0–360). */
  degrees?: number;
  /** Çubuk model: parça değerleri. */
  values?: number[];
  label?: string;
  seed?: number;
}

const clampInt = (value: unknown, min: number, max: number, fallback: number): number => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(min, Math.min(max, Math.round(numeric)));
};

const arcPath = (radius: number, startAngle: number, endAngle: number): string => {
  try {
    const generator = d3Arc<number>()
      .innerRadius(0)
      .outerRadius(radius)
      .startAngle(() => startAngle)
      .endAngle(() => endAngle);
    return generator(0) ?? '';
  } catch {
    return '';
  }
};

const annulusArc = (inner: number, outer: number, startAngle: number, endAngle: number): string => {
  try {
    const generator = d3Arc<number>()
      .innerRadius(inner)
      .outerRadius(outer)
      .startAngle(() => startAngle)
      .endAngle(() => endAngle);
    return generator(0) ?? '';
  } catch {
    return '';
  }
};

const pathSpec = (
  flow: PageFlow,
  options: {
    id: string;
    kind: string;
    path: string;
    left: number;
    top: number;
    fill: string;
    stroke?: string;
    strokeWidth?: number;
    originCenter?: boolean;
  }
): HybridObjectSpec | null => {
  if (!options.path) return null;
  return {
    type: 'Path',
    hxId: options.id,
    hxKind: options.kind,
    hxOrigin: 'generator',
    hxLayer: 'content',
    hxGenerator: flow.generatorMeta,
    path: options.path,
    left: options.left,
    top: options.top,
    fill: options.fill,
    stroke: options.stroke ?? PALETTE.ink,
    strokeWidth: options.strokeWidth ?? 1.5,
    strokeUniform: true,
    ...(options.originCenter ? { originX: 'center', originY: 'center' } : {}),
    objectCaching: false,
  };
};

/* ------------------------------- Kesir dairesi ------------------------------ */

export const buildFractionVisual = (
  flow: PageFlow,
  input: { numerator?: number; denominator?: number; label?: string }
): number => {
  const denominator = clampInt(input.denominator, 1, 24, 4);
  const numerator = clampInt(input.numerator, 0, denominator, 1);
  const size = 224;
  flow.ensure(size + 40);
  const left = PAGE_MARGIN.left + Math.round((CONTENT_WIDTH - size) / 2);
  const top = flow.y;
  const centerX = left + size / 2;
  const centerY = top + size / 2;
  const radius = size / 2 - 10;
  const specs: HybridObjectSpec[] = [];

  const slice = (Math.PI * 2) / denominator;
  for (let index = 0; index < denominator; index += 1) {
    const start = -Math.PI / 2 + index * slice;
    const spec = pathSpec(flow, {
      id: flow.nextId('fraction-slice'),
      kind: 'math-fraction-slice',
      path: arcPath(radius, start, start + slice),
      left: centerX,
      top: centerY,
      originCenter: true,
      fill: index < numerator ? SERIES_COLORS[0] : PALETTE.paper,
      stroke: PALETTE.paper,
      strokeWidth: 2,
    });
    if (spec) specs.push(spec);
  }

  const outline = pathSpec(flow, {
    id: flow.nextId('fraction-outline'),
    kind: 'math-fraction-outline',
    path: arcPath(radius, 0, Math.PI * 2),
    left: centerX,
    top: centerY,
    originCenter: true,
    fill: 'transparent',
    stroke: PALETTE.ink,
    strokeWidth: 2,
  });
  if (outline) specs.push(outline);

  specs.push(
    createTextSpec(flow.nextId('fraction-label'), {
      text: input.label ?? `${numerator}/${denominator}`,
      left,
      top: top + size - 2,
      width: size,
      fontSize: 16,
      bold: true,
      align: 'center',
      fill: PALETTE.ink,
      meta: flow.generatorMeta,
      kind: 'math-fraction-label',
    })
  );

  flow.addObjects(specs, size + 22);
  flow.spacer(14);
  return size + 36;
};

/* -------------------------------- Simetri ---------------------------------- */

export const buildSymmetryGrid = (
  flow: PageFlow,
  input: { axes?: 1 | 2 | 4; label?: string }
): number => {
  const axes = input.axes === 4 ? 4 : input.axes === 2 ? 2 : 1;
  const size = 260;
  const cells = 4;
  flow.ensure(size + 36);
  const left = PAGE_MARGIN.left + Math.round((CONTENT_WIDTH - size) / 2);
  const top = flow.y;
  const cellBand = scaleBand<number>({
    domain: Array.from({ length: cells }, (_, index) => index),
    range: [0, size],
    paddingInner: 0,
  });
  const cellSize = cellBand.bandwidth();
  const specs: HybridObjectSpec[] = [];

  specs.push(
    createRectSpec(flow.nextId('symmetry-frame'), {
      left,
      top,
      width: size,
      height: size,
      fill: PALETTE.paper,
      stroke: PALETTE.gridLine,
      strokeWidth: 1.5,
      rx: 0,
      meta: flow.generatorMeta,
      kind: 'math-symmetry-frame',
    })
  );

  // Sol üst çeyrek dolu; aynalanan çeyrekler kesikli hayalet.
  for (let row = 0; row < cells / 2; row += 1) {
    for (let col = 0; col < cells / 2; col += 1) {
      const filled = (row + col) % 3 !== 2;
      const color = SERIES_COLORS[(row * 2 + col) % SERIES_COLORS.length];
      specs.push(
        createRectSpec(flow.nextId('symmetry-cell'), {
          left: left + (cellBand(col) ?? 0) + 2,
          top: top + (cellBand(row) ?? 0) + 2,
          width: cellSize - 4,
          height: cellSize - 4,
          fill: filled ? color : PALETTE.accentSoft,
          stroke: color,
          strokeWidth: 1,
          rx: 3,
          meta: flow.generatorMeta,
          kind: 'math-symmetry-cell',
        })
      );
      // Ayna: yatay ve dikey yansıma.
      const mirrorCol = cells - 1 - col;
      const mirrorRow = cells - 1 - row;
      const mirrorColor = SERIES_COLORS[(mirrorRow + mirrorCol) % SERIES_COLORS.length];
      specs.push(
        createRectSpec(flow.nextId('symmetry-mirror'), {
          left: left + (cellBand(mirrorCol) ?? 0) + 2,
          top: top + (cellBand(row) ?? 0) + 2,
          width: cellSize - 4,
          height: cellSize - 4,
          fill: 'transparent',
          stroke: mirrorColor,
          strokeWidth: 1.5,
          rx: 3,
          meta: flow.generatorMeta,
          kind: 'math-symmetry-mirror',
        })
      );
      specs.push(
        createRectSpec(flow.nextId('symmetry-mirror'), {
          left: left + (cellBand(col) ?? 0) + 2,
          top: top + (cellBand(mirrorRow) ?? 0) + 2,
          width: cellSize - 4,
          height: cellSize - 4,
          fill: 'transparent',
          stroke: mirrorColor,
          strokeWidth: 1.5,
          rx: 3,
          meta: flow.generatorMeta,
          kind: 'math-symmetry-mirror',
        })
      );
    }
  }

  const axis = (x1: number, y1: number, x2: number, y2: number): void => {
    const spec = createLineSpec(flow.nextId('symmetry-axis'), {
      x1,
      y1,
      x2,
      y2,
      stroke: PALETTE.rose,
      strokeWidth: 1.6,
      dash: [8, 5],
      meta: flow.generatorMeta,
    });
    spec.hxKind = 'math-symmetry-axis';
    specs.push(spec);
  };
  axis(left + size / 2, top, left + size / 2, top + size);
  if (axes >= 2) axis(left, top + size / 2, left + size, top + size / 2);
  if (axes >= 4) {
    axis(left, top, left + size, top + size);
    axis(left + size, top, left, top + size);
  }

  specs.push(
    createTextSpec(flow.nextId('symmetry-caption'), {
      text: input.label ?? 'Simetri eksenini tamamla',
      left,
      top: top + size + 4,
      width: size,
      fontSize: 11,
      align: 'center',
      fill: PALETTE.muted,
      meta: flow.generatorMeta,
      kind: 'math-symmetry-caption',
    })
  );

  flow.addObjects(specs, size + 24);
  flow.spacer(14);
  return size + 38;
};

/* -------------------------------- Örüntü ----------------------------------- */

const PATTERN_SHAPES = ['circle', 'triangle', 'square', 'star'] as const;

const shapeSpec = (
  flow: PageFlow,
  shape: string,
  left: number,
  top: number,
  size: number,
  color: string,
  dashed: boolean
): HybridObjectSpec => {
  const normalized = PATTERN_SHAPES.find((candidate) => shape.toLocaleLowerCase('tr-TR').includes(candidate));
  if (normalized === 'square') {
    const spec = createRectSpec(flow.nextId('pattern-shape'), {
      left,
      top,
      width: size,
      height: size,
      fill: dashed ? 'transparent' : color,
      stroke: color,
      strokeWidth: 1.6,
      rx: 4,
      meta: flow.generatorMeta,
      kind: 'math-pattern-shape',
    });
    spec.hxKind = 'math-pattern-shape';
    return spec;
  }
  if (normalized === 'triangle') {
    return {
      type: 'Triangle',
      hxId: flow.nextId('pattern-shape'),
      hxKind: 'math-pattern-shape',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: flow.generatorMeta,
      left: left + size / 2,
      top: top + size / 2,
      width: size,
      height: size,
      originX: 'center',
      originY: 'center',
      fill: dashed ? 'transparent' : color,
      stroke: color,
      strokeWidth: 1.6,
      objectCaching: false,
    };
  }
  const spec = createCircleSpec(flow.nextId('pattern-shape'), {
    left,
    top,
    radius: size / 2,
    fill: dashed ? 'transparent' : color,
    stroke: color,
    strokeWidth: 1.6,
    meta: flow.generatorMeta,
  });
  spec.hxKind = 'math-pattern-shape';
  return spec;
};

export const buildPatternRow = (
  flow: PageFlow,
  input: { stages?: string[]; label?: string }
): number => {
  const stages = (input.stages ?? []).map((stage) => `${stage}`.trim()).filter(Boolean).slice(0, 6);
  const sequence = stages.length ? stages : ['daire', 'üçgen', 'daire', 'üçgen'];
  const total = 5;
  const boxSize = 56;
  const gap = 14;
  const rowWidth = Math.min(CONTENT_WIDTH, total * boxSize + (total - 1) * gap + 40);
  flow.ensure(boxSize + 52);
  const left = PAGE_MARGIN.left + Math.round((CONTENT_WIDTH - rowWidth) / 2);
  const top = flow.y + 8;
  const band = scaleBand<number>({
    domain: Array.from({ length: total }, (_, index) => index),
    range: [0, rowWidth],
    paddingInner: 0,
  });
  const specs: HybridObjectSpec[] = [];

  for (let index = 0; index < total; index += 1) {
    const shape = sequence[index % sequence.length];
    const x = left + (band(index) ?? 0) + (rowWidth / total - boxSize) / 2;
    const isBlank = index >= total - 1;
    specs.push(
      shapeSpec(
        flow,
        shape,
        x,
        top,
        boxSize,
        SERIES_COLORS[index % SERIES_COLORS.length],
        isBlank
      )
    );
    if (!isBlank) {
      specs.push(
        createTextSpec(flow.nextId('pattern-arrow'), {
          text: '→',
          left: x + boxSize + 2,
          top: top + boxSize / 2 - 9,
          width: gap,
          fontSize: 12,
          align: 'center',
          fill: PALETTE.muted,
          meta: flow.generatorMeta,
          kind: 'math-pattern-arrow',
        })
      );
    }
  }

  specs.push(
    createTextSpec(flow.nextId('pattern-caption'), {
      text: input.label ?? 'Örüntüyü tamamla',
      left: PAGE_MARGIN.left,
      top: top + boxSize + 6,
      width: CONTENT_WIDTH,
      fontSize: 11,
      align: 'center',
      fill: PALETTE.muted,
      meta: flow.generatorMeta,
      kind: 'math-pattern-caption',
    })
  );

  flow.addObjects(specs, boxSize + 30);
  flow.spacer(14);
  return boxSize + 44;
};

/* --------------------------------- Açı ------------------------------------- */

export const buildAngleVisual = (
  flow: PageFlow,
  input: { degrees?: number; label?: string }
): number => {
  const degrees = clampInt(input.degrees, 1, 360, 90);
  const box = 220;
  flow.ensure(box + 30);
  const vertexX = PAGE_MARGIN.left + 44;
  const vertexY = flow.y + box - 30;
  const armLength = 150;
  const specs: HybridObjectSpec[] = [];

  specs.push(
    createLineSpec(flow.nextId('angle-arm'), {
      x1: vertexX,
      y1: vertexY,
      x2: vertexX + armLength,
      y2: vertexY,
      stroke: PALETTE.ink,
      strokeWidth: 2,
      meta: flow.generatorMeta,
    })
  );

  const radians = (Math.min(degrees, 180) * Math.PI) / 180;
  specs.push(
    createLineSpec(flow.nextId('angle-arm'), {
      x1: vertexX,
      y1: vertexY,
      x2: vertexX + Math.cos(radians) * armLength,
      y2: vertexY - Math.sin(radians) * armLength,
      stroke: PALETTE.ink,
      strokeWidth: 2,
      meta: flow.generatorMeta,
    })
  );

  const arc = pathSpec(flow, {
    id: flow.nextId('angle-arc'),
    kind: 'math-angle-arc',
    path: annulusArc(44, 46, -radians, 0),
    left: vertexX,
    top: vertexY,
    originCenter: true,
    fill: 'transparent',
    stroke: PALETTE.accent,
    strokeWidth: 2,
  });
  if (arc) specs.push(arc);

  specs.push(
    createTextSpec(flow.nextId('angle-label'), {
      text: input.label ?? `${degrees}°`,
      left: vertexX + 52,
      top: vertexY - 44,
      width: 90,
      fontSize: 14,
      bold: true,
      fill: PALETTE.accent,
      meta: flow.generatorMeta,
      kind: 'math-angle-label',
    })
  );

  flow.addObjects(specs, box);
  flow.spacer(14);
  return box + 14;
};

/* ------------------------------- Çubuk model -------------------------------- */

export const buildBarModel = (
  flow: PageFlow,
  input: { values?: number[]; label?: string }
): number => {
  const values = (input.values ?? []).map((value) => (Number.isFinite(value) ? Math.max(0, value) : 0));
  const parts = values.length ? values.slice(0, 8) : [1, 1, 1, 1];
  const width = Math.min(CONTENT_WIDTH, 520);
  const height = 74;
  flow.ensure(height + 40);
  const left = PAGE_MARGIN.left + Math.round((CONTENT_WIDTH - width) / 2);
  const top = flow.y + 6;
  const total = parts.reduce((sum, value) => sum + value, 0) || 1;
  const band = scaleBand<number>({
    domain: parts.map((_, index) => index),
    range: [0, width],
    paddingInner: 0,
  });
  const specs: HybridObjectSpec[] = [];

  parts.forEach((value, index) => {
    const partWidth = (value / total) * width;
    const x = left + (band(index) ?? 0);
    specs.push(
      createRectSpec(flow.nextId('bar-model-part'), {
        left: x,
        top,
        width: Math.max(6, partWidth),
        height,
        fill: SERIES_COLORS[index % SERIES_COLORS.length],
        stroke: PALETTE.paper,
        strokeWidth: 2,
        rx: 0,
        meta: flow.generatorMeta,
        kind: 'math-bar-model-part',
      })
    );
    specs.push(
      createTextSpec(flow.nextId('bar-model-value'), {
        text: String(value),
        left: x,
        top: top + height / 2 - 9,
        width: Math.max(6, partWidth),
        fontSize: 13,
        bold: true,
        align: 'center',
        fill: PALETTE.paper,
        meta: flow.generatorMeta,
        kind: 'math-bar-model-value',
      })
    );
  });

  specs.push(
    createTextSpec(flow.nextId('bar-model-caption'), {
      text: input.label ?? 'Bütün ve parçalar',
      left,
      top: top + height + 6,
      width,
      fontSize: 11,
      align: 'center',
      fill: PALETTE.muted,
      meta: flow.generatorMeta,
      kind: 'math-bar-model-caption',
    })
  );

  flow.addObjects(specs, height + 28);
  flow.spacer(14);
  return height + 42;
};

/** Akışa tek bir matematik görseli yerleştirir; tüketilen yüksekliği döndürür. */
export const buildMathVisualSpecs = (flow: PageFlow, visual: MathVisualInput): number => {
  switch (visual.kind) {
    case 'fraction':
      return buildFractionVisual(flow, visual);
    case 'symmetry':
      return buildSymmetryGrid(flow, visual);
    case 'pattern':
      return buildPatternRow(flow, visual);
    case 'angle':
      return buildAngleVisual(flow, visual);
    case 'bar-model':
      return buildBarModel(flow, visual);
    default:
      return 0;
  }
};
