import { jsPDF } from 'jspdf';
import type {
  ExportResult,
  HybridObjectSpec,
} from '../../components/hybrid-editor/types/editor.types';
import { getLexendBase64 } from './vectorAssetRegistry';
import {
  buildExportPlan,
  safePdfFileName,
  sanitizePdfMetadata,
  type PageExportMode,
} from './vectorExportPlan';

export { decidePageExportMode, buildExportPlan, sanitizePdfMetadata } from './vectorExportPlan';
export type { PageExportMode, ExportPlanEntry } from './vectorExportPlan';

/**
 * Vektörel PDF boru hattı.
 *
 * Sayfa başına karar:
 * 1. `generator-bg` varsa → 300 DPI raster yakalama (`captureRaster`), birebir.
 * 2. Aksi halde Fabric `toSVG()` çıktısı → `svg2pdf.js` (metin/şekil vektör).
 * 3. Vektör yolu başarısız olursa → raster yakalamaya düşer; sessiz boş sayfa yok.
 *
 * Lexend TTF, `vectorAssetRegistry` önbelleğinden base64 olarak gömülür; böylece
 * PDF'te yazı tipi değişimi olmaz. Font hazır değilse jsPDF yerleşik fontuna düşer.
 */

export interface VectorPdfPage {
  svg: string | null;
  objects: readonly HybridObjectSpec[];
  captureRaster?: () => Promise<string | null>;
  /** Sayfada Tiptap zengin metin/tablo içeriği varsa raster birleşik çıktı alınır. */
  hasRichText?: boolean;
  /** Sayfada çizgili/kareli/noktalı kağıt deseni varsa raster birleşik çıktı alınır. */
  hasBackgroundPattern?: boolean;
}

const A4_MM = { width: 210, height: 297 } as const;

interface SvgPdfLike {
  svg?: (element: Element, options?: Record<string, unknown>) => Promise<unknown>;
}

/**
 * `svg2pdf.js` modülünü güvenilir bir şekilde yükler.
 * Tarayıcı ortamında `svg2pdf.js` UMD'si `jsPDF` global'ini aşırı erken
 * import ederse global değişken defined olmaz; bu yüzden tanımlandıktan sonra
 * import yapılır. Test/SSR ortamında modül hatası jamais yükseltmez.
 */
const ensureSvgPlugin = async (): Promise<boolean> => {
  if (typeof document === 'undefined') return false;
  try {
    await import('svg2pdf.js');
    // svg2pdf.js, jsPDF prototype'ına svg fonksiyonunu ekler;
    // jsPDF zaten yüklüyse prototype mevcut, aksi halde define olur.
    return typeof (jsPDF.prototype as unknown as SvgPdfLike).svg === 'function';
  } catch {
    return false;
  }
};

const registerLexend = (pdf: jsPDF): void => {
  const base64 = getLexendBase64();
  if (!base64) return;
  try {
    pdf.addFileToVFS('Lexend-Regular.ttf', base64);
    pdf.addFont('Lexend-Regular.ttf', 'Lexend', 'normal');
  } catch {
    // Gömme başarısız olursa jsPDF yerleşik fontu kullanılır; basım sürer.
  }
};

const svgToElement = (svg: string): { element: SVGElement; cleanup: () => void } => {
  const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const root = parsed.documentElement;
  if (!root || root.nodeName.toLowerCase() !== 'svg') {
    throw new Error('Sayfa SVG çıktısı çözümlenemedi.');
  }
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:0;height:0;overflow:hidden;';
  const element = document.importNode(root, true) as unknown as SVGElement;
  host.appendChild(element);
  document.body.appendChild(host);
  return {
    element,
    cleanup: () => {
      host.remove();
    },
  };
};

export interface VectorPdfResult extends ExportResult {
  modes: PageExportMode[];
  vectorPages: number;
  rasterPages: number;
  failedPages: number[];
}

export const exportVectorPdf = async (
  pages: readonly VectorPdfPage[],
  title: string
): Promise<VectorPdfResult> => {
  const empty = (message: string): VectorPdfResult => ({
    ok: false,
    message,
    modes: [],
    vectorPages: 0,
    rasterPages: 0,
    failedPages: [],
  });

  if (!pages.length) return empty('PDF için sayfa bulunamadı.');
  if (typeof document === 'undefined') {
    return empty('PDF üretimi tarayıcı ortamı gerektirir.');
  }

  const plan = buildExportPlan(pages);
  const svgPluginReady = await ensureSvgPlugin();
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const svgPdf = pdf as unknown as SvgPdfLike;
  const safeTitle = sanitizePdfMetadata(title);
  pdf.setProperties({
    title: safeTitle,
    subject: safeTitle,
    creator: 'Hibrit Belge ve Vektör Stüdyosu',
    author: 'Hibrit Stüdyo',
  });
  registerLexend(pdf);

  const modes: PageExportMode[] = [];
  const failedPages: number[] = [];

  for (let index = 0; index < pages.length; index += 1) {
    const page = pages[index];
    const entry = plan[index];
    if (index > 0) pdf.addPage('a4', 'portrait');

    let done = false;

    if (
      svgPluginReady &&
      typeof svgPdf.svg === 'function' &&
      entry.mode === 'vector' &&
      page.svg &&
      page.svg.trim()
    ) {
      try {
        const { element, cleanup } = svgToElement(page.svg);
        try {
          await svgPdf.svg(element, {
            x: 0,
            y: 0,
            width: A4_MM.width,
            height: A4_MM.height,
          });
        } finally {
          cleanup();
        }
        modes.push('vector');
        done = true;
      } catch {
        // Vektör yolu başarısız: raster yakalamaya düşülür.
        done = false;
      }
    }

    if (!done && page.captureRaster) {
      try {
        const dataUrl = await page.captureRaster();
        if (dataUrl) {
          pdf.addImage(dataUrl, 'PNG', 0, 0, A4_MM.width, A4_MM.height, undefined, 'FAST');
          modes.push('raster');
          done = true;
        }
      } catch {
        done = false;
      }
    }

    if (!done) {
      // Boş sayfa bile beyaz zeminle basılır; sayfa numarası korunur.
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, A4_MM.width, A4_MM.height, 'F');
      modes.push('vector');
      failedPages.push(index + 1);
    }
  }

  const vectorPages = modes.filter((mode) => mode === 'vector').length;
  const rasterPages = modes.length - vectorPages;

  pdf.save(`${safePdfFileName(title)}.pdf`);

  if (failedPages.length) {
    return {
      ok: true,
      message: `PDF indirildi; ${failedPages.length} sayfa boş basıldı (sayfa ${failedPages.join(', ')}).`,
      modes,
      vectorPages,
      rasterPages,
      failedPages,
    };
  }

  return {
    ok: true,
    message: `PDF indirildi: ${vectorPages} vektör, ${rasterPages} raster sayfa.`,
    modes,
    vectorPages,
    rasterPages,
    failedPages,
  };
};
