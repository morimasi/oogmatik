import {
  A4_HEIGHT,
  A4_WIDTH,
  createEmptyPage,
  type HybridPage,
} from '../types/editor.types';

/**
 * PDF İçe Aktarma Servisi (pdfjs-dist).
 *
 * Çok sayfalı veya tek sayfalı PDF belgelerini (çalışma kağıtları, MEB kitapları,
 * test fasikülleri) doğrudan Hibrit Belge sayfalarına dönüştürür.
 * Her sayfa oranını koruyarak A4 tuval arka planına yerleştirilir; böylece
 * öğretmenler ve öğrenciler PDF üzerinde serbestçe çizim yapabilir, fosforlu kalemle
 * vurgulayabilir veya soru ekleyebilir.
 */

export interface PdfImportProgress {
  currentPage: number;
  totalPages: number;
}

export interface PdfImportResult {
  ok: boolean;
  pages?: HybridPage[];
  error?: string;
}

/**
 * Bir PDF dosyasını okur ve her bir sayfasını A4 boyutlu HybridPage'e dönüştürür.
 */
export const importPdfToHybridPages = async (
  file: File,
  options: {
    startIndex?: number;
    onProgress?: (progress: PdfImportProgress) => void;
  } = {}
): Promise<PdfImportResult> => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { ok: false, error: 'PDF içe aktarımı yalnızca tarayıcı ortamında desteklenir.' };
  }

  try {
    const pdfjsLib = await import('pdfjs-dist');

    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url
      ).toString();
    } catch {
      const ver = pdfjsLib.version || '5.7.284';
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${ver}/pdf.worker.min.mjs`;
    }

    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdfDoc = await loadingTask.promise;
    const totalPages = pdfDoc.numPages;

    if (totalPages === 0) {
      return { ok: false, error: 'PDF belgesinde sayfa bulunamadı.' };
    }

    const startIndex = options.startIndex ?? 0;
    const hybridPages: HybridPage[] = [];

    try {
      for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
        options.onProgress?.({ currentPage: pageNum, totalPages });

        const page = await pdfDoc.getPage(pageNum);
        const originalViewport = page.getViewport({ scale: 1 });

        // A4 oranını koruyarak yüksek netlik için 2x çarpan
        const scale = Math.min(
          (A4_WIDTH * 2) / originalViewport.width,
          (A4_HEIGHT * 2) / originalViewport.height
        );
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          continue;
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({
          canvasContext: ctx as unknown as Parameters<typeof page.render>[0]['canvasContext'],
          viewport,
        } as Parameters<typeof page.render>[0]).promise;

        // JPEG 0.86 ile yüksek netlik + kompakt taslak/ortak çalışma boyutu
        const pageDataUrl = canvas.toDataURL('image/jpeg', 0.86);

        const pageIndex = startIndex + pageNum - 1;
        const hybridPage = createEmptyPage(pageIndex);
        hybridPage.name = `PDF Sayfa ${pageNum}`;

        const fitScale = Math.min(A4_WIDTH / canvas.width, A4_HEIGHT / canvas.height);
        const renderedW = canvas.width * fitScale;
        const renderedH = canvas.height * fitScale;
        const left = Math.round((A4_WIDTH - renderedW) / 2);
        const top = Math.round((A4_HEIGHT - renderedH) / 2);

        // Fabric v6 classRegistry adı 'Image'dır ('FabricImage' değil)
        const backgroundObject = {
          type: 'Image',
          version: '6.0.0',
          hxId: `pdf_bg_${Date.now()}_${pageNum}`,
          hxKind: 'pdf-bg',
          hxOrigin: 'generator-bg',
          originX: 'left',
          originY: 'top',
          left,
          top,
          width: canvas.width,
          height: canvas.height,
          scaleX: fitScale,
          scaleY: fitScale,
          src: pageDataUrl,
          selectable: false,
          evented: false,
          lockMovementX: true,
          lockMovementY: true,
        };

        hybridPage.canvas = {
          json: JSON.stringify({
            version: '6.0.0',
            objects: [backgroundObject],
          }),
          width: A4_WIDTH,
          height: A4_HEIGHT,
          zoom: 1,
        };

        // Bellek baskısını azaltmak için geçici canvas'ı serbest bırak
        canvas.width = 0;
        canvas.height = 0;
        hybridPages.push(hybridPage);
      }
    } finally {
      if (typeof pdfDoc.destroy === 'function') {
        await pdfDoc.destroy().catch(() => undefined);
      }
    }

    if (hybridPages.length === 0) {
      return { ok: false, error: 'PDF sayfaları tuvale dönüştürülemedi.' };
    }

    return { ok: true, pages: hybridPages };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'PDF işlenirken bir hata oluştu.',
    };
  }
};
