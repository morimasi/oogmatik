/**
 * bdmind Print Engine — DOM → PrintBlock[] Evrensel Adaptör (v1.0)
 *
 * Herhangi bir stüdyo, etkinlik, rapor veya tarama sayfasını
 * VectorBlockPdfEngine'in anladığı saf `PrintBlock[]` şemasına çevirir.
 *
 * Akıllı Güvenlik Kalkanı:
 *  - Yoğun görsel (`<img>`), `<canvas>` veya büyük `<svg>` içeren sayfalarda
 *    hiçbir grafik kaybı olmaması için `hasRichGraphics: true` bayrağı döner;
 *    çağıran taraf otomatik olarak izole HTML/raster motora düşer.
 */

import type { PrintBlock } from './VectorBlockPdfEngine';

export interface DomExtractionResult {
  blocks: PrintBlock[];
  hasRichGraphics: boolean;
}

const cleanText = (value?: string | null): string =>
  (value ?? '').replace(/\s+/g, ' ').trim();

const isHiddenOrNoPrint = (el: Element): boolean => {
  const cls = typeof el.className === 'string' ? el.className : '';
  return (
    cls.includes('no-print') ||
    cls.includes('action-button') ||
    cls.includes('resize-handle') ||
    el.hasAttribute('data-design-only') ||
    el.getAttribute('aria-hidden') === 'true'
  );
};

const detectRichGraphics = (root: Element): boolean => {
  if (root.querySelector('img, canvas')) return true;
  const svgs = Array.from(root.querySelectorAll('svg'));
  // Küçük ikon SVG'ler (lucide/fa) değil, gerçek grafik/diyagram/harita SVG'leri
  return svgs.some((svg) => {
    const w = parseFloat(svg.getAttribute('width') || '0');
    const h = parseFloat(svg.getAttribute('height') || '0');
    const viewBox = svg.getAttribute('viewBox');
    return w >= 80 || h >= 80 || (Boolean(viewBox) && svg.querySelectorAll('path,rect,circle,line,polygon').length >= 6);
  });
};

const extractTableBlock = (table: HTMLTableElement): PrintBlock | null => {
  const headers = Array.from(table.querySelectorAll('thead th, thead td'))
    .map((th) => cleanText(th.textContent))
    .filter(Boolean);

  const rowEls = Array.from(table.querySelectorAll('tbody tr, :scope > tr')).filter(
    (tr) => !tr.closest('thead')
  );
  const rows = rowEls
    .map((tr) =>
      Array.from(tr.querySelectorAll('td, th')).map((cell) => cleanText(cell.textContent))
    )
    .filter((cells) => cells.some(Boolean));

  if (headers.length === 0 && rows.length === 0) return null;

  const finalHeaders =
    headers.length > 0 ? headers : rows.shift() ?? [];

  if (finalHeaders.length === 0) return null;
  return { type: 'table', headers: finalHeaders, rows };
};

const extractCardBlock = (el: Element): PrintBlock | null => {
  const lines = Array.from(el.querySelectorAll('p, li, span'))
    .filter((node) => !isHiddenOrNoPrint(node) && !node.closest('.no-print, [aria-hidden="true"]'))
    .map((node) => cleanText(node.textContent))
    .filter(Boolean);

  // Yinelenen iç içe metinleri temizle
  const unique: string[] = [];
  for (const line of lines) {
    if (!unique.includes(line)) unique.push(line);
  }

  const fullText = cleanText(el.textContent);
  if (!fullText && unique.length === 0) return null;

  const headingEl = el.querySelector('h1, h2, h3, h4, h5, h6, strong');
  const title = cleanText(headingEl?.textContent) || unique[0] || fullText;
  const bodyLines = unique
    .filter((l) => l !== title && !title.includes(l))
    .slice(0, 12);

  return {
    type: 'card',
    title: title.slice(0, 180),
    lines: bodyLines,
  };
};

const walkElement = (el: Element, out: PrintBlock[], isFirstHeader: { value: boolean }): void => {
  if (isHiddenOrNoPrint(el)) return;

  const tag = el.tagName.toUpperCase();
  const cls = typeof el.className === 'string' ? el.className : '';

  if (tag === 'TABLE') {
    const tbl = extractTableBlock(el as HTMLTableElement);
    if (tbl) out.push(tbl);
    return;
  }

  if (
    cls.includes('pedagogical-note') ||
    cls.includes('teacher-note') ||
    el.getAttribute('data-block-type') === 'note'
  ) {
    const text = cleanText(el.textContent);
    if (text) out.push({ type: 'note', text });
    return;
  }

  if (
    cls.includes('activity-instruction') ||
    el.getAttribute('data-block-type') === 'instruction'
  ) {
    const text = cleanText(el.textContent);
    if (text) out.push({ type: 'instruction', text });
    return;
  }

  if (
    el.hasAttribute('data-keep-together') ||
    cls.includes('worksheet-item') ||
    cls.includes('activity-card') ||
    cls.includes('question-container') ||
    cls.includes('problem-card') ||
    cls.includes('operation-card') ||
    cls.includes('logic-card')
  ) {
    const card = extractCardBlock(el);
    if (card) out.push(card);
    return;
  }

  if (tag === 'H1') {
    const title = cleanText(el.textContent);
    if (!title) return;
    if (isFirstHeader.value) {
      isFirstHeader.value = false;
      out.push({ type: 'header', title });
    } else {
      out.push({ type: 'sectionTitle', title });
    }
    return;
  }

  if (tag === 'H2' || tag === 'H3' || tag === 'H4') {
    const title = cleanText(el.textContent);
    if (title) out.push({ type: 'sectionTitle', title });
    return;
  }

  if (tag === 'UL' || tag === 'OL') {
    const items = Array.from(el.querySelectorAll(':scope > li'))
      .map((li) => cleanText(li.textContent))
      .filter(Boolean);
    if (items.length > 0) out.push({ type: 'checklist', items });
    return;
  }

  if (tag === 'P') {
    const text = cleanText(el.textContent);
    if (text) out.push({ type: 'paragraph', text });
    return;
  }

  // Kapsayıcı düğüm: alt elemanları dolaş
  const children = Array.from(el.children);
  if (children.length === 0) {
    const text = cleanText(el.textContent);
    if (text && !['SCRIPT', 'STYLE', 'SVG', 'PATH'].includes(tag)) {
      out.push({ type: 'paragraph', text });
    }
    return;
  }

  for (const child of children) {
    walkElement(child, out, isFirstHeader);
  }
};

/**
 * Bir veya daha fazla sayfa DOM düğümünü `PrintBlock[]` dizisine dönüştürür.
 */
export const extractBlocksFromPages = (pages: HTMLElement[]): DomExtractionResult => {
  const blocks: PrintBlock[] = [];
  let hasRichGraphics = false;

  pages.forEach((page, idx) => {
    if (idx > 0) blocks.push({ type: 'pageBreak' });
    if (detectRichGraphics(page)) hasRichGraphics = true;
    const isFirstHeader = { value: idx === 0 };
    walkElement(page, blocks, isFirstHeader);
  });

  return { blocks, hasRichGraphics };
};
