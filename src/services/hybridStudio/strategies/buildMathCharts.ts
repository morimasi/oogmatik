import { scaleBand, scaleLinear } from 'd3-scale';
import type {
  HybridGeneratorMeta,
  HybridObjectSpec,
} from '../../../components/hybrid-editor/types/editor.types';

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
  if (data.length === 0) return [];

  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const xScale = scaleBand<string>()
    .domain(data.map((d) => d.label))
    .range([0, width])
    .padding(0.25);

  const yScale = scaleLinear().domain([0, maxVal]).range([height, 0]);
  const specs: HybridObjectSpec[] = [];

  // X ve Y eksenleri
  specs.push(
    {
      type: 'line',
      hxId: `${idPrefix}_yaxis`,
      hxKind: 'chart-axis',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      x1: left,
      y1: top,
      x2: left,
      y2: top + height,
      stroke: '#334155',
      strokeWidth: 1.5,
      strokeUniform: true,
    },
    {
      type: 'line',
      hxId: `${idPrefix}_xaxis`,
      hxKind: 'chart-axis',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      x1: left,
      y1: top + height,
      x2: left + width,
      y2: top + height,
      stroke: '#334155',
      strokeWidth: 1.5,
      strokeUniform: true,
    }
  );

  const barW = xScale.bandwidth();
  data.forEach((d, idx) => {
    const bx = left + (xScale(d.label) ?? 0);
    const by = top + yScale(d.value);
    const bh = Math.max(2, height - yScale(d.value));

    specs.push({
      type: 'rect',
      hxId: `${idPrefix}_bar_${idx}`,
      hxKind: 'chart-bar',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      left: bx,
      top: by,
      width: barW,
      height: bh,
      rx: 3,
      ry: 3,
      fill: d.color ?? '#4F46E5',
      stroke: '#1e293b',
      strokeWidth: 1,
      strokeUniform: true,
    });

    specs.push({
      type: 'textbox',
      hxId: `${idPrefix}_lbl_${idx}`,
      hxKind: 'chart-label',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: meta,
      text: d.label,
      left: bx,
      top: top + height + 6,
      width: barW,
      textAlign: 'center',
      fontSize: 11,
      fontFamily: 'Lexend',
      fill: '#334155',
    });
  });

  return specs;
}
