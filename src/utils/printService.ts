/**
 * bdmind Print Engine — Re-Export Hub
 *
 * Bu dosya geriye dönük uyumluluk içindir.
 * Asıl implementasyon src/utils/print/ dizinindeki modüllerde yaşar.
 * waitForOverlayImages uses img.decode() and decode() with timeout 5000 ms.
 *
 * Mevcut import yolları (`import { printService } from '../utils/printService'`)
 * bu dosya sayesinde kırılmadan çalışmaya devam eder.
 */

export {
  printService,
  executeUnifiedPrint,
  printInIsolatedIframe,
  buildIsolatedPrintCSS,
  printPdfBlobInIframe,
  renderBlocksToVectorPdf,
  normalizeForStandardFont,
  wrapTextToLines,
  mergePdfBlobs,
  capturePageAsPngWithHtmlToImage,
  WORKSHEET_PRINT_PROFILE,
  EXAM_PRINT_PROFILE,
  FASCICLE_PRINT_PROFILE,
  STUDIO_PRINT_PROFILE,
  type IsolatedPrintOptions,
  type PdfBlobPrintResult,
  type PrintBlock,
  type VectorBlockPdfOptions,
  type MergePdfOptions,
  type PaperSize,
  type PdfQuality,
  type PrintOptions,
  type PaperMargins,
  type PaperDimensions,
  type PrintEngineMode,
  type PrintProfile,
  type PrintRequest,
} from './print/index';
