import type { HybridGeneratorMeta, HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import { CONTENT_WIDTH, PAGE_MARGIN, PALETTE, PageFlow, createLineSpec, createTextSpec } from '../layout';
import { getLexendFont } from '../vectorAssetRegistry';

/**
 * Noktalı yazı (tracing) üreticisi — `opentype.js` + Lexend TTF.
 *
 * Türkçe kelimeler gerçek glif yollarına çevrilir; üstüne 4 çizgili güzel yazı
 * kılavuzu (üst yardımcı, üst sınır, taban, alt sınır) basılır. Font önbellekte
 * değilse **senkron** fallback devreye girer: kesikli `Textbox` — boş sayfa yok.
 *
 * Kural: glif yolu lokal (0, 0) orijininde ve taban çizgisi `fontSize * 0.82`
 * olacak şekilde üretilir; sayfa konumu yalnız `left`/`top` ile verilir.
 */

export interface TracingRowOptions {
  idPrefix: string;
  text: string;
  left: number;
  top: number;
  width: number;
  fontSize?: number;
  showFourLineGuide?: boolean;
  /** Kaç kez tekrar izleneceği (1–3). */
  repetitions?: number;
  meta: HybridGeneratorMeta;
}

export const TRACING_GUIDE_RATIOS = [
  { ratio: 0.18, color: '#CBD5E1', dash: [4, 4] as number[] | undefined },
  { ratio: 0.52, color: '#94A3B8', dash: [3, 3] as number[] | undefined },
  { ratio: 1.0, color: '#475569', dash: undefined },
  { ratio: 1.28, color: '#CBD5E1', dash: [4, 4] as number[] | undefined },
];

export const tracingRowHeight = (fontSize = 52): number => Math.round(fontSize * 1.55);

/** Tek satır noktalı yazı: kılavuz çizgileri + glif yolu (veya fallback). */
export const buildTracingRowSpecs = (
  params: TracingRowOptions
): { specs: HybridObjectSpec[]; nextTop: number } => {
  const fontSize = params.fontSize ?? 52;
  const repetitions = Math.max(1, Math.min(params.repetitions ?? 1, 3));
  const specs: HybridObjectSpec[] = [];

  if (params.showFourLineGuide !== false) {
    TRACING_GUIDE_RATIOS.forEach((guide, index) => {
      const spec = createLineSpec(`${params.idPrefix}_g_${index}`, {
        x1: params.left,
        y1: params.top + fontSize * guide.ratio,
        x2: params.left + params.width,
        y2: params.top + fontSize * guide.ratio,
        stroke: guide.color,
        strokeWidth: 1,
        dash: guide.dash,
        meta: params.meta,
      });
      spec.hxKind = 'tracing-guide';
      spec.strokeUniform = true;
      specs.push(spec);
    });
  }

  const font = getLexendFont();
  const slotWidth = params.width / repetitions;

  for (let index = 0; index < repetitions; index += 1) {
    const slotLeft = params.left + slotWidth * index;
    if (font) {
      let pathData = '';
      try {
        pathData = font
          .getPath(params.text, 0, fontSize * 0.82, fontSize)
          .toPathData(2);
      } catch {
        pathData = '';
      }
      if (pathData) {
        specs.push({
          type: 'Path',
          hxId: `${params.idPrefix}_trace_${index}`,
          hxKind: 'tracing-glyph',
          hxOrigin: 'generator',
          hxLayer: 'content',
          hxGenerator: params.meta,
          path: pathData,
          left: slotLeft + 8,
          top: params.top + fontSize * 0.18,
          fill: 'transparent',
          stroke: '#334155',
          strokeWidth: 1.5,
          strokeDashArray: [4, 3],
          strokeLineCap: 'round',
          strokeUniform: true,
          objectCaching: false,
        });
        continue;
      }
    }

    // Font yok / glif üretilemedi → soluk Textbox + kesikli taban çizgisi.
    specs.push(
      createTextSpec(`${params.idPrefix}_trace_fb_${index}`, {
        text: params.text,
        left: slotLeft + 8,
        top: params.top + fontSize * 0.16,
        width: slotWidth - 16,
        fontSize,
        fill: '#94A3B8',
        meta: params.meta,
        kind: 'tracing-glyph-fallback',
      })
    );
    specs.push(
      createLineSpec(`${params.idPrefix}_trace_fb_line_${index}`, {
        x1: slotLeft + 8,
        y1: params.top + fontSize * 0.98,
        x2: slotLeft + slotWidth - 8,
        y2: params.top + fontSize * 0.98,
        stroke: '#94A3B8',
        strokeWidth: 1,
        dash: [4, 3],
        meta: params.meta,
      })
    );
  }

  return { specs, nextTop: params.top + tracingRowHeight(fontSize) };
};

/** Akışa tek satır noktalı yazı yerleştirir; tüketilen yüksekliği döndürür. */
export const renderTracingRows = (
  flow: PageFlow,
  rows: Array<{ text: string; fontSize?: number; showFourLineGuide?: boolean; repetitions?: number }>,
  options: { caption?: string } = {}
): number => {
  if (!rows.length) return 0;
  let consumed = 0;

  if (options.caption) {
    consumed += flow.text(options.caption, {
      fontSize: 10,
      bold: true,
      fill: PALETTE.muted,
      gapAfter: 4,
      kind: 'tracing-caption',
    });
  }

  rows.forEach((row, index) => {
    const fontSize = Math.max(24, Math.min(row.fontSize ?? 52, 72));
    const height = tracingRowHeight(fontSize);
    flow.ensure(height + 8);
    const top = flow.y;
    const { specs } = buildTracingRowSpecs({
      idPrefix: flow.nextId(`trace${index}`),
      text: row.text,
      left: PAGE_MARGIN.left,
      top,
      width: CONTENT_WIDTH,
      fontSize,
      showFourLineGuide: row.showFourLineGuide,
      repetitions: row.repetitions ?? 1,
      meta: flow.generatorMeta,
    });
    flow.addObjects(specs, height);
    flow.spacer(8);
    consumed += height + 8;

    // Satır etiketi (kelime) — öğretmen için küçük ipucu.
    if (!row.showFourLineGuide) {
      consumed += flow.text(row.text, {
        fontSize: 9,
        fill: PALETTE.muted,
        align: 'center',
        gapAfter: 4,
        kind: 'tracing-label',
      });
    }
  });

  return consumed;
};
