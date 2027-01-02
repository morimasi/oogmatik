/**
 * bdmind Print Engine — İzole iframe Yazdırma Motoru (v1.0)
 *
 * `react-to-print` mimarisine dayalı, sıfır dış servis maliyetli,
 * tam CSS izolasyonlu yazdırma motoru.
 *
 * Temel prensipler:
 *  - Ana uygulamanın DOM'unu ve global `@media print` kurallarını bozmaz.
 *  - Önizlemede hazır olan sayfaları SmartLayout ile İKİNCİ KEZ bölmez;
 *    önizlemede ne görünüyorsa birebir aynısını basar.
 *  - Çelişkili `bdmind-print-style` / `bdmind-print-core-styles` etiketleri
 *    iframe'e taşınmaz; tek ve temiz bir `@page` + `@media print` katmanı yazılır.
 *  - Canvas bitmap'leri, SVG <defs> ID'leri, fontlar ve görseller güvenli taşınır.
 */

import type { PaperSize } from './types';
import { PAPER_DIMENSIONS, PRINT_STYLE_ID } from './constants';
import {
  collectPages,
  uniquifySvgIds,
  prepareClonedImagesForPrint,
  waitForOverlayImages,
} from './CaptureEngine';
import { logError } from '../../utils/logger.js';

export interface IsolatedPrintOptions {
  paperSize?: PaperSize;
  title?: string;
  landscape?: boolean;
  grayscale?: boolean;
  marginMm?: number;
  selectedPages?: number[];
  showPageNumbers?: boolean;
}

const EXCLUDED_STYLE_IDS = new Set<string>([PRINT_STYLE_ID, 'bdmind-print-core-styles']);

const resolvePageSizeRule = (paperSize: PaperSize, landscape: boolean): string => {
  const base =
    paperSize === 'Extreme_Dikey' || paperSize === 'Extreme_Yatay' ? 'A4' : paperSize;
  const isLandscape = paperSize === 'Extreme_Yatay' || landscape;
  return isLandscape ? `${base} landscape` : base;
};

/**
 * Tek ve çakışmasız yazdırma CSS katmanı.
 * Ana uygulamadaki `!important` tipografi şişirmeleri veya zorunlu sütun
 * kilitleri burada yoktur — önizleme geometrisi birebir korunur.
 */
export const buildIsolatedPrintCSS = (
  paperSize: PaperSize = 'A4',
  marginMm = 8,
  landscape = false,
  grayscale = false
): string => {
  const pageSize = resolvePageSizeRule(paperSize, landscape);
  const dims = PAPER_DIMENSIONS[paperSize] ?? PAPER_DIMENSIONS.A4;

  return `
    @page {
      size: ${pageSize};
      margin: ${marginMm}mm;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #18181b;
      font-family: 'Lexend', 'Inter', system-ui, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      ${grayscale ? 'filter: grayscale(100%) contrast(1.08);' : ''}
    }

    body > .bdmind-iso-root,
    .bdmind-iso-root {
      display: block !important;
      visibility: visible !important;
      opacity: 1 !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    @media print {
      body > .bdmind-iso-root,
      .bdmind-iso-root {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
      }
    }

    .bdmind-iso-page {
      position: relative;
      display: block;
      width: 100%;
      max-width: ${landscape ? dims.height : dims.width};
      margin: 0 auto;
      padding: 0;
      background: #ffffff;
      overflow: visible;
      page-break-after: always;
      break-after: page;
    }

    .bdmind-iso-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }

    /* Chrome flexbox sayfalama hatasını (başlık 1. sayfada, içerik 2'de, footer 3'te) önler */
    .bdmind-iso-page > * {
      display: block !important;
      box-shadow: none !important;
      transform: none !important;
      max-width: 100% !important;
      min-height: 0 !important;
      height: auto !important;
      margin: 0 auto !important;
    }

    .bdmind-iso-page .flex-col.flex-1 {
      display: block !important;
    }

    /* KRİTİK: A4PageShell içindeki flex kapsayıcıların tüm etkinliklerde
       Başlık (sayfa 1) / İçerik (sayfa 2) / Alt Bilgi (sayfa 3) şeklinde
       parçalanmasını kesin olarak engeller. */
    .bdmind-iso-page .flex > *,
    .bdmind-iso-page .flex-col > *,
    .bdmind-iso-page .worksheet-page > *,
    .bdmind-iso-page .worksheet-page > * > *,
    .bdmind-iso-page .print-content-area,
    .bdmind-iso-page .worksheet-page,
    .bdmind-iso-page .a4-page {
      break-inside: auto !important;
      page-break-inside: auto !important;
      min-height: 0 !important;
      height: auto !important;
    }

    .bdmind-iso-page-footer {
      width: 100%;
      text-align: center;
      font-family: 'Lexend', 'Inter', sans-serif;
      font-size: 7.5pt;
      line-height: 1.2;
      color: #64748b;
      margin-top: 2mm;
    }

    /* A4 fiziksel genişliği (<768px) nedeniyle Tailwind md/lg grid kırılmalarını kilitle */
    .md\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
    .md\\:grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
    .md\\:grid-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }
    .lg\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
    .lg\\:grid-cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
    .lg\\:grid-cols-4 { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }
    .md\\:flex-row { flex-direction: row !important; }
    .lg\\:flex-row { flex-direction: row !important; }

    /* Öğe bütünlüğünü koru */
    h1, h2, h3, h4, h5, h6 {
      break-after: avoid-page;
      page-break-after: avoid;
    }

    tr, td, th, img, svg, figure,
    .worksheet-item,
    .activity-card,
    .question-container,
    .problem-card,
    .operation-card,
    .logic-card,
    [data-keep-together="true"] {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .no-print,
    .resize-handle,
    .action-button,
    [data-design-only],
    button:not(.print-visible) {
      display: none !important;
    }
  `;
};

/**
 * Kaynak DOM düğümünü <canvas> bitmap verileri ve SVG ID güvenliğiyle klonlar.
 */
const clonePageSafely = (source: HTMLElement, pageIndex: number): HTMLElement => {
  const clone = source.cloneNode(true) as HTMLElement;

  // <canvas> içeriği cloneNode ile kopyalanmaz; PNG data URL'ye dönüştür
  const srcCanvases = Array.from(source.querySelectorAll('canvas'));
  const clonedCanvases = Array.from(clone.querySelectorAll('canvas'));
  srcCanvases.forEach((srcCanvas, idx) => {
    const targetCanvas = clonedCanvases[idx];
    if (!targetCanvas?.parentNode) return;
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

  clone.classList.remove(
    'hidden',
    'invisible',
    'opacity-0',
    'd-none',
    'bdmind-single-page-fit'
  );

  // Önizleme transform/zoom/ölçek etkisini sıfırla
  clone.style.removeProperty('transform');
  clone.style.removeProperty('zoom');
  clone.style.setProperty('width', '100%');
  clone.style.setProperty('min-height', '0');
  clone.style.setProperty('height', 'auto');
  clone.style.setProperty('margin', '0');
  clone.style.setProperty('box-shadow', 'none');

  uniquifySvgIds(clone, `bdmiso_p${pageIndex}`);
  prepareClonedImagesForPrint(clone);

  return clone;
};

/**
 * Ana sayfadaki güvenli stilleri iframe <head> bölümüne aktarır.
 * Çakışan eski print style etiketlerini dışlar ve klonlanan <link>
 * stillerinin gerçekten yüklenmesini beklemek için listeyi döndürür.
 */
const copyStylesToIframe = (iframeDoc: Document): HTMLLinkElement[] => {
  const head = iframeDoc.head;
  const links: HTMLLinkElement[] = [];
  const nodes = Array.from(
    document.querySelectorAll('link[rel="stylesheet"], style')
  ) as Array<HTMLLinkElement | HTMLStyleElement>;

  nodes.forEach((node) => {
    if (node.id && EXCLUDED_STYLE_IDS.has(node.id)) return;
    const cloned = node.cloneNode(true) as HTMLElement;
    if (cloned.tagName === 'STYLE' && cloned.textContent) {
      // Ana sayfadaki "body > *:not(#print-overlay) { display: none !important; }"
      // kuralı iframe'e taşınırsa tüm yazdırma içeriğini gizleyip boş beyaz sayfa üretir.
      cloned.textContent = cloned.textContent.replace(
        /body\s*>\s*\*\s*:not\(#print-overlay\)\s*\{[^}]*\}/g,
        ''
      );
    }
    if (cloned.tagName === 'LINK') {
      links.push(cloned as HTMLLinkElement);
    }
    head.appendChild(cloned);
  });

  return links;
};

/**
 * Harici stylesheet (<link>) etiketlerinin iframe içinde parse edilmesini bekler.
 * Yavaş ağ/soğuk önbellekte stilsiz (ham HTML) yazdırmayı önler.
 */
const waitForStylesheets = async (links: HTMLLinkElement[], timeoutMs = 3000): Promise<void> => {
  const pending = links.filter((link) => !link.sheet);
  if (pending.length === 0) return;

  await Promise.race([
    Promise.all(
      pending.map(
        (link) =>
          new Promise<void>((resolve) => {
            const done = () => {
              link.removeEventListener('load', done);
              link.removeEventListener('error', done);
              resolve();
            };
            link.addEventListener('load', done, { once: true });
            link.addEventListener('error', done, { once: true });
          })
      )
    ),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
};

/**
 * İzole gizli iframe üzerinden yazdırma yapar.
 * Çağıran taraf hiçbir global CSS yan etkisi yaşamaz.
 */
export const printInIsolatedIframe = async (
  elementSelector: string = '.worksheet-page',
  options: IsolatedPrintOptions = {}
): Promise<boolean> => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const paperSize = options.paperSize ?? 'A4';
  // A4PageShell zaten kendi 5mm iç boşluğuna sahip; çift kenar boşluğu (8mm + 5mm = 13mm)
  // içeriği sayfa dışına itiyordu. Varsayılan margin 0mm bırakılır.
  const marginMm = options.marginMm ?? 0;
  const grayscale = Boolean(options.grayscale);
  const showPageNumbers = options.showPageNumbers ?? false;

  let pages = collectPages(elementSelector);
  if (pages.length === 0) {
    pages = collectPages('.worksheet-page, .print-exact, .a4-page');
  }

  if (options.selectedPages && options.selectedPages.length > 0) {
    const allowed = new Set(options.selectedPages);
    pages = pages.filter((_, idx) => allowed.has(idx + 1));
  }

  if (pages.length === 0) {
    logError('[IsolatedIframePrinter] Yazdırılacak sayfa bulunamadı', { elementSelector });
    return false;
  }

  const isLandscape =
    Boolean(options.landscape) ||
    paperSize === 'Extreme_Yatay' ||
    pages.some(
      (p) => p.classList.contains('orientation-landscape') || p.classList.contains('landscape')
    );

  // Önceki kalıntı iframe'i temizle
  const existing = document.getElementById('bdmind-isolated-print-iframe');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'bdmind-isolated-print-iframe';
  iframe.setAttribute('aria-hidden', 'true');
  // Tam A4 boyutunda ve tam opak (opacity:1) ekran dışı konumlandırılır;
  // opacity:0 veya 1x1 boyutta Chrome yazdırma motoru boş beyaz sayfa üretir.
  iframe.style.cssText =
    'position:fixed;top:-10000px;left:-10000px;width:210mm;height:297mm;border:0;background:#ffffff;pointer-events:none;z-index:-1;';

  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  const iframeWin = iframe.contentWindow;
  if (!iframeDoc || !iframeWin) {
    iframe.remove();
    return false;
  }

  const safeTitle = (options.title || document.title || 'bdmind').replace(
    /[^a-z0-9ğüşıöçİıÜÖŞÇĞA-Z_\- ]/g,
    '_'
  );

  const baseHref = typeof document !== 'undefined' ? document.baseURI : '';
  iframeDoc.open();
  iframeDoc.write(
    `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8" />${
      baseHref ? `<base href="${baseHref}" />` : ''
    }<title>${safeTitle}</title></head><body></body></html>`
  );
  iframeDoc.close();

  // Ana sayfanın tema sınıflarını, data-* özniteliklerini ve CSS değişkenlerini kopyala;
  // aksi hâlde var(--bg-paper), var(--accent-color) vb. iframe içinde tanımsız kalır.
  const copyAttrs = (src: Element, dest: Element, excludeClasses: Set<string>) => {
    Array.from(src.attributes).forEach((attr) => {
      if (attr.name === 'class') {
        const filtered = attr.value
          .split(/\s+/)
          .filter((c) => c && !excludeClasses.has(c))
          .join(' ');
        if (filtered) dest.setAttribute('class', filtered);
      } else if (attr.name === 'style' || attr.name.startsWith('data-')) {
        dest.setAttribute(attr.name, attr.value);
      }
    });
  };
  copyAttrs(document.documentElement, iframeDoc.documentElement, new Set());
  copyAttrs(document.body, iframeDoc.body, new Set(['printing-mode', 'print-ink-saver']));

  const clonedLinks = copyStylesToIframe(iframeDoc);

  const isolatedStyle = iframeDoc.createElement('style');
  isolatedStyle.id = 'bdmind-isolated-print-css';
  isolatedStyle.textContent = buildIsolatedPrintCSS(paperSize, marginMm, isLandscape, grayscale);
  iframeDoc.head.appendChild(isolatedStyle);

  const root = iframeDoc.createElement('div');
  root.className = 'bdmind-iso-root';

  pages.forEach((page, idx) => {
    const pageShell = iframeDoc.createElement('div');
    pageShell.className = 'bdmind-iso-page';

    const cloned = clonePageSafely(page, idx);
    pageShell.appendChild(iframeDoc.importNode(cloned, true));

    if (showPageNumbers && pages.length > 1) {
      const footer = iframeDoc.createElement('div');
      footer.className = 'bdmind-iso-page-footer';
      footer.textContent = `Sayfa ${idx + 1} / ${pages.length}`;
      pageShell.appendChild(footer);
    }

    root.appendChild(pageShell);
  });

  iframeDoc.body.appendChild(root);

  try {
    await waitForStylesheets(clonedLinks);
    if ('fonts' in iframeDoc) {
      await (iframeDoc as Document & { fonts: FontFaceSet }).fonts.ready;
    }
    await waitForOverlayImages(root);
    // Chrome'un tam A4 boyamayı tamamlaması için iki kare bekle
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });

    // Hafif taşan tek sayfa etkinlikleri (ör. Harita Dedektifi 102%–145%)
    // başlık 1 / içerik 2 / footer 3 şeklinde parçalanmasın diye otomatik sığdır.
    const dims = PAPER_DIMENSIONS[paperSize] ?? PAPER_DIMENSIONS.A4;
    const rawH = isLandscape ? parseFloat(dims.width) : parseFloat(dims.height);
    const printableHeightMm = Math.max(100, (Number.isFinite(rawH) ? rawH : 297) - marginMm * 2 - 2);
    const printableHeightPx = printableHeightMm * (96 / 25.4);

    const pageShells = Array.from(root.querySelectorAll('.bdmind-iso-page')) as HTMLElement[];
    pageShells.forEach((shell) => {
      const inner = shell.firstElementChild as HTMLElement | null;
      if (!inner) return;
      const measuredH = inner.scrollHeight || inner.getBoundingClientRect().height || 0;
      if (measuredH > printableHeightPx && measuredH <= printableHeightPx * 1.45) {
        const scale = Math.max(0.68, (printableHeightPx / measuredH) * 0.985);
        inner.style.setProperty('zoom', scale.toFixed(4));
      }
    });

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => resolve());
    });

    let cleaned = false;
    let cleanupTimer: ReturnType<typeof setTimeout> | null = null;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (cleanupTimer) clearTimeout(cleanupTimer);
      iframeWin.removeEventListener('afterprint', cleanup);
      iframe.remove();
    };

    iframeWin.addEventListener('afterprint', cleanup);
    iframeWin.focus();
    iframeWin.print();
    cleanupTimer = setTimeout(cleanup, 60000);
    return true;
  } catch (err: unknown) {
    logError('[IsolatedIframePrinter] Yazdırma hatası', {
      message: err instanceof Error ? err.message : String(err),
    });
    iframe.remove();
    return false;
  }
};
