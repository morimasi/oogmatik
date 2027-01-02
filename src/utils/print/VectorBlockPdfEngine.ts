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
    .replace(/•/g, '-')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");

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
        let bx = margin;
        const badgeText = block.badges.map((b) => t(b)).join('  |  ');
        page.drawText(badgeText, {
          x: bx,
          y: cursorY - 8,
          size: 8,
          font: boldFont,
          color: rgb(0.31, 0.27, 0.9),
        });
        bx += 10;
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
          page.drawText(t(header), {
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
          page.drawText(t(cell), {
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
