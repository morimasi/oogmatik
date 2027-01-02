/**
 * bdmind Print Engine — Overlay Yazdırma Modülü (v4.0)
 *
 * DOM klonlama + akıllı mizanpaj + overlay + window.print().
 *
 * v4.0: Sayfalar artık körlemesine klonlanmıyor. İçerik önce SmartLayout
 * motoruyla kağıda tam oturan sayfalara bölünür; böylece tarayıcı hiçbir
 * soruyu/kartı ortadan kesmez, taşan kısım anlamsız biçimde sonraki sayfaya
 * akmaz. Devam sayfaları "Devam" rozetiyle işaretlenir.
 */

import type { PaperSize } from './types';
import { PAPER_DIMENSIONS } from './constants';
import {
  ensurePrintStyle,
  injectPrintLockCSS,
  forceRenderAllPages,
  clearRenderAllPagesFlag,
} from './CSSInjector';
import {
  preloadFontsForCapture,
  collectPages,
  hasRenderableContent,
  waitForOverlayImages,
  stripScalesAndTransforms,
  pixelLockElement,
  onCloneForCapture,
  uniquifySvgIds,
  prepareClonedImagesForPrint,
} from './CaptureEngine';
import {
  buildExportPages,
  releaseExportStage,
  DEFAULT_PRINT_MARGIN_MM,
  PX_PER_MM,
} from './SmartLayout';
import { footerReservePx } from './pdfChrome';
import { generateRealPdf } from './PDFGenerator';

import { logError } from '../../utils/logger.js';
import { useToastStore } from '../../store/useToastStore.js';

// ─── Overlay Oluşturma Yardımcıları ────────────────────────────────────────

type StylePairs = ReadonlyArray<readonly [string, string]>;

/**
 * Yazdırma overlay'ini hazırlar: mevcut katmanı temizler, yerleşimi uygular.
 * Tek yerden yönetilir; hem DOM klon hem capture yolu aynı katmanı kullanır.
 */
const preparePrintOverlay = (layout: StylePairs): HTMLElement => {
  let overlay = document.getElementById('print-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'print-overlay';
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = '';
  layout.forEach(([prop, value]) => overlay.style.setProperty(prop, value));
  return overlay;
};

/** Capture penceresi: ekranı kaplar, sayfalar kaydırılabilir. */
const CAPTURE_OVERLAY_LAYOUT: StylePairs = [
  ['display', 'block'],
  ['position', 'fixed'],
  ['top', '0'],
  ['left', '0'],
  ['right', '0'],
  ['bottom', '0'],
  ['background-color', '#fff'],
  ['overflow', 'auto'],
  ['z-index', '2147483647'],
];

/** DOM klon yazdırma katmanı: sayfalar normal akışta alt alta durur. */
const PRINT_OVERLAY_LAYOUT: StylePairs = [
  ['display', 'block'],
  ['position', 'absolute'],
  ['top', '0'],
  ['left', '0'],
  ['width', '100%'],
  ['margin', '0'],
  ['padding', '0'],
  ['overflow', 'visible'],
  ['background-color', '#fff'],
  ['z-index', '2147483647'],
];

/**
 * Data URL görsellerden print overlay oluşturur.
 * captureAndPrint'in sonunda kullanılır.
 */
const buildCapturedPrintOverlay = (
  dataUrls: string[],
  paperSize: PaperSize,
  title: string
): HTMLElement | null => {
  if (typeof document === 'undefined') return null;

  ensurePrintStyle(paperSize);
  document.title = (title || 'EduMind').replace(/[^a-z0-9ğüşıöç]/gi, '_');

  const overlay = preparePrintOverlay(CAPTURE_OVERLAY_LAYOUT);

  const dims = PAPER_DIMENSIONS[paperSize] || PAPER_DIMENSIONS.A4;
  const pageWidth = dims?.width || '210mm';

  dataUrls.forEach((url) => {
    const page = document.createElement('div');
    page.className = 'print-page';
    // 297mm min-height + 8mm @page marjı = her görsel için ikinci boş sayfa.
    // Yükseklik görselin en-boy oranına bırakılır.
    page.style.cssText =
      `width:${pageWidth};max-width:${pageWidth};height:auto;min-height:0;margin:0 auto;` +
      'background:#fff;page-break-after:always;break-after:page;' +
      'page-break-inside:avoid;break-inside:avoid;';

    const img = document.createElement('img');
    img.className = 'print-captured-page-img';
    img.src = url;
    img.alt = 'print-page';
    img.style.cssText =
      'display:block;width:100%;max-width:100%;height:auto;max-height:100%;object-fit:contain;';

    page.appendChild(img);
    overlay.appendChild(page);
  });

  const lastPage = overlay.lastElementChild as HTMLElement | null;
  if (lastPage) {
    lastPage.style.pageBreakAfter = 'auto';
    lastPage.style.breakAfter = 'auto';
  }

  return overlay;
};

// ─── DOM Klon Yazdırma (print) ──────────────────────────────────────────────

/** Klonun yazdırma geometrisi — her sayfaya aynı zorunlu değerler uygulanır. */
const CLONE_PRINT_STYLES: StylePairs = [
  ['display', 'block'],
  ['visibility', 'visible'],
  ['opacity', '1'],
  ['transform', 'none'],
  ['transform-origin', 'top left'],
  ['zoom', '1'],
  ['margin', '0 auto'],
  ['width', '100%'],
  ['min-width', '100%'],
  ['max-width', '100%'],
  ['height', 'auto'],
  ['max-height', 'none'],
  ['min-height', '0'],
  ['overflow', 'visible'],
  ['box-shadow', 'none'],
  ['border', 'none'],
  ['padding', '0'],
  ['box-sizing', 'border-box'],
];

export interface PrintRunOptions {
  /** 1 tabanlı kaynak sayfa seçimi (yalnızca seçilen sayfalar basılır) */
  selectedPages?: number[];
  /** Sayfa altı numara bandı (varsayılan: açık) */
  showPageNumbers?: boolean;
}

/**
 * Premium Yazdırma Motoru v4.1 — (Akıllı Mizanpaj & Native Overlay)
 * Iframe kullanmak yerine ana sayfa üzerinde görünmez bir katman (Overlay) açar
 * ve native yazdırma komutunu kullanır. İçerik önce sayfalara bölünür.
 *
 * v4.1 düzeltmeleri:
 *  - Mizanpaj öncesi fontlar beklenir (yanlış sayfa bölünmesini önler).
 *  - Sayfa numarası bandı için mizanpajda yer ayrılır → her sayfadan sonra
 *    oluşan boş sayfa (footer taşması) giderildi.
 *  - Seçili sayfa desteği eklendi.
 */
export const print = async (
  elementSelector: string = '.worksheet-page',
  paperSize: PaperSize = 'A4',
  grayscale: boolean = false,
  options: PrintRunOptions = {}
): Promise<void> => {
  if (typeof window === 'undefined') return;

  ensurePrintStyle(paperSize);
  const isTestEnv = typeof process !== 'undefined' && process.env.NODE_ENV === 'test';
  if (!isTestEnv) {
    await forceRenderAllPages();
  }

  // 1. Yazdırılacak sayfaları topla (CaptureEngine ile aynı, test edilmiş toplayıcı)
  let pages = collectPages(elementSelector);
  if (pages.length === 0) {
    // Seçici eşleşmediyse bilinen sayfa seçicilerine düş
    pages = collectPages('.worksheet-page, .print-exact');
  }

  // Yalnızca seçilen sayfalar
  if (options.selectedPages && options.selectedPages.length > 0) {
    const allowed = new Set(options.selectedPages);
    pages = pages.filter((_, idx) => allowed.has(idx + 1));
  }

  if (pages.length === 0) {
    try {
      window.print();
    } catch (err: unknown) {
      logError('Print fallback failed:', {
        message: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  const isLandscape =
    paperSize === 'Extreme_Yatay' ||
    pages.some(
      (p) => p.classList.contains('orientation-landscape') || p.classList.contains('landscape')
    );

  // 2. Akıllı mizanpaj — kağıda tam oturan sayfalar.
  //    Ölçüm doğruluğu için fontlar önce yüklenir. (jsdom'da font motoru yok;
  //    test ortamında beklemek overlay'in senkron kurulmasını engeller.)
  if (!isTestEnv) {
    await preloadFontsForCapture();
  }
  const showPageNumbers = options.showPageNumbers ?? true;
  const exportPages = buildExportPages(pages, {
    paperSize,
    landscape: isLandscape,
    marginMm: DEFAULT_PRINT_MARGIN_MM,
    continuationLabel: 'Devam',
    footerReservePx: showPageNumbers ? footerReservePx(PX_PER_MM) : 0,
  });

  const printablePages = exportPages.length > 0 ? exportPages.map((p) => p.element) : pages;

  // 3. Overlay Hazırlığı
  const overlay = preparePrintOverlay(PRINT_OVERLAY_LAYOUT);

  const wrapperContainer = document.createElement('div');
  wrapperContainer.className = 'print-pages-container';
  overlay.appendChild(wrapperContainer);

  // Print Lock CSS enjeksiyonu
  injectPrintLockCSS(paperSize, isLandscape);

  // 4. Sayfaları klonla (export sayfaları zaten kağıt ölçüsünde)
  printablePages.forEach((page, pageIdx) => {
    const clone = page.cloneNode(true) as HTMLElement;
    // DOM klonlamada <canvas> bitmap buffer'ı kopyalanmadığı için <img>'e dönüştür
    const srcCanvases = Array.from(page.querySelectorAll('canvas'));
    const clonedCanvases = Array.from(clone.querySelectorAll('canvas'));
    srcCanvases.forEach((srcCanvas, idx) => {
      const targetCanvas = clonedCanvases[idx];
      if (!targetCanvas || !targetCanvas.parentNode) return;
      try {
        const dataUrl = srcCanvas.toDataURL('image/png');
        if (dataUrl && dataUrl !== 'data:,') {
          const img = document.createElement('img');
          img.src = dataUrl;
          img.className = targetCanvas.className;
          img.style.cssText = targetCanvas.style.cssText;
          img.style.width = `${srcCanvas.width || srcCanvas.clientWidth}px`;
          img.style.height = `${srcCanvas.height || srcCanvas.clientHeight}px`;
          targetCanvas.parentNode.replaceChild(img, targetCanvas);
        }
      } catch {
        /* tainted canvas — sessizce atla */
      }
    });

    clone.classList.remove('hidden', 'invisible', 'opacity-0', 'd-none');
    // Gizli orijinal DOM ile çakışan SVG <defs> ID'lerini benzersizleştir
    uniquifySvgIds(clone, `bdmprint_p${pageIdx}`);
    // Tembel (lazy) ve geçişteki görselleri yazdırmaya hazırla
    prepareClonedImagesForPrint(clone);
    // @page marjı (8mm) tarayıcı tarafından uygulanacağı için klon tam genişlik alır
    CLONE_PRINT_STYLES.forEach(([prop, value]) =>
      clone.style.setProperty(prop, value, 'important')
    );

    const wrapper = document.createElement('div');
    wrapper.className = 'bdmind-print-wrapper';
    wrapper.appendChild(clone);

    if (showPageNumbers && printablePages.length > 1) {
      const footer = document.createElement('div');
      footer.className = 'bdmind-print-page-footer';
      footer.textContent = `Sayfa ${pageIdx + 1} / ${printablePages.length}`;
      // Yükseklik, mizanpajda ayrılan footer bandının (6mm) altında kalmalı;
      // aksi hâlde her sayfadan sonra boş sayfa üretilir.
      footer.style.cssText =
        'width:100%;text-align:center;font-family:Lexend,Inter,sans-serif;font-size:7.5pt;line-height:1.15;color:#64748b;margin:1mm 0 0 0;padding:0.5mm 0 0 0;';
      wrapper.appendChild(footer);
    }

    wrapperContainer.appendChild(wrapper);
  });

  // Export sahnesi artık gerekli değil
  releaseExportStage();

  // 5. Native Render Stabilizasyonu (Font Ready + Layout Sync)
  document.body.classList.add('printing-mode');
  document.body.classList.toggle('print-ink-saver', grayscale);

  const prevTheme = document.documentElement.className;
  document.documentElement.className = 'theme-light';

  try {
    if ('fonts' in document) {
      await (document as Document & { fonts: FontFaceSet }).fonts.ready;
    }

    // Tüm overlay görsellerinin (lazy, canvas-to-img, uzaktan URL) yüklenip
    // decode edilmesini bekle; aksi hâlde yazdırma ekranında görseller eksik çıkar.
    await waitForOverlayImages(overlay);

    // Layout'un oturması için kısa bir bekleme
    await new Promise((resolve) => setTimeout(resolve, 400));

    let cleanupTimer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (cleanupTimer) clearTimeout(cleanupTimer);
      document.documentElement.className = prevTheme;
      document.body.classList.remove('printing-mode', 'print-ink-saver');
      if (overlay) overlay.style.display = 'none';
      window.removeEventListener('afterprint', cleanup);
    };

    window.addEventListener('afterprint', cleanup);

    window.print();

    // Browser afterprint'i desteklemiyorsa fallback temizlik
    cleanupTimer = setTimeout(cleanup, 60000);
  } catch (err: unknown) {
    logError('Print trigger failed:', {
      error: err instanceof Error ? err.message : String(err),
    });
    document.documentElement.className = prevTheme;
    document.body.classList.remove('printing-mode', 'print-ink-saver');
    if (overlay) overlay.style.display = 'none';
  }
};

// ─── html2canvas Tabanlı Yazdırma (captureAndPrint) ─────────────────────────

/**
 * html2canvas tabanlı capture + print (Premium Engine v7.0)
 * Her sayfayı ekrandaki görünümüyle birebir yakalar ve overlay üzerinden basar.
 */
export const captureAndPrint = async (
  rootSelector: string,
  title: string = 'EduMind_Etkinlik',
  action: 'print' | 'download' = 'print',
  paperSize: PaperSize = 'A4',
  grayscale: boolean = false
): Promise<void> => {
  await forceRenderAllPages();
  try {
    const roots = Array.from(document.querySelectorAll(rootSelector)) as HTMLElement[];
    if (roots.length === 0) {
      logError(`[OverlayPrinter] HATA: "${rootSelector}" bulunamadı.`);
      useToastStore
        .getState()
        .error(
          'Yazdırılacak içerik bulunamadı. Lütfen sayfa tamamen yüklendikten sonra tekrar deneyin.'
        );
      return;
    }

    if (!hasRenderableContent(roots)) {
      logError(`[OverlayPrinter] HATA: "${rootSelector}" bulundu ama içerik boş.`);
      useToastStore
        .getState()
        .error(
          'Yazdırılacak içerik henüz hazır değil. Lütfen sayfa tamamen yüklendikten sonra tekrar deneyin.'
        );
      return;
    }

    const pages = collectPages(rootSelector);

    await preloadFontsForCapture();

    // Mobil tarayıcılarda window.print() katmanı güvenilir basmıyor ve
    // "afterprint" sonrası temizlik yarışı boş sayfa üretebiliyor.
    // Bu nedenle mobilde doğrudan PDF üretilir (tek ve güvenilir yol).
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (action === 'print' && isMobile) {
      const blob = await generateRealPdf(rootSelector, title, { paperSize, grayscale });
      if (blob) {
        useToastStore
          .getState()
          .info(
            'Mobil cihazda yazdırma PDF olarak hazırlandı. Dosyayı açıp yazdırabilirsiniz.',
            6000,
            'Mobil Yazdırma'
          );
      }
      return;
    }

    const html2canvasModule = await import('html2canvas-pro');
    const html2canvas = html2canvasModule.default || html2canvasModule;
    const dataUrls: string[] = [];

    // html2canvas'ın document.write() violation'ını önle
    const origWrite = document.write.bind(document);
    document.write = (() => {}) as typeof document.write;

    try {
      for (const page of pages) {
        const restoreScales = stripScalesAndTransforms(page);
        const restorePixels = pixelLockElement(page);

        await new Promise<void>((r) => requestAnimationFrame(() => r()));

        const captureWidth = Math.max(page.offsetWidth || 0, page.scrollWidth || 0, 794);
        const captureHeight = Math.max(page.scrollHeight || 0, page.offsetHeight || 0, 1);

        const canvas = await html2canvas(page, {
          scale: 2,
          useCORS: true,
          allowTaint: false,
          logging: false,
          backgroundColor: '#ffffff',
          foreignObjectRendering: false,
          windowWidth: captureWidth,
          windowHeight: captureHeight,
          width: captureWidth,
          height: captureHeight,
          x: 0,
          y: 0,
          onclone: (_clonedDoc: Document, clonedEl: HTMLElement) => {
            onCloneForCapture(_clonedDoc);
            clonedEl.style.transform = 'none';
            clonedEl.style.zoom = '1';
            clonedEl.style.width = `${captureWidth}px`;
            clonedEl.style.maxWidth = 'none';
          },
          ignoreElements: (el: Element) => {
            const htmlEl = el as HTMLElement;
            return (
              htmlEl.classList?.contains('resize-handle') ||
              htmlEl.classList?.contains('action-button') ||
              htmlEl.classList?.contains('no-print') ||
              htmlEl.hasAttribute?.('data-design-only')
            );
          },
        });

        restorePixels();
        restoreScales();

        dataUrls.push(canvas.toDataURL('image/png', 1.0));
      }
    } finally {
      document.write = origWrite;
    }

    // 4. Yazdırmayı Başlat (Overlay Üzerinden)
    if (action === 'download') {
      dataUrls.forEach((url, i) => {
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title.replace(/[^a-z0-9ğüşıöçA-Z]/g, '_')}${
          dataUrls.length > 1 ? `_sayfa_${i + 1}` : ''
        }.png`;
        a.click();
      });
      return;
    }

    // Print via overlay
    const overlay = buildCapturedPrintOverlay(dataUrls, paperSize, title);
    if (!overlay) return;

    await waitForOverlayImages(overlay);

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    document.body.classList.add('printing-mode');
    document.body.classList.toggle('print-ink-saver', grayscale);
    // Layout senkronu (değer kullanılmıyor, sadece reflow zorlanır)
    void document.body.offsetHeight;

    const prevTheme = document.documentElement.className;
    document.documentElement.className = 'theme-light';

    setTimeout(() => {
      let cleanupTimer: ReturnType<typeof setTimeout> | null = null;
      const cleanup = () => {
        if (cleanupTimer) clearTimeout(cleanupTimer);
        document.documentElement.className = prevTheme;
        document.body.classList.remove('printing-mode', 'print-ink-saver');
        if (overlay) {
          overlay.innerHTML = '';
          overlay.style.display = 'none';
        }
        window.removeEventListener('afterprint', cleanup);
      };

      window.addEventListener('afterprint', cleanup);
      try {
        window.print();
        cleanupTimer = setTimeout(cleanup, 60000);
      } catch (e: unknown) {
        logError('Capture print failed', { error: e instanceof Error ? e.message : String(e) });
        cleanup();
      }
    }, 120);
  } finally {
    clearRenderAllPagesFlag();
  }
};

// ─── afterprint Cleanup Listener ────────────────────────────────────────────

/**
 * Browser afterprint event'i ve focus fallback'i ile cleanup yapar.
 */
export const registerCleanupListeners = (): void => {
  if (typeof window === 'undefined') return;

  const cleanup = () => {
    if (!document.body.classList.contains('printing-mode')) return;
    document.body.classList.remove('printing-mode', 'print-ink-saver');
    const overlay = document.getElementById('print-overlay');
    if (overlay) {
      overlay.innerHTML = '';
      overlay.style.display = 'none';
    }
  };

  window.addEventListener('afterprint', cleanup);
  window.addEventListener('focus', () => {
    if (!document.body.classList.contains('printing-mode')) return;
    setTimeout(cleanup, 2500);
  });
};

// Otomatik kayıt
registerCleanupListeners();
