/**
 * bdmind Print Engine — PDF Blob → iframe.print() Yazdırıcı (v1.0)
 *
 * Yazıcıya HTML/CSS yerine kilitli A4 PDF `Blob` gönderir.
 * Tarayıcı kenar boşluğu, üstbilgi/altbilgi veya CSS kırılma ayarlarından
 * %100 bağımsızdır. Şimdilik yalnızca FascicleStudio modülünde kullanılır.
 */

import { logError } from '../../utils/logger.js';

export interface PdfBlobPrintResult {
  success: boolean;
  error?: string;
}

/**
 * Verilen PDF Blob'unu gizli bir iframe içinde açar ve tarayıcının
 * yerleşik PDF görüntüleyicisinin `print()` komutunu tetikler.
 */
export const printPdfBlobInIframe = async (blob: Blob): Promise<PdfBlobPrintResult> => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { success: false, error: 'Tarayıcı ortamı bulunamadı.' };
  }

  if (!(blob instanceof Blob) || blob.size === 0) {
    return { success: false, error: 'Yazdırılacak PDF verisi boş.' };
  }

  const objectUrl = URL.createObjectURL(blob);
  const existing = document.getElementById('bdmind-pdf-blob-print-iframe');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'bdmind-pdf-blob-print-iframe';
  iframe.setAttribute('aria-hidden', 'true');
  // Chromium/Edge yerleşik PDF görüntüleyicisi width:0/visibility:hidden iken
  // bazı sürümlerde onload veya print() tetiklemez; 1x1 + opacity:0 güvenlidir.
  iframe.style.cssText =
    'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;';
  iframe.src = objectUrl;

  let cleaned = false;
  let cleanupTimer: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (cleanupTimer) clearTimeout(cleanupTimer);
    iframe.remove();
    URL.revokeObjectURL(objectUrl);
  };

  return await new Promise<PdfBlobPrintResult>((resolve) => {
    const loadTimeout = setTimeout(() => {
      resolve({ success: false, error: 'PDF yazdırma önizlemesi zaman aşımına uğradı.' });
      cleanup();
    }, 10000);

    iframe.onload = () => {
      clearTimeout(loadTimeout);
      try {
        const win = iframe.contentWindow;
        if (!win) {
          cleanup();
          resolve({ success: false, error: 'PDF penceresi açılamadı.' });
          return;
        }
        win.addEventListener('afterprint', cleanup, { once: true });
        win.focus();
        win.print();
        cleanupTimer = setTimeout(cleanup, 60000);
        resolve({ success: true });
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        logError('[PdfBlobPrinter] PDF yazdırma hatası', { message });
        cleanup();
        resolve({ success: false, error: message });
      }
    };

    iframe.onerror = () => {
      clearTimeout(loadTimeout);
      cleanup();
      resolve({ success: false, error: 'PDF iframe yüklenemedi.' });
    };

    document.body.appendChild(iframe);
  });
};
