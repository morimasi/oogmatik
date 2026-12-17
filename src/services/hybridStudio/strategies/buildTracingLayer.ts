import type {
  HybridGeneratorMeta,
  HybridObjectSpec,
} from '../../../components/hybrid-editor/types/editor.types';
import { CONTENT_WIDTH, PAGE_MARGIN, type PageFlow } from '../layout';
import { getLexendFont } from '../vectorAssetRegistry';

/**
 * Türkçe noktalı yazı (tracing) satırı + 4 çizgili güzel yazı kılavuzu üretir.
 * Font henüz önbellekte değilse senkron `Textbox` fallback devreye girer;
 * akış bloklanmaz ve asla boş sayfa kalmaz.
 */
export function buildTracingRowSpecs(params: {
  idPrefix: string;
  text: string;
  left: number;
  top: number;
  width: number;
  fontSize?: number;
  showFourLineGuide?: boolean;
  meta: HybridGeneratorMeta;
}): { specs: HybridObjectSpec[]; nextTop: number } {
  const fontSize = params.fontSize ?? 52;
  const specs: HybridObjectSpec[] = [];

  if (params.showFourLineGuide !== false) {
    const guides = [
      { ratio: 0.18, color: '#cbd5e1', dash: [4, 4] },
      { ratio: 0.52, color: '#94a3b8', dash: [3, 3] },
      { ratio: 1.0, color: '#475569', dash: undefined },
      { ratio: 1.28, color: '#cbd5e1', dash: [4, 4] },
    ];

    guides.forEach((g, idx) => {
      specs.push({
        type: 'line',
        hxId: `${params.idPrefix}_g_${idx}`,
        hxKind: 'tracing-guide',
        hxOrigin: 'generator',
        hxLayer: 'content',
        hxGenerator: params.meta,
        x1: params.left,
        y1: params.top + fontSize * g.ratio,
        x2: params.left + params.width,
        y2: params.top + fontSize * g.ratio,
        stroke: g.color,
        strokeWidth: 1,
        strokeDashArray: g.dash,
        strokeUniform: true,
      });
    });
  }

  const font = getLexendFont();

  if (font) {
    const pathData = font.getPath(params.text, 0, fontSize * 0.82, fontSize).toPathData(2);

    specs.push({
      type: 'path',
      hxId: `${params.idPrefix}_trace`,
      hxKind: 'tracing-glyph',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: params.meta,
      path: pathData,
      left: params.left + 8,
      top: params.top + fontSize * 0.18,
      fill: 'transparent',
      stroke: '#334155',
      strokeWidth: 1.5,
      strokeDashArray: [4, 3],
      strokeLineCap: 'round',
      strokeUniform: true,
    });
  } else {
    specs.push({
      type: 'textbox',
      hxId: `${params.idPrefix}_trace_fb`,
      hxKind: 'tracing-glyph',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: params.meta,
      text: params.text,
      left: params.left + 8,
      top: params.top + fontSize * 0.16,
      width: params.width - 16,
      fontSize,
      fontFamily: 'Lexend',
      fill: 'transparent',
      stroke: '#334155',
      strokeWidth: 1.2,
      strokeDashArray: [4, 3],
    });
  }

  return { specs, nextTop: params.top + Math.round(fontSize * 1.55) };
}

/**
 * Birden fazla noktalı yazı satırını `PageFlow` akışına yerleştirir.
 */
export function renderTracingRows(
  flow: PageFlow,
  items: Array<{ text: string; fontSize?: number; showFourLineGuide?: boolean }>,
  options?: { caption?: string }
): void {
  if (options?.caption) {
    flow.text(options.caption, { fontSize: 12, bold: true });
  }

  items.forEach((item, index) => {
    const fontSize = item.fontSize ?? 52;
    const rowHeight = Math.round(fontSize * 1.55);
    flow.ensure(rowHeight);
    const row = buildTracingRowSpecs({
      idPrefix: flow.nextId(`tr_${index}`),
      text: item.text,
      left: PAGE_MARGIN.left,
      top: flow.y,
      width: CONTENT_WIDTH,
      fontSize,
      showFourLineGuide: item.showFourLineGuide,
      meta: flow.generatorMeta,
    });
    flow.addObjects(row.specs, rowHeight);
  });
}
