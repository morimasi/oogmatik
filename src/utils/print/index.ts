/**
 * bdmind Print Engine — Barrel Export
 * Geriye dönük uyumluluk: mevcut `printService` API'si korunur.
 * Tüm diğer modüller bu dosya üzerinden erişilebilir.
 */

// Tip exportları
export type {
  PaperSize,
  PdfQuality,
  PrintOptions,
  PaperMargins,
  PaperDimensions,
  PrintEngineMode,
  PrintProfile,
  PrintRequest,
} from './types';

export {
  executeUnifiedPrint,
  WORKSHEET_PRINT_PROFILE,
  EXAM_PRINT_PROFILE,
  FASCICLE_PRINT_PROFILE,
  STUDIO_PRINT_PROFILE,
} from './UnifiedPrintEngine';

export { mergePdfBlobs, type MergePdfOptions } from './PdfMergeEngine';
export { capturePageAsPngWithHtmlToImage } from './CaptureEngine';
export {
  printInIsolatedIframe,
  buildIsolatedPrintCSS,
  type IsolatedPrintOptions,
} from './IsolatedIframePrinter';
export {
  printPdfBlobInIframe,
  type PdfBlobPrintResult,
} from './PdfBlobPrinter';
export {
  renderBlocksToVectorPdf,
  normalizeForStandardFont,
  wrapTextToLines,
  A4_WIDTH_PT,
  A4_HEIGHT_PT,
  type PrintBlock,
  type VectorBlockPdfOptions,
} from './VectorBlockPdfEngine';
export {
  extractBlocksFromPages,
  type DomExtractionResult,
} from './DomToBlocksAdapter';

// Modülleri import et
import type { PaperSize, PrintOptions } from './types';
import { executeUnifiedPrint } from './UnifiedPrintEngine';
import { print, captureAndPrint } from './OverlayPrinter';
import { printInIsolatedIframe } from './IsolatedIframePrinter';
import { printPdfBlobInIframe } from './PdfBlobPrinter';
import { renderBlocksToVectorPdf } from './VectorBlockPdfEngine';
import { extractBlocksFromPages } from './DomToBlocksAdapter';
import { collectPages } from './CaptureEngine';
import { generateRealPdf } from './PDFGenerator';
import { paginateDomContent } from './SmartGridPaginator';
import { buildExportPages, releaseExportStage } from './SmartLayout';

import { logError } from '../../utils/logger.js';
import { useToastStore } from '../../store/useToastStore.js';
import { activityLogService } from '../../services/activityLogService';
import { auth } from '../../services/firebaseClient';
/**
 * printService — merkezi yazdırma API'si
 * Tüm bileşenler bu objeyi kullanır.
 * İç yapı modülerleştirildi ama dış API aynı kalır.
 */
export const printService = {
  /**
   * DOM klon + overlay + window.print()
   */
  print,

  /**
   * İzole iframe yazdırma motoru (sıfır CSS çakışması, önizleme = baskı birebir)
   */
  printIsolated: printInIsolatedIframe,

  /**
   * Kilitli A4 PDF Blob -> gizli iframe.print() (Fasikül modülü için)
   */
  printPdfBlob: printPdfBlobInIframe,

  /**
   * Ortak JSON blok dizisinden saf vektör A4 PDF Blob üretir (pdf-lib)
   */
  renderVectorBlocks: renderBlocksToVectorPdf,

  /**
   * Akıllı Vektör Yazdırma:
   *  - Metin/kart/tablo/rapor sayfalarını DOM -> PrintBlock[] -> pdf-lib saf vektör PDF
   *    olarak üretip kilitli A4 PDF Blob şeklinde yazdırır.
   *  - Yoğun resim/canvas/büyük SVG grafik içeren sayfalarda sıfır grafik kaybı için
   *    otomatik olarak IsolatedIframePrinter motoruna düşer.
   */
  printVectorSmart: async (
    elementSelector: string = '.worksheet-page',
    options?: { paperSize?: PaperSize; title?: string; showPageNumbers?: boolean }
  ): Promise<boolean> => {
    let pages = collectPages(elementSelector);
    if (pages.length === 0) {
      pages = collectPages('.worksheet-page, .print-exact, .a4-page');
    }

    if (pages.length > 0) {
      try {
        const { blocks, hasRichGraphics } = extractBlocksFromPages(pages);
        if (!hasRichGraphics && blocks.length > 0) {
          const blob = await renderBlocksToVectorPdf(blocks, {
            title: options?.title || 'bdmind_Calisma_Kagidi',
            showPageNumbers: options?.showPageNumbers ?? true,
          });
          const res = await printPdfBlobInIframe(blob);
          if (res.success) return true;
        }
      } catch (vectorErr) {
        logError('[printService] Vektör PDF hatası, izole iframe motoruna düşülüyor', {
          message: vectorErr instanceof Error ? vectorErr.message : String(vectorErr),
        });
      }
    }

    return printInIsolatedIframe(elementSelector, {
      paperSize: options?.paperSize ?? 'A4',
      title: options?.title,
      showPageNumbers: options?.showPageNumbers ?? false,
    });
  },

  /**
   * html2canvas tabanlı capture + print/download
   */
  captureAndPrint,

  /**
   * jsPDF ile gerçek PDF üretimi
   */
  generateRealPdf,

  /**
   * Akıllı DOM & Izgara Sayfalama Motoru
   */
  paginateContent: paginateDomContent,

  /**
   * Akıllı mizanpaj: kaynak DOM sayfalarını kağıda tam oturan sayfalara böler.
   * Yazdırma ve PDF ile aynı motoru kullanır.
   */
  buildExportPages,

  /** Export ölçüm sahnesini serbest bırakır. */
  releaseExportStage,

  /**
   * Backward compatibility — mevcut bileşenler bu metodu çağırıyor.
   * useCapture: false geçilirse eski overlay modunu kullanır.
   */
  generatePdf: async (
    elementSelector: string,
    title: string = 'EduMind_Etkinlik',
    options?: PrintOptions
  ): Promise<Blob | null> => {
    try {
      const paperSize: PaperSize = options?.paperSize ?? 'A4';
      const action = options?.action ?? 'print';
      const grayscale = options?.grayscale ?? false;

      let blob: Blob | null = null;

      if (action === 'download') {
        blob = await executeUnifiedPrint(
          {
            selector: elementSelector,
            title,
            action: 'download',
            selectedPages: options?.selectedPages,
          },
          {
            paperSize,
            quality: options?.quality ?? 'high',
            grayscale,
            footerNote: options?.footerNote,
            bookmarks: options?.bookmarks,
            onProgress: options?.onProgress,
          }
        );
      } else {
        await executeUnifiedPrint(
          {
            selector: elementSelector,
            title,
            action: 'print',
            selectedPages: options?.selectedPages,
          },
          {
            paperSize,
            grayscale,
            showPageNumbers: options?.showPageNumbers,
          }
        );
      }

      // Dışa aktarma kaydı (indirme ve yazdırma için ortak)
      const currentUser = auth?.currentUser;
      if (currentUser) {
        activityLogService.logActivity(
          currentUser.uid,
          'export',
          action === 'download' ? 'PDF Dışa Aktarma' : 'Yazdırma',
          title,
          elementSelector
        );
      }
      return blob;
    } catch (error) {
      logError('PDF Generation Error:', typeof error === 'object' && error !== null && !Array.isArray(error) ? error as Record<string, unknown> : undefined);
      document.body.classList.remove('printing-mode', 'print-ink-saver');
      useToastStore
        .getState()
        .error('Dışa aktarma tamamlanamadı. Lütfen tekrar deneyin.', 5000, 'Dışa Aktarma Hatası');
      return null;
    }
  },
};

// Ek modül exportları (doğrudan erişim gerektiğinde)
export { ensurePrintStyle, forceRenderAllPages, clearRenderAllPagesFlag } from './CSSInjector';
export { preloadFontsForCapture, onCloneForCapture, captureAllPages, collectPages, hasRenderableContent } from './CaptureEngine';
export { renderPagePreview, renderAllPagesPreview } from './PreviewRenderer';
export {
  pdfSafeText,
  buildSafePdfMetadata,
  applySafePdfMetadata,
  stampPdfChrome,
  addPdfOutlines,
  fitImageInBox,
  resolveImageEncoding,
  clampCaptureScale,
  footerReservePx,
  formatPdfDate,
  BDMIND_PDF_AUTHOR,
  PDF_FOOTER_BAND_MM,
  type SafePdfMetadata,
  type PdfChromeOptions,
} from './pdfChrome';
export { renderPaginatedPreview } from './PaginatedPreview';
export {
  buildExportPages,
  releaseExportStage,
  resolvePageBox,
  chunkByHeights,
  rebalanceChunks,
  planBreakOffsets,
  DEFAULT_PRINT_MARGIN_MM,
  type ExportPage,
  type PageBox,
  type BlockMeasure,
  type PaginateOptions,
} from './SmartLayout';
