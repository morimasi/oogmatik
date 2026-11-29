/**
 * bdmind Print Engine — PDF Üretim Modülü (v4.0)
 *
 * html2canvas + jsPDF ile gerçek PDF üretir.
 *
 * v4.0 yenilikleri (premium baskı hattı):
 *  - Ortak marka alt bilgisi: ince ayırıcı + materyal adı + tarih + "Sayfa x / y".
 *    Numara iki geçiş gerektirmez (jsPDF tüm sayfalar bitince damgalanır).
 *  - Footer için mizanpajda fiziksel bant ayrılır; içerik asla footer'ın altına
 *    taşmaz, sayfa sonuna boş sayfa eklenmez.
 *  - PDF yer imleri (outline): her kaynak sayfa için bölüm başlığı.
 *  - KVKK Madde 6: metadata'da öğrenci kimliği/tanı YOK (eski sürüm tanı
 *    bilgisinden "destek profili" türetip PDF konusuna yazıyordu).
 *  - Dosya boyutu: yalnızca `print` kalitesi PNG; `high`/`standard` JPEG.
 *  - Bellek koruması: aşırı büyük yakalamalarda ölçek otomatik düşürülür.
 *  - Akıllı mizanpaj (SmartLayout) korunur: soru/kart/tablo satırı bölünmez.
 */

import type { jsPDF } from 'jspdf';
import type { PaperSize, PdfQuality } from './types';
import { QUALITY_SCALE_MAP } from './constants';
import {
  preloadFontsForCapture,
  collectPages,
  hasRenderableContent,
  hideUIElements,
  capturePage,
} from './CaptureEngine';
import { forceRenderAllPages, clearRenderAllPagesFlag } from './CSSInjector';
import {
  buildExportPages,
  releaseExportStage,
  resolvePageBox,
  DEFAULT_PRINT_MARGIN_MM,
} from './SmartLayout';
import {
  PDF_FOOTER_BAND_MM,
  addPdfOutlines,
  applySafePdfMetadata,
  buildSafePdfMetadata,
  clampCaptureScale,
  fitImageInBox,
  resolveImageEncoding,
  stampPdfChrome,
} from './pdfChrome';
import { useToastStore } from '../../store/useToastStore.js';

import { logError, logWarn } from '../../utils/logger.js';

export interface RealPdfOptions {
  paperSize?: PaperSize;
  quality?: PdfQuality;
  grayscale?: boolean;
  selectedPages?: number[];
  /** Kenar boşluğu (mm). Varsayılan 8mm — @page margin ile aynıdır. */
  marginMm?: number;
  /** Sayfa numarası alt bilgisini kapat */
  hidePageNumbers?: boolean;
  /** Alt bilginin solunda görünecek marka/materyal notu. */
  footerNote?: string;
  /** PDF yer imleri (outline) üret. Varsayılan: açık. */
  bookmarks?: boolean;
  onProgress?: (percent: number, message: string) => void;
}

type JsPdfConstructor = new (options: {
  orientation: string;
  unit: string;
  format: number[];
  compress: boolean;
}) => jsPDF;

const resolveJsPdfConstructor = async (): Promise<JsPdfConstructor> => {
  const mod = (await import('jspdf')) as unknown as {
    jsPDF?: JsPdfConstructor;
    default?: JsPdfConstructor | { jsPDF?: JsPdfConstructor };
  };
  const fallback =
    typeof mod.default === 'object' && mod.default !== null ? mod.default.jsPDF : mod.default;
  const ctor = mod.jsPDF ?? fallback;
  if (!ctor) throw new Error('jsPDF yüklenemedi');
  return ctor;
};

/** Alt bilgi bandının mizanpaj karşılığı (px). PDF ve yazdırma aynı bandı kullanır. */
const pdfFooterReservePx = (): number => Math.round(PDF_FOOTER_BAND_MM * (96 / 25.4));

/**
 * GERÇEK PDF MOTORU v4.0
 * Akıllı mizanpaj → sayfa yakalama → jsPDF birleştirme → marka alt bilgisi.
 * Tüm platformlarda çalışır: PC, Tablet, Telefon.
 */
export const generateRealPdf = async (
  rootSelector: string,
  title: string = 'EduMind_Etkinlik',
  options?: RealPdfOptions
): Promise<Blob | null> => {
  await forceRenderAllPages();
  try {
    const paperSize = options?.paperSize ?? 'A4';
    const quality = options?.quality ?? 'high';
    const grayscale = options?.grayscale ?? false;
    const selectedPages = options?.selectedPages;
    const marginMm = options?.marginMm ?? DEFAULT_PRINT_MARGIN_MM;
    const hidePageNumbers = options?.hidePageNumbers ?? false;
    const bookmarks = options?.bookmarks ?? true;
    const onProgress = options?.onProgress;
    const desiredScale = QUALITY_SCALE_MAP[quality];

    // Yataylık: kağıt tipinden veya sayfa sınıfından
    const rootEl = document.querySelector(rootSelector);
    const isLandscape =
      paperSize === 'Extreme_Yatay' ||
      (rootEl?.classList.contains('orientation-landscape') ?? false) ||
      (rootEl?.classList.contains('landscape') ?? false);

    const box = resolvePageBox(paperSize, marginMm, isLandscape);
    const pageW = box.widthPx / (96 / 25.4);
    const pageH = box.heightPx / (96 / 25.4);
    const contentWmm = Math.max(10, pageW - marginMm * 2);
    const contentHmm = Math.max(10, pageH - marginMm * 2 - PDF_FOOTER_BAND_MM);

    onProgress?.(5, 'Sayfalar taranıyor...');

    // Sayfaları bul
    const roots = Array.from(document.querySelectorAll(rootSelector)) as HTMLElement[];
    if (roots.length === 0) {
      logError(`[PDFGenerator] HATA: "${rootSelector}" bulunamadı.`);
      onProgress?.(0, 'İçerik bulunamadı');
      useToastStore
        .getState()
        .error(
          'Yazdırılacak içerik bulunamadı. Lütfen sayfa tamamen yüklendikten sonra tekrar deneyin.'
        );
      return null;
    }

    if (!hasRenderableContent(roots)) {
      logError(`[PDFGenerator] HATA: "${rootSelector}" bulundu ama içerik boş.`);
      onProgress?.(0, 'İçerik boş');
      useToastStore
        .getState()
        .error(
          'Yazdırılacak içerik henüz hazır değil. Lütfen sayfa tamamen yüklendikten sonra tekrar deneyin.'
        );
      return null;
    }

    let pages = collectPages(rootSelector);
    if (selectedPages && selectedPages.length > 0) {
      const allowed = new Set(selectedPages);
      pages = pages.filter((_, idx) => allowed.has(idx + 1));
    }
    if (pages.length === 0) {
      logWarn('[PDFGenerator] Sayfa bulunamadı');
      onProgress?.(0, 'Seçili sayfa yok');
      useToastStore.getState().warning('Seçili sayfa bulunamadı. Lütfen sayfa seçimi yapın.');
      return null;
    }

    onProgress?.(10, `${pages.length} sayfa bulundu, akıllı mizanpaj uygulanıyor...`);

    // Fontların yüklenmesini bekle (ölçüm doğruluğu için kritik)
    await preloadFontsForCapture();

    // Akıllı mizanpaj: her sayfa kağıda tam oturacak şekilde bölünür.
    // Footer bandı ayrılır → alt bilgi içeriğin üzerine binmez.
    const exportPages = buildExportPages(pages, {
      paperSize,
      landscape: isLandscape,
      marginMm,
      continuationLabel: 'Devam',
      footerReservePx: pdfFooterReservePx(),
    });

    if (exportPages.length === 0) {
      logWarn('[PDFGenerator] Mizanpaj sonrası sayfa kalmadı');
      useToastStore.getState().error('Yazdırılabilir sayfa üretilemedi. Lütfen tekrar deneyin.');
      return null;
    }

    onProgress?.(14, `${exportPages.length} yazdırma sayfası hazırlandı`);

    const JsPdfCtor = await resolveJsPdfConstructor();
    const pdfOrientation = isLandscape ? 'landscape' : 'portrait';
    const pdf = new JsPdfCtor({
      orientation: pdfOrientation,
      unit: 'mm',
      format: [pageW, pageH],
      compress: true,
    });

    // KVKK uyumlu metadata — öğrenci kimliği ve tanı bilgisi yazılmaz
    applySafePdfMetadata(pdf, buildSafePdfMetadata({ title }));

    // UI öğelerini geçici olarak gizle
    const restoreUI = hideUIElements();
    const encoding = resolveImageEncoding(quality);
    let renderedPages = 0;

    try {
      for (let i = 0; i < exportPages.length; i++) {
        const exportPage = exportPages[i];
        const progressPercent = 14 + Math.round((i / exportPages.length) * 74);
        onProgress?.(progressPercent, `Sayfa ${i + 1}/${exportPages.length} işleniyor...`);

        const element = exportPage.element;
        // Bellek koruması: sayfa çok büyükse yakalama ölçeğini düşür.
        const pageScale = clampCaptureScale(
          element.scrollWidth || element.offsetWidth || 794,
          element.scrollHeight || element.offsetHeight || 1123,
          desiredScale
        );
        if (pageScale < desiredScale) {
          logWarn(
            `[PDFGenerator] Sayfa ${i + 1} için yakalama ölçeği ${pageScale.toFixed(2)}x'e düşürüldü (bellek koruması).`
          );
        }

        const canvas = await capturePage(element, pageScale);
        if (!canvas || canvas.width === 0 || canvas.height === 0) {
          logWarn(`[PDFGenerator] Sayfa ${i + 1} yakalanamadı, atlanıyor.`);
          continue;
        }

        let workingCanvas = canvas;
        if (grayscale) {
          const grayCanvas = document.createElement('canvas');
          grayCanvas.width = canvas.width;
          grayCanvas.height = canvas.height;
          const gCtx = grayCanvas.getContext('2d');
          if (gCtx) {
            gCtx.filter = 'grayscale(100%) contrast(1.1)';
            gCtx.drawImage(canvas, 0, 0);
            workingCanvas = grayCanvas;
          }
        }

        const fitted = fitImageInBox(
          { width: workingCanvas.width, height: workingCanvas.height },
          { widthMm: contentWmm, heightMm: contentHmm, xMm: marginMm, yMm: marginMm }
        );

        if (renderedPages > 0) pdf.addPage([pageW, pageH], pdfOrientation);
        renderedPages += 1;

        const imgData =
          encoding.format === 'PNG'
            ? workingCanvas.toDataURL('image/png')
            : workingCanvas.toDataURL('image/jpeg', encoding.quality);
        pdf.addImage(
          imgData,
          encoding.format,
          fitted.xMm,
          fitted.yMm,
          fitted.widthMm,
          fitted.heightMm,
          undefined,
          encoding.compression
        );

        // Geçici canvas belleğini serbest bırak
        if (workingCanvas !== canvas) {
          workingCanvas.width = 0;
          workingCanvas.height = 0;
        }
        canvas.width = 0;
        canvas.height = 0;
      }
    } finally {
      restoreUI();
      releaseExportStage();
    }

    if (renderedPages === 0) {
      logWarn('[PDFGenerator] Hiçbir sayfa yakalanamadı');
      useToastStore.getState().error('Sayfalar oluşturulamadı. Lütfen tekrar deneyin.');
      return null;
    }

    onProgress?.(92, 'Alt bilgi ve belge bilgileri ekleniyor...');

    // Marka alt bilgisi + doğru "Sayfa x / y"
    const chrome = stampPdfChrome(pdf, {
      title,
      footerNote: options?.footerNote ?? 'bdmind',
      pageNumbers: !hidePageNumbers,
      marginMm,
      footerBandMm: PDF_FOOTER_BAND_MM,
    });

    if (bookmarks) {
      const entries = exportPages
        .filter((page) => !page.isContinuation)
        .map((page, idx) => ({
          title: idx === 0 ? title : `${title} - Bolum ${idx + 1}`,
          page: page.index,
        }));
      addPdfOutlines(pdf, entries);
    }

    if (chrome.pages !== renderedPages) {
      logWarn(
        `[PDFGenerator] Sayfa sayısı uyuşmazlığı: PDF ${chrome.pages}, yakalanan ${renderedPages}`
      );
    }

    onProgress?.(96, 'PDF dosyası oluşturuluyor...');

    const pdfBlob = pdf.output('blob');
    const safeName = (title || 'EduMind').replace(/[^a-z0-9ğüşıöçA-ZĞÜŞİÖÇ\s]/g, '_').trim();

    downloadBlob(pdfBlob, `${safeName}.pdf`);

    useToastStore
      .getState()
      .success(`${renderedPages} sayfalık PDF hazır. İndirme başladı.`, 3500, 'PDF Oluşturuldu');

    onProgress?.(100, 'PDF başarıyla indirildi!');
    return pdfBlob;
  } catch (error: unknown) {
    logError('[PDFGenerator] PDF üretimi başarısız:', {
      error: error instanceof Error ? error.message : String(error),
    });
    useToastStore.getState().error('PDF oluşturulamadı. Lütfen tekrar deneyin.');
    return null;
  } finally {
    clearRenderAllPagesFlag();
    releaseExportStage();
  }
};

/**
 * Blob'u platform-aware şekilde indirir.
 * iOS/Safari: yeni sekmede aç (download attribute çalışmıyor)
 * Android/Desktop: download attribute ile indir
 */
const downloadBlob = (blob: Blob, fileName: string): void => {
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

  if (isIOS || isSafari) {
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  } else {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = fileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  }
};
