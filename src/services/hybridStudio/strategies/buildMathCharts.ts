import { scaleBand, scaleLinear } from 'd3-scale';
import type {
  HybridGeneratorMeta,
  HybridObjectSpec,
} from '../../../components/hybrid-editor/types/editor.types';
import {
  PALETTE,
  SERIES_COLORS,
  createLineSpec,
  createRectSpec,
  createTextSpec,
} from '../layout';

export interface BarChartDatum {
  label: string;
  value: number;
  color?: string;
}

/**
 * LGS Veri Analizi soruları için `d3-scale` tabanlı headless sütun grafiği
 * `HybridObjectSpec[]` üretir. Tüm şekiller lokal koordinat ve `strokeUniform: true`
 * kurallarına uyar.
 */
export function buildMathBarChartSpecs(params: {
  idPrefix: string;
  left: number;
  top: number;
  width: number;
  height: number;
  data: BarChartDatum[];
  meta: HybridGeneratorMeta;
}): HybridObjectSpec[] {
  const { idPrefix, left, top, width, height, data, meta } = params;
  const validData = data
    .map((datum) => ({
      ...datum,
      label: datum.label.trim(),
    }))
    .filter(
      (datum) =>
        datum.label.length > 0 &&
        Number.isFinite(datum.value)
    );
  if (
    validData.length === 0 ||
    !Number.isFinite(left) ||
    !Number.isFinite(top) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return [];
  }

  const minVal = Math.min(0, ...validData.map((datum) => datum.value));
  const maxVal = Math.max(0, ...validData.map((datum) => datum.value));
  const domainMin = minVal === maxVal ? -1 : minVal;
  const domainMax = minVal === maxVal ? 1 : maxVal;
  const indices = validData.map((_, index) => index);
  const xScale = scaleBand<number>()
    .domain(indices)
    .range([0, width])
    .padding(0.25);

  const yScale = scaleLinear().domain([domainMin, domainMax]).range([height, 0]);
  const zeroY = top + yScale(0);
  const specs: HybridObjectSpec[] = [];

  // X ve Y eksenleri
  specs.push(
    {
      ...createLineSpec(`${idPrefix}_yaxis`, {
        x1: left,
        y1: top,
        x2: left,
        y2: top + height,
        stroke: PALETTE.ink,
        strokeWidth: 1.5,
        meta,
      }),
      hxKind: 'chart-axis',
    },
    {
      ...createLineSpec(`${idPrefix}_xaxis`, {
        x1: left,
        y1: zeroY,
        x2: left + width,
        y2: zeroY,
        stroke: PALETTE.ink,
        strokeWidth: 1.5,
        meta,
      }),
      hxKind: 'chart-axis',
    }
  );

  const barW = xScale.bandwidth();
  validData.forEach((datum, index) => {
    const bx = left + (xScale(index) ?? 0);
    const valueY = top + yScale(datum.value);
    const barTop = Math.min(valueY, zeroY);
    const barHeight = Math.max(2, Math.abs(zeroY - valueY));
    const color =
      typeof datum.color === 'string' && /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(datum.color)
        ? datum.color
        : SERIES_COLORS[index % SERIES_COLORS.length];

    specs.push(
      {
        ...createRectSpec(`${idPrefix}_bar_${index}`, {
          left: bx,
          top: barTop,
          width: barW,
          height: barHeight,
          fill: color,
          stroke: PALETTE.ink,
          strokeWidth: 1,
          rx: 3,
          meta,
          kind: 'chart-bar',
        }),
        strokeUniform: true,
      },
      createTextSpec(`${idPrefix}_lbl_${index}`, {
        text: datum.label,
        left: bx,
        top: top + height + 6,
        width: barW,
        align: 'center',
        fontSize: 10,
        fill: PALETTE.body,
        meta,
        kind: 'chart-label',
      }),
      createTextSpec(`${idPrefix}_value_${index}`, {
        text: String(datum.value),
        left: bx,
        top: Math.max(top, barTop - 16),
        width: barW,
        align: 'center',
        fontSize: 9,
        bold: true,
        fill: PALETTE.body,
        meta,
        kind: 'chart-value',
      })
    );
  });

  return specs;
}
