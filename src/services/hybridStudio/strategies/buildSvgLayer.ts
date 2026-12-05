import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import { createAvatar } from '@dicebear/core';
import { botttsNeutral, initials, shapes } from '@dicebear/collection';
import { getPhosphorIconSvg } from '../vectorAssetRegistry';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  PageFlow,
  SERIES_COLORS,
  createCircleSpec,
  createImageSpec,
  createLineSpec,
  createRectSpec,
  createTextSpec,
} from '../layout';

/**
 * Vektör katmanı üreticileri.
 *
 * 1) `svgToDataUrl` / `buildSvgSpecs`: etkinlik verisinde hazır SVG işaretlemesi
 *    varsa (AI çıktıları, haritalar, simetri ızgaraları) tuvalde taşınabilir ve
 *    ölçeklenebilir bir görsel katman olarak yerleştirilir.
 * 2) `buildChartSpecs`: `grafik`/`graphic` veri yüklerinden (sıklık, sütun,
 *    çizgi, pasta) **saf Fabric şekilleriyle** düzenlenebilir grafik üretir;
 *    böylece hiçbir React render motoruna bağımlılık doğmaz.
 *
 * Her iki üretici de Lexend + yüksek kontrast + sıfır görsel gürültü kuralına uyar.
 */

const MAX_SVG_HEIGHT = 360;

export const svgToDataUrl = (svg: string): string =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;

/** SVG'nin doğal ölçüsünü viewBox/width-height üzerinden okur. */
export const parseSvgIntrinsicSize = (svg: string): { width: number; height: number } => {
  const viewBox = /viewBox\s*=\s*["']([^"']+)["']/i.exec(svg);
  if (viewBox) {
    const parts = viewBox[1]
      .trim()
      .split(/[\s,]+/)
      .map((value) => Number.parseFloat(value));
    if (parts.length === 4 && parts.every((value) => Number.isFinite(value))) {
      if (parts[2] > 0 && parts[3] > 0) return { width: parts[2], height: parts[3] };
    }
  }
  const widthMatch = /width\s*=\s*["']([\d.]+)/i.exec(svg);
  const heightMatch = /height\s*=\s*["']([\d.]+)/i.exec(svg);
  const width = widthMatch ? Number.parseFloat(widthMatch[1]) : 0;
  const height = heightMatch ? Number.parseFloat(heightMatch[1]) : 0;
  if (width > 0 && height > 0) return { width, height };
  return { width: 640, height: 360 };
};

export const buildSvgSpecs = (
  flow: PageFlow,
  options: { svg: string; caption?: string; maxWidth?: number }
): number => {
  const svg = options.svg?.trim();
  if (!svg) return 0;
  const intrinsic = parseSvgIntrinsicSize(svg);
  const maxWidth = Math.min(options.maxWidth ?? CONTENT_WIDTH, CONTENT_WIDTH);
  const scale = Math.min(1, maxWidth / intrinsic.width, MAX_SVG_HEIGHT / intrinsic.height);
  const width = Math.max(40, intrinsic.width * scale);
  const height = Math.max(40, intrinsic.height * scale);
  const captionHeight = options.caption ? 22 : 0;

  flow.ensure(captionHeight + height + 16);
  const left = PAGE_MARGIN.left + Math.max(0, Math.round((CONTENT_WIDTH - width) / 2));
  const top = flow.y;
  const meta = flow.generatorMeta;
  const specs: HybridObjectSpec[] = [];

  if (options.caption) {
    specs.push(
      createTextSpec(flow.nextId('svg-caption'), {
        text: options.caption,
        left: PAGE_MARGIN.left,
        top,
        width: CONTENT_WIDTH,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        align: 'center',
        meta,
      })
    );
  }

  specs.push(
    createImageSpec(flow.nextId('svg'), {
      src: svgToDataUrl(svg),
      left,
      top: top + captionHeight,
      width,
      height,
      meta,
      kind: 'svg',
    })
  );

  flow.addObjects(specs, captionHeight + height);
  flow.spacer(16);
  return captionHeight + height + 16;
};

export interface ChartInput {
  kind: 'bar' | 'line' | 'pie';
  labels: string[];
  values: number[];
  caption?: string;
}

const PLOT_WIDTH = CONTENT_WIDTH - 24;
const PLOT_HEIGHT = 200;

export const buildChartSpecs = (flow: PageFlow, chart: ChartInput): number => {
  const labels = chart.labels.map((label) => `${label ?? ''}`.trim()).filter(Boolean);
  const values = chart.values
    .map((value) => (Number.isFinite(value) ? value : 0))
    .slice(0, labels.length);
  if (!labels.length || !values.length) return 0;

  const totalHeight = PLOT_HEIGHT + 60 + (chart.caption ? 22 : 0);
  flow.ensure(totalHeight + 16);

  const meta = flow.generatorMeta;
  const specs: HybridObjectSpec[] = [];
  const left = PAGE_MARGIN.left;
  let top = flow.y;

  if (chart.caption) {
    specs.push(
      createTextSpec(flow.nextId('chart-caption'), {
        text: chart.caption,
        left,
        top,
        width: CONTENT_WIDTH,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
      })
    );
    top += 22;
  }

  specs.push(
    createRectSpec(flow.nextId('chart-bg'), {
      left,
      top,
      width: CONTENT_WIDTH,
      height: PLOT_HEIGHT + 54,
      fill: PALETTE.paper,
      stroke: PALETTE.line,
      strokeWidth: 1,
      rx: 10,
      meta,
      kind: 'chart-frame',
    })
  );

  const plotLeft = left + 16;
  const plotTop = top + 16;
  const maxValue = Math.max(...values, 1);
  const plotBottom = plotTop + PLOT_HEIGHT;

  if (chart.kind === 'pie') {
    const centerX = left + CONTENT_WIDTH / 2;
    const centerY = plotTop + PLOT_HEIGHT / 2;
    const radius = Math.min(PLOT_HEIGHT, 320) / 2 - 6;
    const total = values.reduce((sum, value) => sum + Math.max(0, value), 0) || 1;
    let angleStart = -Math.PI / 2;
    values.forEach((value, index) => {
      const slice = (Math.max(0, value) / total) * Math.PI * 2;
      const angleEnd = angleStart + slice;
      const color = SERIES_COLORS[index % SERIES_COLORS.length];
      if (slice > 0.001) {
        const points: Array<{ x: number; y: number }> = [{ x: 0, y: 0 }];
        const steps = Math.max(3, Math.ceil(slice / 0.12));
        for (let step = 0; step <= steps; step += 1) {
          const angle = angleStart + (slice * step) / steps;
          points.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
        }
        specs.push({
          type: 'Polygon',
          hxId: flow.nextId('chart-slice'),
          hxKind: 'chart-slice',
          hxOrigin: 'generator',
          hxLayer: 'content',
          hxGenerator: meta,
          left: centerX,
          top: centerY,
          points,
          fill: color,
          stroke: PALETTE.paper,
          strokeWidth: 1.5,
          opacity: 0.92,
          objectCaching: false,
        });
      }
      angleStart = angleEnd;
    });
    // Lejant
    labels.forEach((label, index) => {
      const legendTop = plotBottom + 8 + index * 16;
      if (legendTop > plotBottom + 48) return;
      specs.push(
        createRectSpec(flow.nextId('chart-legend-swatch'), {
          left: plotLeft,
          top: legendTop + 2,
          width: 10,
          height: 10,
          fill: SERIES_COLORS[index % SERIES_COLORS.length],
          stroke: PALETTE.line,
          strokeWidth: 0,
          rx: 2,
          meta,
          kind: 'chart-legend',
        })
      );
      specs.push(
        createTextSpec(flow.nextId('chart-legend-label'), {
          text: `${label} (${values[index] ?? 0})`,
          left: plotLeft + 16,
          top: legendTop,
          width: CONTENT_WIDTH / 2 - 30,
          fontSize: 9.5,
          fill: PALETTE.body,
          meta,
        })
      );
    });
  } else {
    // Eksenler
    specs.push(
      createLineSpec(flow.nextId('chart-axis-y'), {
        x1: plotLeft,
        y1: plotTop,
        x2: plotLeft,
        y2: plotBottom,
        stroke: PALETTE.gridLine,
        strokeWidth: 1.5,
        meta,
      })
    );
    specs.push(
      createLineSpec(flow.nextId('chart-axis-x'), {
        x1: plotLeft,
        y1: plotBottom,
        x2: plotLeft + PLOT_WIDTH,
        y2: plotBottom,
        stroke: PALETTE.gridLine,
        strokeWidth: 1.5,
        meta,
      })
    );

    const step = labels.length > 1 ? PLOT_WIDTH / (labels.length - 1) : PLOT_WIDTH;
    if (chart.kind === 'bar') {
      const slot = PLOT_WIDTH / labels.length;
      const barWidth = Math.max(10, Math.min(46, slot * 0.58));
      values.forEach((value, index) => {
        const barHeight = Math.max(2, (Math.max(0, value) / maxValue) * (PLOT_HEIGHT - 16));
        const x = plotLeft + slot * index + (slot - barWidth) / 2;
        const y = plotBottom - barHeight;
        const color = SERIES_COLORS[index % SERIES_COLORS.length];
        specs.push(
          createRectSpec(flow.nextId('chart-bar'), {
            left: x,
            top: y,
            width: barWidth,
            height: barHeight,
            fill: color,
            stroke: color,
            strokeWidth: 1,
            rx: 4,
            meta,
            kind: 'chart-bar',
          })
        );
        specs.push(
          createTextSpec(flow.nextId('chart-value'), {
            text: String(value),
            left: x - 6,
            top: y - 16,
            width: barWidth + 12,
            fontSize: 9.5,
            bold: true,
            fill: PALETTE.body,
            align: 'center',
            meta,
          })
        );
      });
    } else {
      const points = values.map((value, index) => ({
        x: plotLeft + step * index,
        y: plotBottom - Math.max(0, value) / maxValue * (PLOT_HEIGHT - 16),
      }));
      points.forEach((point, index) => {
        if (index === 0) return;
        const previous = points[index - 1];
        specs.push(
          createLineSpec(flow.nextId('chart-line'), {
            x1: previous.x,
            y1: previous.y,
            x2: point.x,
            y2: point.y,
            stroke: PALETTE.accent,
            strokeWidth: 2.5,
            meta,
          })
        );
      });
      points.forEach((point, index) => {
        specs.push(
          createCircleSpec(flow.nextId('chart-point'), {
            left: point.x - 4,
            top: point.y - 4,
            radius: 4.5,
            fill: PALETTE.paper,
            stroke: SERIES_COLORS[index % SERIES_COLORS.length],
            strokeWidth: 2,
            meta,
          })
        );
        specs.push(
          createTextSpec(flow.nextId('chart-value'), {
            text: String(values[index] ?? ''),
            left: point.x - 16,
            top: point.y - 20,
            width: 32,
            fontSize: 9,
            bold: true,
            fill: PALETTE.body,
            align: 'center',
            meta,
          })
        );
      });
    }

    // Etiketler
    const labelSlot = PLOT_WIDTH / Math.max(1, labels.length);
    labels.forEach((label, index) => {
      specs.push(
        createTextSpec(flow.nextId('chart-label'), {
          text: label,
          left: plotLeft + labelSlot * index,
          top: plotBottom + 6,
          width: labelSlot,
          fontSize: 9,
          fill: PALETTE.muted,
          align: 'center',
          meta,
        })
      );
    });
  }

  flow.addObjects(specs, totalHeight);
  flow.spacer(16);
  return totalHeight + 16;
};

/* --------------------------- DiceBear / Phosphor ---------------------------- */

export type AvatarStyle = 'initials' | 'shapes' | 'bottts';

/**
 * DiceBear avatarı — `@dicebear/core` + `@dicebear/collection`.
 *
 * Üretilen SVG veri adresi olarak yerleştirilir; deterministik `seed` sayesinde
 * aynı etkinlik her açılışta aynı avatarı üretir (öğrenci kâğıtlarında tutarlılık).
 */
export const createAvatarSvg = (
  seed: string,
  style: AvatarStyle = 'shapes',
  size = 128
): string | null => {
  try {
    const collection = style === 'initials' ? initials : style === 'bottts' ? botttsNeutral : shapes;
    const avatar = createAvatar(collection, { seed: seed || 'hibrit', size });
    const svg = avatar.toString().trim();
    return svg.startsWith('<svg') ? svg : null;
  } catch {
    return null;
  }
};

export const buildAvatarSpecs = (
  flow: PageFlow,
  options: { seed: string; style?: AvatarStyle; label?: string; size?: number }
): number => {
  const size = Math.max(48, Math.min(options.size ?? 76, 160));
  const svg = createAvatarSvg(options.seed, options.style ?? 'shapes', 128);
  if (!svg) return 0;
  flow.ensure(size + (options.label ? 26 : 12));
  const left = PAGE_MARGIN.left;
  const top = flow.y;
  const specs: HybridObjectSpec[] = [
    createImageSpec(flow.nextId('avatar'), {
      src: svgToDataUrl(svg),
      left,
      top,
      width: size,
      height: size,
      meta: { ...flow.generatorMeta, sourceField: 'dicebear' },
      kind: 'avatar',
    }),
  ];
  if (options.label) {
    specs.push(
      createTextSpec(flow.nextId('avatar-label'), {
        text: options.label,
        left,
        top: top + size + 2,
        width: size,
        fontSize: 9.5,
        align: 'center',
        fill: PALETTE.muted,
        meta: flow.generatorMeta,
        kind: 'avatar-label',
      })
    );
  }
  flow.addObjects(specs, size + (options.label ? 22 : 6));
  flow.spacer(10);
  return size + 16;
};

/**
 * Phosphor ikonu — `@phosphor-icons/core` regular setinden derleme zamanında
 * gömülen SVG. İkon bulunamazsa metin rozet fallback'i basılır (boş kutu yok).
 */
export const buildIconSpecs = (
  flow: PageFlow,
  options: { name: string; label?: string; size?: number; color?: string }
): number => {
  const size = Math.max(28, Math.min(options.size ?? 56, 120));
  const svg = getPhosphorIconSvg(options.name);
  flow.ensure(size + 26);
  const left = PAGE_MARGIN.left;
  const top = flow.y;
  const specs: HybridObjectSpec[] = [];

  if (svg) {
    const tinted = options.color
      ? svg.replace(/currentColor/g, options.color)
      : svg;
    specs.push(
      createImageSpec(flow.nextId('icon'), {
        src: svgToDataUrl(tinted),
        left,
        top,
        width: size,
        height: size,
        meta: { ...flow.generatorMeta, sourceField: 'phosphor' },
        kind: 'vector-icon',
      })
    );
  } else {
    specs.push(
      createTextSpec(flow.nextId('icon-fallback'), {
        text: options.label ?? options.name,
        left,
        top,
        width: size,
        fontSize: 10,
        bold: true,
        align: 'center',
        fill: PALETTE.accent,
        meta: flow.generatorMeta,
        kind: 'vector-icon-fallback',
      })
    );
  }

  if (options.label) {
    specs.push(
      createTextSpec(flow.nextId('icon-label'), {
        text: options.label,
        left: left + size + 10,
        top: top + size / 2 - 9,
        width: Math.max(60, CONTENT_WIDTH - size - 10),
        fontSize: 11,
        fill: PALETTE.body,
        meta: flow.generatorMeta,
        kind: 'vector-icon-label',
      })
    );
  }

  flow.addObjects(specs, size + 8);
  flow.spacer(10);
  return size + 18;
};

/**
 * Çok parçalı inline SVG'yi **ayrı ayrı seçilebilir** nesnelere böler.
 *
 * Her `<path>` kendi SVG belgesine sarılır; tüm parçalar aynı `viewBox` ve aynı
 * kutu ölçüsüyle yerleştirildiği için üst üste tam oturur. Öğretmen tek bir dalı
 * veya oku taşıyabilir. Tek parçalı SVG'de normal `buildSvgSpecs` kullanılır.
 */
export const buildInlineSvgSplitSpecs = (
  flow: PageFlow,
  options: { svg: string; caption?: string; maxWidth?: number }
): number => {
  const svg = options.svg?.trim();
  if (!svg) return 0;
  const pathMatches = svg.match(/<path\b[^>]*?\/?>/gi) ?? [];
  if (pathMatches.length < 2) return buildSvgSpecs(flow, options);

  const intrinsic = parseSvgIntrinsicSize(svg);
  const maxWidth = Math.min(options.maxWidth ?? CONTENT_WIDTH, CONTENT_WIDTH);
  const scale = Math.min(1, maxWidth / intrinsic.width, MAX_SVG_HEIGHT / intrinsic.height);
  const width = Math.max(40, intrinsic.width * scale);
  const height = Math.max(40, intrinsic.height * scale);
  const viewBoxMatch = /viewBox\s*=\s*["']([^"']+)["']/i.exec(svg);
  const viewBox = viewBoxMatch ? viewBoxMatch[1] : `0 0 ${intrinsic.width} ${intrinsic.height}`;
  const left = PAGE_MARGIN.left + Math.max(0, Math.round((CONTENT_WIDTH - width) / 2));
  const captionHeight = options.caption ? 22 : 0;
  flow.ensure(captionHeight + height + 16);
  const top = flow.y + captionHeight;
  const specs: HybridObjectSpec[] = [];

  if (options.caption) {
    specs.push(
      createTextSpec(flow.nextId('svg-caption'), {
        text: options.caption,
        left: PAGE_MARGIN.left,
        top: flow.y,
        width: CONTENT_WIDTH,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        align: 'center',
        meta: flow.generatorMeta,
      })
    );
  }

  pathMatches.forEach((pathMarkup) => {
    const part = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${intrinsic.width}" height="${intrinsic.height}">${pathMarkup}</svg>`;
    specs.push(
      createImageSpec(flow.nextId('svg-part'), {
        src: svgToDataUrl(part),
        left,
        top,
        width,
        height,
        meta: { ...flow.generatorMeta, sourceField: 'svg-part' },
        kind: 'svg-part',
      })
    );
  });

  flow.addObjects(specs, captionHeight + height);
  flow.spacer(16);
  return captionHeight + height + 16;
};
