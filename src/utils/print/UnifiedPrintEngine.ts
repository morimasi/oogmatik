/**
 * bdmind Unified Print Engine (v1.0)
 *
 * Tüm uygulama modülleri (Çalışma Kâğıdı, Sınav, Fasikül, Stüdyo) için
 * TEK MERKEZLİ ama ÖZELLEŞTİRİLEBİLİR (PrintProfile tabanlı) yazdırma ve PDF motoru.
 */

import type { PrintProfile, PrintRequest } from './types';
import { print } from './OverlayPrinter';
import { printInIsolatedIframe } from './IsolatedIframePrinter';
import { printPdfBlobInIframe } from './PdfBlobPrinter';
import { renderBlocksToVectorPdf } from './VectorBlockPdfEngine';
import { extractBlocksFromPages } from './DomToBlocksAdapter';
import { collectPages } from './CaptureEngine';
import { generateRealPdf } from './PDFGenerator';
import { logError } from '../../utils/logger.js';
import { AppError } from '../../utils/AppError';
import QRCode from 'qrcode';

/** Varsayılan çalışma kâğıdı profili */
export const WORKSHEET_PRINT_PROFILE: PrintProfile = {
  id: 'worksheet',
  engine: 'auto',
  paperSize: 'A4',
  quality: 'high',
  grayscale: false,
  marginMm: 8,
  showPageNumbers: true,
  bookmarks: true,
  fitToSinglePage: true,
};

/** Sınav modülü için özelleştirilmiş profil */
export const EXAM_PRINT_PROFILE: PrintProfile = {
  id: 'exam',
  engine: 'auto',
  paperSize: 'A4',
  quality: 'print',
  grayscale: true,
  ecoMode: true,
  marginMm: 10,
  showPageNumbers: true,
  bookmarks: true,
};

/** Fasikül / kitapçık modülü için özelleştirilmiş profil */
export const FASCICLE_PRINT_PROFILE: PrintProfile = {
  id: 'fascicle',
  engine: 'auto',
  paperSize: 'A4',
  quality: 'high',
  grayscale: false,
  marginMm: 8,
  showPageNumbers: true,
  bookmarks: true,
};

/** Stüdyo modülü için özelleştirilmiş profil */
export const STUDIO_PRINT_PROFILE: PrintProfile = {
  id: 'studio',
  engine: 'auto',
  paperSize: 'A4',
  quality: 'print',
  grayscale: false,
  marginMm: 8,
  showPageNumbers: false,
  bookmarks: false,
  fitToSinglePage: true,
};

/**
 * KVKK Madde 6: Yazdırma/PDF öncesi `data-kvkk-sensitive` öznitelikli
 * DOM alanlarını (öğrenci adı, tanı, skor) geçici olarak maskeler.
 */
export function maskKvkkSensitiveElements(selector: string): () => void {
  if (typeof document === 'undefined') return () => {};
  const root = document.querySelector(selector);
  if (!root) return () => {};

  const sensitiveEls = Array.from(root.querySelectorAll('[data-kvkk-sensitive]')) as HTMLElement[];
  const backups = sensitiveEls.map((el) => ({
    el,
    text: el.textContent,
    visibility: el.style.visibility,
  }));

  sensitiveEls.forEach((el) => {
    el.textContent = '████████';
  });

  return () => {
    backups.forEach(({ el, text, visibility }) => {
      el.textContent = text;
      el.style.visibility = visibility;
    });
  };
}

/**
 * Tek sayfa A4 sığdırma modu: hedef elemanlara `.bdmind-single-page-fit`
 * sınıfını ekler ve işlem sonunda geri kaldırır.
 */
export function applySinglePageFit(selector: string, enabled?: boolean): () => void {
  if (!enabled || typeof document === 'undefined') return () => {};
  const roots = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
  const pages = new Set<HTMLElement>();
  roots.forEach((root) => {
    const childPages = root.querySelectorAll('.worksheet-page, .print-page');
    if (childPages.length > 0) {
      childPages.forEach((child) => pages.add(child as HTMLElement));
    } else {
      pages.add(root);
    }
  });
  // Çoklu sayfa çıktısında single-page-fit uygulanmaz; aksi halde
  // max-height: 279mm ve overflow: hidden sayfaları kırpar ve boş sayfa üretir.
  if (pages.size !== 1) return () => {};
  const targets = new Set<HTMLElement>([...roots, ...pages]);
  targets.forEach((el) => el.classList.add('bdmind-single-page-fit'));
  return () => {
    targets.forEach((el) => el.classList.remove('bdmind-single-page-fit'));
  };
}

/**
 * Gerçek Eko-Baskı modu: hedef elemanlara `.bdmind-eco-print` sınıfını ekler.
 */
export function applyEcoPrintMode(selector: string, enabled?: boolean): () => void {
  if (!enabled || typeof document === 'undefined') return () => {};
  const els = Array.from(document.querySelectorAll(selector)) as HTMLElement[];
  els.forEach((el) => el.classList.add('bdmind-eco-print'));
  return () => {
    els.forEach((el) => el.classList.remove('bdmind-eco-print'));
  };
}

/**
 * Cevap anahtarı veya dijital doğrulama bağlantısı için vektör SVG QR kodu üretir.
 */
export async function generateVerificationQrSvg(payload: string): Promise<string> {
  return QRCode.toString(payload, {
    type: 'svg',
    margin: 1,
    width: 64,
    color: { dark: '#000000', light: '#ffffff' },
  });
}

/**
 * Tek merkezli yazdırma ve PDF üretim fonksiyonu.
 * Tüm modüller bu fonksiyonu kendi `PrintProfile` ayarlarıyla çağırır.
 */
export async function executeUnifiedPrint(
  request: PrintRequest,
  profileOverrides?: Partial<PrintProfile>
): Promise<Blob | null> {
  const profile: PrintProfile = {
    ...WORKSHEET_PRINT_PROFILE,
    ...profileOverrides,
  };

  const title = request.title ?? 'EduMind_Etkinlik';
  const restoreKvkk = maskKvkkSensitiveElements(request.selector);
  const restoreSinglePageFit = applySinglePageFit(request.selector, profile.fitToSinglePage);
  const restoreEcoMode = applyEcoPrintMode(request.selector, profile.ecoMode);

  try {
    if (profile.beforeCapture) {
      await profile.beforeCapture(request.selector);
    }

    let result: Blob | null = null;

    if (profile.engine === 'vector-pdf') {
      if (!profile.vectorRenderer) {
        throw new AppError(
          'Vektör PDF modu için vectorRenderer tanımlanmalıdır.',
          'VECTOR_RENDERER_MISSING',
          400,
          undefined,
          false
        );
      }
      result = await profile.vectorRenderer();
    } else if (request.action === 'download' || profile.engine === 'raster-pdf') {
      result = await generateRealPdf(request.selector, title, {
        paperSize: profile.paperSize,
        quality: profile.quality,
        grayscale: profile.grayscale,
        selectedPages: request.selectedPages,
        marginMm: profile.marginMm,
        hidePageNumbers: profile.showPageNumbers === false,
        footerNote: profile.footerNote,
        bookmarks: profile.bookmarks,
        onProgress: profile.onProgress,
      });
    } else if (profile.engine === 'isolated-iframe' || profile.engine === 'auto') {
      let printedAsVector = false;
      if (typeof document !== 'undefined' && profile.engine === 'auto') {
        let pages = collectPages(request.selector);
        if (pages.length === 0) {
          pages = collectPages('.worksheet-page, .print-exact, .a4-page');
        }
        if (request.selectedPages && request.selectedPages.length > 0) {
          const allowed = new Set(request.selectedPages);
          pages = pages.filter((_, idx) => allowed.has(idx + 1));
        }
        if (pages.length > 0) {
          try {
            const { blocks, hasRichGraphics } = extractBlocksFromPages(pages);
            if (!hasRichGraphics && blocks.length > 0) {
              const blob = await renderBlocksToVectorPdf(blocks, {
                title,
                showPageNumbers: profile.showPageNumbers ?? true,
              });
              const res = await printPdfBlobInIframe(blob);
              printedAsVector = res.success;
            }
          } catch (vectorErr) {
            logError('[UnifiedPrintEngine] Vektör PDF yedeği (isolated-iframe) devreye alındı', {
              message: vectorErr instanceof Error ? vectorErr.message : String(vectorErr),
            });
          }
        }
      }

      if (!printedAsVector) {
        await printInIsolatedIframe(request.selector, {
          paperSize: profile.paperSize,
          title,
          grayscale: Boolean(profile.grayscale),
          marginMm: profile.marginMm,
          selectedPages: request.selectedPages,
          showPageNumbers: profile.showPageNumbers,
        });
      }
    } else {
      const originalTitle = typeof document !== 'undefined' ? document.title : '';
      if (typeof document !== 'undefined' && title) {
        document.title = title.replace(/[^a-z0-9ğüşıöç]/gi, '_');
      }

      await print(request.selector, profile.paperSize, Boolean(profile.grayscale), {
        selectedPages: request.selectedPages,
        showPageNumbers: profile.showPageNumbers,
      });

      if (typeof document !== 'undefined' && title) {
        setTimeout(() => {
          document.title = originalTitle;
        }, 1000);
      }
    }

    if (profile.afterComplete) {
      await profile.afterComplete(result);
    }

    return result;
  } catch (error) {
    const errorDetails =
      typeof error === 'object' && error !== null && !Array.isArray(error)
        ? (error as Record<string, unknown>)
        : { message: String(error) };
    logError('[UnifiedPrintEngine] Yazdırma/PDF hatası:', errorDetails);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      'Yazdırma veya PDF oluşturma sırasında bir hata oluştu.',
      'PRINT_ENGINE_ERROR',
      500,
      errorDetails,
      true
    );
  } finally {
    restoreEcoMode();
    restoreSinglePageFit();
    restoreKvkk();
  }
}
