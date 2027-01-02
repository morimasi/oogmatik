/**
 * bdmind Print Engine — Ortak JSON Blok → Saf Vektör PDF Motoru (v1.0)
 *
 * Sıfır dış servis, sıfır HTML/CSS, sıfır html2canvas.
 * Tek kaynaklı (Single Source of Truth) JSON blok şemasını doğrudan
 * `pdf-lib` ile kilitli A4 (595.28 x 841.89 pt) vektör PDF baytlarına çevirir.
 *
 * Avantajlar:
 *  - Chrome kenar boşluğu / üstbilgi / ölçek ayarlarından %100 bağımsız.
 *  - Kart/soru asla ortadan kesilmez (otomatik sayfa taşıma).
 *  - Her sayfanın altında kesin `Sayfa X / Y` vektör altlığı.
 */

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

/** A4 ölçüleri (PDF point cinsinden: 1pt = 1/72 inch) */
export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;
export const DEFAULT_MARGIN_PT = 36; // ~12.7mm
export const FOOTER_RESERVE_PT = 26;

export type PrintBlock =
  | {
      type: 'header';
      title: string;
      subtitle?: string;
      badges?: string[];
    }
  | {
      type: 'instruction';
      label?: string;
      text: string;
    }
  | {
      type: 'paragraph';
      text: string;
      fontSize?: number;
      bold?: boolean;
    }
  | {
      type: 'card';
      title: string;
      lines?: string[];
      accentHex?: string;
    }
  | {
      type: 'table';
      headers: string[];
      rows: string[][];
    }
  | {
      type: 'note';
      label?: string;
      text: string;
    }
  | {
      type: 'spacer';
      heightPt: number;
    }
  | {
      type: 'divider';
      dashed?: boolean;
      colorHex?: string;
    }
  | {
      type: 'sectionTitle';
      title: string;
      number?: string;
      accentHex?: string;
    }
  | {
      type: 'studentMeta';
      fields: Array<{ label: string; value?: string }>;
    }
  | {
      type: 'checklist';
      title?: string;
      items: string[];
      columns?: 1 | 2;
    }
  | {
      type: 'multipleChoice';
      question: string;
      options: string[];
      columns?: 1 | 2;
      number?: string;
    }
  | {
      type: 'writingLines';
      prompt?: string;
      lines: number;
      lineSpacingPt?: number;
    }
  | {
      type: 'twoColumn';
      left: { title?: string; lines: string[] };
      right: { title?: string; lines: string[] };
      accentHex?: string;
    }
  | {
      type: 'kvGrid';
      items: Array<{ label: string; value: string; accentHex?: string }>;
    }
  | {
      type: 'pageBreak';
    };

export interface VectorBlockPdfOptions {
  title?: string;
  author?: string;
  marginPt?: number;
  showPageNumbers?: boolean;
  /** İsteğe bağlı özel TTF font byte'ları (Türkçe gliflerin tam desteği için) */
  fontBytes?: Uint8Array;
  fontBoldBytes?: Uint8Array;
}

/**
 * Standart PDF (WinAnsi) fontları Türkçe `ğ/ş/ı/İ` gliflerini desteklemediğinde
 * çökme yaşanmaması için güvenli karakter dönüşümü uygular.
 * Özel TTF font verildiğinde metin olduğu gibi korunur.
 */
export const normalizeForStandardFont = (input: string): string =>
  (input ?? '')
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/•/g, '-')
    .replace(/·/g, '-')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    // WinAnsi (ISO-8859-1 / cp1252) dışındaki emoji/sembolleri temizle;
    // aksi halde pdf-lib "WinAnsi cannot encode" hatasıyla yazdırmayı çökertir.
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');

const truncateToWidth = (
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string => {
  if (font.widthOfTextAtSize(text, fontSize) <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && font.widthOfTextAtSize(`${result}...`, fontSize) > maxWidth) {
    result = result.slice(0, -1);
  }
  return result.length < text.length ? `${result}...` : result;
};

const hexToRgb = (hex?: string) => {
  const clean = (hex || '#4f46e5').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return rgb(0.31, 0.27, 0.9);
  return rgb(
    parseInt(clean.slice(0, 2), 16) / 255,
    parseInt(clean.slice(2, 4), 16) / 255,
    parseInt(clean.slice(4, 6), 16) / 255
  );
};

/**
 * Metni verilen genişliğe göre satırlara böler (saf vektör word-wrap).
 */
export const wrapTextToLines = (
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] => {
  const paragraphs = (text ?? '').split(/\r?\n/);
  const result: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      result.push('');
      continue;
    }

    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        current = candidate;
      } else {
        result.push(current);
        current = words[i];
      }
    }
    result.push(current);
  }

  return result;
};

/**
 * Ortak JSON blok dizisinden kilitli A4 saf vektör PDF `Blob` üretir.
 */
export const renderBlocksToVectorPdf = async (
  blocks: PrintBlock[],
  options: VectorBlockPdfOptions = {}
): Promise<Blob> => {
  const doc = await PDFDocument.create();
  if (options.title) doc.setTitle(options.title);
  if (options.author) doc.setAuthor(options.author);

  const hasCustomFont = Boolean(options.fontBytes);
  const regularFont = options.fontBytes
    ? await doc.embedFont(options.fontBytes)
    : await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = options.fontBoldBytes
    ? await doc.embedFont(options.fontBoldBytes)
    : options.fontBytes
      ? regularFont
      : await doc.embedFont(StandardFonts.HelveticaBold);

  const t = (text: string): string => (hasCustomFont ? text : normalizeForStandardFont(text));

  const margin = options.marginPt ?? DEFAULT_MARGIN_PT;
  const contentWidth = A4_WIDTH_PT - margin * 2;
  const showPageNumbers = options.showPageNumbers ?? true;
  const bottomLimit = margin + (showPageNumbers ? FOOTER_RESERVE_PT : 0);

  let page: PDFPage = doc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
  let cursorY = A4_HEIGHT_PT - margin;

  const newPage = () => {
    page = doc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT]);
    cursorY = A4_HEIGHT_PT - margin;
  };

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < bottomLimit && cursorY < A4_HEIGHT_PT - margin - 10) {
      newPage();
    }
  };

  for (const block of blocks) {
    if (block.type === 'spacer') {
      cursorY -= Math.max(0, block.heightPt);
      continue;
    }

    if (block.type === 'header') {
      const titleLines = wrapTextToLines(t(block.title), boldFont, 16, contentWidth);
      const subLines = block.subtitle
        ? wrapTextToLines(t(block.subtitle), regularFont, 9, contentWidth)
        : [];
      const blockH = titleLines.length * 20 + subLines.length * 13 + 14;
      ensureSpace(blockH);

      for (const line of titleLines) {
        page.drawText(line, {
          x: margin,
          y: cursorY - 14,
          size: 16,
          font: boldFont,
          color: rgb(0.09, 0.09, 0.11),
        });
        cursorY -= 20;
      }

      if (subLines.length > 0) {
        for (const line of subLines) {
          page.drawText(line, {
            x: margin,
            y: cursorY - 9,
            size: 9,
            font: regularFont,
            color: rgb(0.39, 0.45, 0.55),
          });
          cursorY -= 13;
        }
      }

      if (block.badges && block.badges.length > 0) {
        const badgeText = block.badges.map((b) => t(b)).join('  |  ');
        page.drawText(badgeText, {
          x: margin,
          y: cursorY - 8,
          size: 8,
          font: boldFont,
          color: rgb(0.31, 0.27, 0.9),
        });
        cursorY -= 14;
      }

      page.drawLine({
        start: { x: margin, y: cursorY - 4 },
        end: { x: A4_WIDTH_PT - margin, y: cursorY - 4 },
        thickness: 1.5,
        color: rgb(0.31, 0.27, 0.9),
      });
      cursorY -= 14;
      continue;
    }

    if (block.type === 'instruction' || block.type === 'note') {
      const isNote = block.type === 'note';
      const label = t(block.label ?? (isNote ? 'Ogretmen Notu' : 'Yonerge'));
      const lines = wrapTextToLines(t(block.text), regularFont, 9.5, contentWidth - 20);
      const boxH = 16 + lines.length * 13 + 8;
      ensureSpace(boxH + 6);

      page.drawRectangle({
        x: margin,
        y: cursorY - boxH,
        width: contentWidth,
        height: boxH,
        color: isNote ? rgb(1, 0.98, 0.92) : rgb(0.95, 0.96, 1),
        borderColor: isNote ? rgb(0.96, 0.78, 0.35) : rgb(0.78, 0.82, 0.99),
        borderWidth: 0.75,
      });

      page.drawText(label, {
        x: margin + 10,
        y: cursorY - 12,
        size: 8.5,
        font: boldFont,
        color: isNote ? rgb(0.63, 0.38, 0.03) : rgb(0.26, 0.22, 0.79),
      });

      let ly = cursorY - 25;
      for (const line of lines) {
        page.drawText(line, {
          x: margin + 10,
          y: ly,
          size: 9.5,
          font: regularFont,
          color: rgb(0.2, 0.25, 0.33),
        });
        ly -= 13;
      }

      cursorY -= boxH + 8;
      continue;
    }

    if (block.type === 'paragraph') {
      const size = block.fontSize ?? 10;
      const font = block.bold ? boldFont : regularFont;
      const lines = wrapTextToLines(t(block.text), font, size, contentWidth);
      const lineH = Math.round(size * 1.4);
      ensureSpace(lines.length * lineH + 6);

      for (const line of lines) {
        page.drawText(line, {
          x: margin,
          y: cursorY - size,
          size,
          font,
          color: rgb(0.09, 0.09, 0.11),
        });
        cursorY -= lineH;
      }
      cursorY -= 6;
      continue;
    }

    if (block.type === 'card') {
      const titleLines = wrapTextToLines(t(block.title), boldFont, 10, contentWidth - 24);
      const bodyLines = (block.lines ?? []).flatMap((l) =>
        wrapTextToLines(t(l), regularFont, 9, contentWidth - 24)
      );
      const boxH = 12 + titleLines.length * 14 + bodyLines.length * 13 + 8;
      ensureSpace(boxH + 8);

      const accent = hexToRgb(block.accentHex);

      page.drawRectangle({
        x: margin,
        y: cursorY - boxH,
        width: contentWidth,
        height: boxH,
        color: rgb(1, 1, 1),
        borderColor: rgb(0.85, 0.87, 0.9),
        borderWidth: 0.75,
      });

      // Sol vurgu şeridi
      page.drawRectangle({
        x: margin,
        y: cursorY - boxH,
        width: 3,
        height: boxH,
        color: accent,
      });

      let cy = cursorY - 14;
      for (const line of titleLines) {
        page.drawText(line, {
          x: margin + 12,
          y: cy,
          size: 10,
          font: boldFont,
          color: rgb(0.09, 0.09, 0.11),
        });
        cy -= 14;
      }

      for (const line of bodyLines) {
        page.drawText(line, {
          x: margin + 12,
          y: cy,
          size: 9,
          font: regularFont,
          color: rgb(0.28, 0.33, 0.41),
        });
        cy -= 13;
      }

      cursorY -= boxH + 8;
      continue;
    }

    if (block.type === 'table') {
      const colCount = Math.max(1, block.headers.length);
      const colWidth = contentWidth / colCount;
      const rowHeight = 20;

      const drawHeaderRow = () => {
        page.drawRectangle({
          x: margin,
          y: cursorY - rowHeight,
          width: contentWidth,
          height: rowHeight,
          color: rgb(0.95, 0.96, 0.98),
          borderColor: rgb(0.8, 0.84, 0.88),
          borderWidth: 0.6,
        });
        block.headers.forEach((header, idx) => {
          page.drawText(truncateToWidth(t(header), boldFont, 8.5, colWidth - 10), {
            x: margin + idx * colWidth + 6,
            y: cursorY - 13,
            size: 8.5,
            font: boldFont,
            color: rgb(0.12, 0.16, 0.23),
          });
        });
        cursorY -= rowHeight;
      };

      ensureSpace(rowHeight * 2 + 8);
      drawHeaderRow();

      for (const row of block.rows) {
        if (cursorY - rowHeight < bottomLimit) {
          newPage();
          drawHeaderRow();
        }
        page.drawRectangle({
          x: margin,
          y: cursorY - rowHeight,
          width: contentWidth,
          height: rowHeight,
          color: rgb(1, 1, 1),
          borderColor: rgb(0.85, 0.87, 0.9),
          borderWidth: 0.5,
        });
        row.slice(0, colCount).forEach((cell, idx) => {
          page.drawText(truncateToWidth(t(cell), regularFont, 8.5, colWidth - 10), {
            x: margin + idx * colWidth + 6,
            y: cursorY - 13,
            size: 8.5,
            font: regularFont,
            color: rgb(0.2, 0.25, 0.33),
          });
        });
        cursorY -= rowHeight;
      }

      cursorY -= 8;
      continue;
    }

    if (block.type === 'pageBreak') {
      newPage();
      continue;
    }

    if (block.type === 'divider') {
      ensureSpace(12);
      const color = hexToRgb(block.colorHex ?? '#cbd5e1');
      page.drawLine({
        start: { x: margin, y: cursorY - 4 },
        end: { x: A4_WIDTH_PT - margin, y: cursorY - 4 },
        thickness: 0.75,
        color,
        dashArray: block.dashed ? [4, 3] : undefined,
      });
      cursorY -= 12;
      continue;
    }

    if (block.type === 'sectionTitle') {
      ensureSpace(24);
      const accent = hexToRgb(block.accentHex ?? '#4f46e5');
      page.drawRectangle({
        x: margin,
        y: cursorY - 16,
        width: 3.5,
        height: 15,
        color: accent,
      });
      const label = block.number ? `${t(block.number)}  ${t(block.title)}` : t(block.title);
      page.drawText(label, {
        x: margin + 10,
        y: cursorY - 13,
        size: 11,
        font: boldFont,
        color: rgb(0.09, 0.09, 0.11),
      });
      cursorY -= 24;
      continue;
    }

    if (block.type === 'studentMeta') {
      const count = Math.max(1, block.fields.length);
      const colW = contentWidth / count;
      const boxH = 34;
      ensureSpace(boxH + 8);

      page.drawRectangle({
        x: margin,
        y: cursorY - boxH,
        width: contentWidth,
        height: boxH,
        color: rgb(0.98, 0.98, 0.99),
        borderColor: rgb(0.85, 0.87, 0.9),
        borderWidth: 0.75,
      });

      block.fields.forEach((field, idx) => {
        const fx = margin + idx * colW + 8;
        page.drawText(t(field.label).toUpperCase(), {
          x: fx,
          y: cursorY - 11,
          size: 6.5,
          font: boldFont,
          color: rgb(0.45, 0.5, 0.58),
        });
        if (field.value) {
          page.drawText(t(field.value), {
            x: fx,
            y: cursorY - 25,
            size: 9,
            font: boldFont,
            color: rgb(0.09, 0.09, 0.11),
          });
        } else {
          page.drawLine({
            start: { x: fx, y: cursorY - 27 },
            end: { x: margin + (idx + 1) * colW - 10, y: cursorY - 27 },
            thickness: 0.6,
            color: rgb(0.65, 0.7, 0.78),
            dashArray: [2, 2],
          });
        }
      });

      cursorY -= boxH + 10;
      continue;
    }

    if (block.type === 'kvGrid') {
      const cols = Math.min(4, Math.max(1, block.items.length));
      const gap = 8;
      const cellW = (contentWidth - gap * (cols - 1)) / cols;
      const cellH = 38;
      const rows = Math.ceil(block.items.length / cols);

      for (let r = 0; r < rows; r += 1) {
        ensureSpace(cellH + 8);
        const slice = block.items.slice(r * cols, (r + 1) * cols);
        slice.forEach((item, idx) => {
          const x = margin + idx * (cellW + gap);
          const accent = hexToRgb(item.accentHex ?? '#4f46e5');
          page.drawRectangle({
            x,
            y: cursorY - cellH,
            width: cellW,
            height: cellH,
            color: rgb(0.98, 0.98, 1),
            borderColor: rgb(0.85, 0.87, 0.92),
            borderWidth: 0.75,
          });
          page.drawText(t(item.label).toUpperCase(), {
            x: x + 8,
            y: cursorY - 13,
            size: 6.5,
            font: boldFont,
            color: rgb(0.45, 0.5, 0.58),
          });
          page.drawText(t(item.value), {
            x: x + 8,
            y: cursorY - 28,
            size: 11,
            font: boldFont,
            color: accent,
          });
        });
        cursorY -= cellH + 8;
      }
      continue;
    }

    if (block.type === 'checklist') {
      const cols = block.columns ?? 1;
      const colW = contentWidth / cols;
      const rowH = 16;
      const titleH = block.title ? 16 : 0;
      const rows = Math.ceil(block.items.length / cols);
      ensureSpace(titleH + rows * rowH + 8);

      if (block.title) {
        page.drawText(t(block.title), {
          x: margin,
          y: cursorY - 11,
          size: 9.5,
          font: boldFont,
          color: rgb(0.09, 0.09, 0.11),
        });
        cursorY -= titleH;
      }

      for (let r = 0; r < rows; r += 1) {
        if (cursorY - rowH < bottomLimit) newPage();
        for (let c = 0; c < cols; c += 1) {
          const item = block.items[r * cols + c];
          if (!item) continue;
          const x = margin + c * colW;
          page.drawRectangle({
            x,
            y: cursorY - 11,
            width: 9,
            height: 9,
            color: rgb(1, 1, 1),
            borderColor: rgb(0.39, 0.45, 0.55),
            borderWidth: 0.75,
          });
          page.drawText(t(item), {
            x: x + 14,
            y: cursorY - 10,
            size: 9,
            font: regularFont,
            color: rgb(0.15, 0.2, 0.28),
          });
        }
        cursorY -= rowH;
      }
      cursorY -= 6;
      continue;
    }

    if (block.type === 'multipleChoice') {
      const cols = block.columns ?? 1;
      const qPrefix = block.number ? `${t(block.number)} ` : '';
      const qLines = wrapTextToLines(`${qPrefix}${t(block.question)}`, boldFont, 9.5, contentWidth - 18);
      const optRows = Math.ceil(block.options.length / cols);
      const boxH = 10 + qLines.length * 13 + optRows * 15 + 8;
      ensureSpace(boxH + 8);

      page.drawRectangle({
        x: margin,
        y: cursorY - boxH,
        width: contentWidth,
        height: boxH,
        color: rgb(1, 1, 1),
        borderColor: rgb(0.85, 0.87, 0.9),
        borderWidth: 0.75,
      });

      let y = cursorY - 13;
      for (const line of qLines) {
        page.drawText(line, {
          x: margin + 10,
          y,
          size: 9.5,
          font: boldFont,
          color: rgb(0.09, 0.09, 0.11),
        });
        y -= 13;
      }

      const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
      const optColW = (contentWidth - 20) / cols;
      for (let r = 0; r < optRows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const idx = r * cols + c;
          const opt = block.options[idx];
          if (!opt) continue;
          const label = `${letters[idx] ?? idx + 1}) ${t(opt)}`;
          page.drawText(label, {
            x: margin + 10 + c * optColW,
            y,
            size: 9,
            font: regularFont,
            color: rgb(0.2, 0.25, 0.33),
          });
        }
        y -= 15;
      }

      cursorY -= boxH + 8;
      continue;
    }

    if (block.type === 'writingLines') {
      const spacing = block.lineSpacingPt ?? 22;
      const promptH = block.prompt ? 16 : 0;
      const totalH = promptH + Math.max(1, block.lines) * spacing + 4;
      ensureSpace(totalH);

      if (block.prompt) {
        page.drawText(t(block.prompt), {
          x: margin,
          y: cursorY - 11,
          size: 9,
          font: boldFont,
          color: rgb(0.2, 0.25, 0.33),
        });
        cursorY -= promptH;
      }

      for (let i = 0; i < Math.max(1, block.lines); i += 1) {
        cursorY -= spacing;
        page.drawLine({
          start: { x: margin, y: cursorY },
          end: { x: A4_WIDTH_PT - margin, y: cursorY },
          thickness: 0.6,
          color: rgb(0.75, 0.8, 0.86),
        });
      }
      cursorY -= 8;
      continue;
    }

    if (block.type === 'twoColumn') {
      const gap = 10;
      const colW = (contentWidth - gap) / 2;
      const leftLines = block.left.lines.flatMap((l) =>
        wrapTextToLines(t(l), regularFont, 9, colW - 18)
      );
      const rightLines = block.right.lines.flatMap((l) =>
        wrapTextToLines(t(l), regularFont, 9, colW - 18)
      );
      const maxLineCount = Math.max(leftLines.length, rightLines.length);
      const titleH = block.left.title || block.right.title ? 16 : 0;
      const boxH = 12 + titleH + maxLineCount * 13 + 6;
      ensureSpace(boxH + 8);

      const accent = hexToRgb(block.accentHex ?? '#4f46e5');
      const drawCol = (x: number, col: { title?: string }, lines: string[]) => {
        page.drawRectangle({
          x,
          y: cursorY - boxH,
          width: colW,
          height: boxH,
          color: rgb(1, 1, 1),
          borderColor: rgb(0.85, 0.87, 0.9),
          borderWidth: 0.75,
        });
        page.drawRectangle({
          x,
          y: cursorY - boxH,
          width: 2.5,
          height: boxH,
          color: accent,
        });
        let cy = cursorY - 14;
        if (col.title) {
          page.drawText(t(col.title), {
            x: x + 10,
            y: cy,
            size: 9.5,
            font: boldFont,
            color: rgb(0.09, 0.09, 0.11),
          });
          cy -= 15;
        }
        lines.forEach((line) => {
          page.drawText(line, {
            x: x + 10,
            y: cy,
            size: 9,
            font: regularFont,
            color: rgb(0.28, 0.33, 0.41),
          });
          cy -= 13;
        });
      };

      drawCol(margin, block.left, leftLines);
      drawCol(margin + colW + gap, block.right, rightLines);
      cursorY -= boxH + 8;
    }
  }

  // Tüm sayfalara kesin vektör sayfa numarası damgala
  if (showPageNumbers) {
    const pages = doc.getPages();
    const total = pages.length;
    pages.forEach((p, idx) => {
      const label = `Sayfa ${idx + 1} / ${total}`;
      const textWidth = regularFont.widthOfTextAtSize(label, 8);
      p.drawText(label, {
        x: (A4_WIDTH_PT - textWidth) / 2,
        y: margin / 2 + 6,
        size: 8,
        font: regularFont,
        color: rgb(0.39, 0.45, 0.55),
      });
    });
  }

  const pdfBytes = await doc.save();
  return new Blob([pdfBytes as BlobPart], { type: 'application/pdf' });
};
