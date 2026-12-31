import React from 'react';
import { WorksheetBlock } from '../../types';
import { EditableText } from '../Editable';
import { recursiveSafeText } from '../../utils/textUtils';
import { ImageDisplay } from '../sheets/common';

interface BlockItem {
  category?: string;
  label?: string;
  text?: string;
  [key: string]: unknown;
}

interface BlockContent {
  uppercase?: boolean;
  underline?: boolean;
  text?: string;
  question?: string;
  options?: string[];
  optionColumns?: number | string;
  cells?: unknown[];
  cols?: number | string;
  columns?: number | string;
  items?: BlockItem[];
  data?: unknown[];
  cellShape?: string;
  gap?: number | string;
  borderColor?: string;
  cellBackground?: string;
  headers?: string[];
  rows?: unknown[][];
  zebra?: boolean;
  align?: string;
  headerFill?: boolean;
  fontSize?: number | string;
  cellPadding?: number | string;
  headerColor?: string;
  zebraColor?: string;
  borderWidth?: number | string;
  caption?: string;
  detail?: string;
  title?: string;
  label?: string;
  targetValue?: string | number;
  size?: number | string;
  strokeWidth?: number | string;
  fill?: boolean | string;
  frameColor?: string;
  frameBackground?: string;
  radius?: number | string;
  viewBox?: string;
  color?: string;
  alt?: string;
  paths?: string[];
  blanks?: unknown[];
  categories?: string[];
  leftColumn?: BlockItem[];
  left?: unknown;
  rightColumn?: BlockItem[];
  right?: unknown;
  numbering?: string;
  divider?: string;
  icon?: string;
  clue?: string;
  description?: string;
  position?: string;
  dotCount?: number | string;
  neuroType?: string;
  src?: string;
  base64?: string;
  prompt?: string;
  height?: number | string;
  fit?: string;
  wide?: boolean;
  [key: string]: unknown;
}

// BOLT OPTIMIZATION: Memoize BlockRenderer to prevent unnecessary re-renders of individual blocks
export const BlockRenderer = React.memo(({ block }: { block: WorksheetBlock }) => {
  const content = block.content as BlockContent;
  if (!block.content) return null;

  const blockTextStyle: React.CSSProperties = {
    textAlign: (block.style?.textAlign as React.CSSProperties['textAlign']) || undefined,
    fontWeight: (block.style?.fontWeight as React.CSSProperties['fontWeight']) || undefined,
    fontStyle: block.style?.fontStyle,
    lineHeight: block.style?.lineHeight,
    letterSpacing:
      block.style?.letterSpacing !== undefined ? `${block.style.letterSpacing}px` : undefined,
    textDecoration: block.style?.textDecoration,
    textTransform: block.style?.textTransform,
  };

  const blockStyle = {
    ...blockTextStyle,
    fontSize: block.style?.fontSize ? `${block.style.fontSize}px` : undefined,
    backgroundColor: block.style?.backgroundColor || undefined,
    borderRadius: block.style?.borderRadius ? `${block.style.borderRadius}px` : undefined,
    color: block.style?.color || undefined,
  };

  /**
   * Liste, ızgara ve eşleştirme öğeleri kendi sınıflarında punto/rengi
   * sabitler (text-xs, text-zinc-800 ...). Bu yardımcı, paneldeki tipografi ve
   * renk araçlarını satır içi stil olarak öğelere yazar; böylece araçlar
   * gerçekten etki eder, sınıf ezmez.
   */
  const itemTypography = (extra?: React.CSSProperties): React.CSSProperties => ({
    fontSize: block.style?.fontSize ? `${block.style.fontSize}px` : undefined,
    fontWeight: (block.style?.fontWeight as React.CSSProperties['fontWeight']) || undefined,
    fontStyle: block.style?.fontStyle,
    textDecoration: block.style?.textDecoration,
    textTransform: block.style?.textTransform,
    letterSpacing:
      block.style?.letterSpacing !== undefined ? `${block.style.letterSpacing}px` : undefined,
    lineHeight: block.style?.lineHeight,
    color: block.style?.color || undefined,
    textAlign: (block.style?.textAlign as React.CSSProperties['textAlign']) || undefined,
    ...extra,
  });

  switch (block.type) {
    case 'header': {
      const uppercase = content.uppercase !== false;
      const underline = content.underline !== false;
      return (
        <h2
          className={`block-header font-black ${uppercase ? 'uppercase' : ''} text-center mb-2 print:mb-1 ${
            underline
              ? 'border-b-2 border-[var(--worksheet-border-color,#000)] pb-1.5 print:pb-0.5'
              : ''
          } break-inside-avoid print:break-inside-avoid`}
          style={{
            ...blockStyle,
            fontSize: block.style?.fontSize
              ? `${block.style.fontSize}px`
              : 'calc(var(--worksheet-font-size, 16px) * 1.3)',
            fontFamily: 'var(--worksheet-font-family, Lexend)',
            letterSpacing:
              block.style?.letterSpacing !== undefined
                ? `${block.style.letterSpacing}px`
                : 'var(--worksheet-letter-spacing)',
            wordSpacing: 'var(--worksheet-word-spacing)'
          }}
        >
          <EditableText value={recursiveSafeText(content.text || content)} tag="span" />
        </h2>
      );
    }

    case 'text':
      return (
        <div
          className="block-text mb-2 print:mb-1 break-inside-avoid print:break-inside-avoid"
          style={{
            ...blockStyle,
            fontSize: block.style?.fontSize
              ? `${block.style.fontSize}px`
              : 'var(--worksheet-font-size, 16px)',
            fontFamily: 'var(--worksheet-font-family, Lexend)',
            lineHeight:
              block.style?.lineHeight !== undefined
                ? block.style.lineHeight
                : 'var(--worksheet-line-height, 1.45)',
            letterSpacing:
              block.style?.letterSpacing !== undefined
                ? `${block.style.letterSpacing}px`
                : 'var(--worksheet-letter-spacing)',
            wordSpacing: 'var(--worksheet-word-spacing)',
            marginBottom:
              block.style?.paragraphSpacing !== undefined
                ? `${block.style.paragraphSpacing}px`
                : 'var(--worksheet-paragraph-spacing, 10px)'
          }}
        >
          <EditableText value={recursiveSafeText(content.text || content)} tag="div" />
        </div>
      );

    case 'question': {
      const options: unknown[] = Array.isArray(content.options) ? content.options : [];
      return (
        <div
          className="block-question p-3 print:p-2 bg-white border border-zinc-200 rounded-xl mb-2 print:mb-1 break-inside-avoid print:break-inside-avoid shadow-xs"
          style={{
            ...blockStyle,
            fontSize: block.style?.fontSize
              ? `${block.style.fontSize}px`
              : 'var(--worksheet-font-size, 15px)',
            fontFamily: 'var(--worksheet-font-family, Lexend)',
            lineHeight:
              block.style?.lineHeight !== undefined
                ? block.style.lineHeight
                : 'var(--worksheet-line-height, 1.45)',
            letterSpacing:
              block.style?.letterSpacing !== undefined
                ? `${block.style.letterSpacing}px`
                : 'var(--worksheet-letter-spacing)',
            marginBottom:
              block.style?.paragraphSpacing !== undefined
                ? `${block.style.paragraphSpacing}px`
                : undefined,
          }}
        >
          <div className="font-bold mb-2 text-sm">
            <EditableText value={recursiveSafeText(content.text || content.question || '')} tag="p" />
          </div>
          {options.length > 0 && (
            <div
              className={`grid gap-1.5 ${
                Number(content.optionColumns) === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {options.map((opt: unknown, oIdx: number) => (
                <div
                  key={oIdx}
                  className="flex items-center gap-2 p-1.5 rounded-lg border border-zinc-200 bg-zinc-50/70"
                >
                  <span className="w-5 h-5 rounded border border-zinc-400 bg-white flex items-center justify-center font-black text-[11px] shrink-0">
                    {String.fromCharCode(65 + oIdx)}
                  </span>
                  <span className="font-semibold text-xs">
                    <EditableText value={recursiveSafeText(opt)} tag="span" />
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    case 'grid': {
      const cells: unknown[] = content.cells || content.items || content.data || [];
      const cols = Math.max(Number(content.cols || content.columns) || 4, 1);
      const colWidth = `calc(${100 / cols}% - ${(cols - 1) * 0.5 / cols}rem)`;
      const cellShape = content.cellShape === 'circle' ? '50%' : content.cellShape === 'soft' ? '12px' : '6px';
      const gridGap = Number(content.gap) > 0 ? `${Number(content.gap)}px` : undefined;
      return (
        <div
          className="block-svg-shape flex justify-center mb-2 print:mb-1 break-inside-avoid print:break-inside-avoid"
          style={blockStyle}
        >
          <div
            className="block-grid-container flex flex-wrap border-2 border-black p-2.5 print:p-1.5 bg-zinc-50 rounded-xl justify-center"
            style={{
              gap: gridGap,
              borderColor: content.borderColor || undefined,
            }}
          >
            {cells.map((cell, i: number) => (
              <div
                key={i}
                className="block-grid-cell border border-zinc-300 bg-white rounded-md flex items-center justify-center font-black text-base"
                style={{
                  width: colWidth,
                  aspectRatio: '1 / 1',
                  maxWidth: '4.5rem',
                  minWidth: '2rem',
                  borderRadius: cellShape,
                  borderColor: content.borderColor || undefined,
                  backgroundColor: content.cellBackground || undefined,
                  fontSize: block.style?.fontSize ? `${block.style.fontSize}px` : undefined,
                  fontWeight: block.style?.fontWeight as React.CSSProperties['fontWeight'],
                  fontStyle: block.style?.fontStyle,
                  textDecoration: block.style?.textDecoration,
                }}
              >
                <EditableText value={recursiveSafeText(cell)} tag="span" />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'table': {
      const headers: string[] = content.headers || (Array.isArray(content.columns) ? (content.columns as string[]) : []);
      const rows: unknown[][] = (content.rows || content.data || content.items || []) as unknown[][];
      const zebra = content.zebra === true;
      const alignClass =
        content.align === 'left'
          ? 'text-left'
          : content.align === 'right'
            ? 'text-right'
            : 'text-center';
      const headerFill = content.headerFill !== false;
      const cellFontSize =
        Number(content.fontSize) > 0
          ? Number(content.fontSize)
          : block.style?.fontSize
            ? Number(block.style.fontSize)
            : undefined;
      const cellPadding = Number(content.cellPadding) >= 0 ? Number(content.cellPadding) : undefined;
      const headerColor =
        typeof content.headerColor === 'string' && content.headerColor ? content.headerColor : undefined;
      const zebraColor =
        typeof content.zebraColor === 'string' && content.zebraColor ? content.zebraColor : undefined;
      // Hücre sınıfları (text-xs, font-black) satır içi stili ezdiği için punto,
      // ağırlık ve dolgu doğrudan hücrelere yazılır; araçlar gerçekten etki eder.
      const cellTextStyle: React.CSSProperties = {
        fontSize: cellFontSize ? `${cellFontSize}px` : undefined,
        fontWeight: block.style?.fontWeight as React.CSSProperties['fontWeight'],
        fontStyle: block.style?.fontStyle,
        lineHeight: block.style?.lineHeight,
        padding: cellPadding !== undefined ? `${cellPadding}px` : undefined,
      };
      return (
        <div className="block-table-wrapper mb-2 print:mb-1 break-inside-avoid print:break-inside-avoid">
          <div
            className="block-table-container overflow-hidden border-2 border-black rounded-xl bg-white mx-auto max-w-full shadow-xs"
            style={{
              ...blockStyle,
              ...(Number(content.borderWidth) >= 0 && content.borderWidth !== undefined
                ? { borderWidth: `${Number(content.borderWidth)}px` }
                : {}),
              ...(content.borderColor ? { borderColor: content.borderColor } : {}),
            }}
          >
            <table className="w-full border-collapse">
              {headers.length > 0 && (
                <thead
                  className={headerFill ? 'bg-zinc-100' : ''}
                  style={headerColor ? { backgroundColor: headerColor } : undefined}
                >
                  <tr>
                    {headers.map((h: string, i: number) => (
                      <th
                        key={i}
                        style={cellTextStyle}
                        className={`p-2 text-[9px] font-black uppercase border-r border-black last:border-0 ${alignClass}`}
                      >
                        {recursiveSafeText(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {rows.map((row, i: number) => (
                  <tr
                    key={i}
                    className={`border-t border-zinc-200 ${zebra && i % 2 === 1 ? 'bg-zinc-50' : ''}`}
                    style={
                      zebra && zebraColor && i % 2 === 1 ? { backgroundColor: zebraColor } : undefined
                    }
                  >
                    {(Array.isArray(row) ? row : Object.values(row)).map((cell, j) => (
                      <td
                        key={j}
                        style={cellTextStyle}
                        className={`p-1.5 font-bold text-xs border-r border-zinc-100 last:border-0 ${alignClass}`}
                      >
                        <EditableText value={recursiveSafeText(cell)} tag="span" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {typeof content.caption === 'string' && content.caption.trim().length > 0 && (
            <p className="mt-1 text-center text-[9px] font-bold italic text-zinc-500">
              {content.caption}
            </p>
          )}
        </div>
      );
    }

    case 'logic_card':
      return (
        <div
          className="block-logic-card p-5 print:p-2 border-[3px] border-zinc-900 rounded-[2.5rem] bg-white shadow-sm flex flex-col gap-3 print:gap-1 mb-3 print:mb-1 break-inside-avoid print:break-inside-avoid"
          style={blockStyle}
        >
          <div
            className="logic-text-box bg-zinc-900 text-white p-3 rounded-2xl text-center text-sm font-bold italic mb-1"
            style={{
              fontSize: block.style?.fontSize ? `${block.style.fontSize}px` : undefined,
              fontWeight: (block.style?.fontWeight as React.CSSProperties['fontWeight']) ?? undefined,
              fontStyle: block.style?.fontStyle ?? 'italic',
              lineHeight: block.style?.lineHeight,
            }}
          >
            <EditableText value={recursiveSafeText(content.text)} tag="p" />
          </div>
          {typeof content.detail === 'string' && content.detail.trim().length > 0 && (
            <p
              className="px-1 text-center text-[11px] font-semibold leading-snug text-zinc-600"
              style={{
                fontSize: block.style?.fontSize ? `${block.style.fontSize}px` : undefined,
                lineHeight: block.style?.lineHeight,
              }}
            >
              {content.detail}
            </p>
          )}
          {content.data && (
            <div className="flex justify-center gap-3">
              {content.data.map((box, bIdx: number) => (
                <div
                  key={bIdx}
                  className="border-2 border-zinc-800 p-2 rounded-xl bg-zinc-50 flex flex-wrap justify-center gap-1 min-w-[60px]"
                >
                  {(box as string[]).map((num, nIdx) => (
                    <span key={nIdx} className="font-mono font-black text-base">
                      {num}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-around pt-2 border-t-2 border-dashed border-zinc-100">
            {(content.options || []).map((opt: string, oIdx: number) => (
              <div key={oIdx} className="flex flex-col items-center gap-1">
                <div className="logic-option-btn w-9 h-9 rounded-xl border-2 border-zinc-200 flex items-center justify-center font-black text-sm">
                  {opt}
                </div>
                <span className="text-[8px] font-black text-zinc-300 uppercase">
                  {String.fromCharCode(65 + oIdx)}
                </span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'footer_validation':
      return (
        <div className="block-footer-val mt-2 print:mt-1 p-3.5 print:p-2 bg-zinc-900 text-white rounded-2xl border-2 border-zinc-700 shadow-sm flex flex-row items-center justify-between gap-3 break-inside-avoid print:break-inside-avoid">
          <div className="flex-1">
            <h4
              className="text-sm font-black tracking-tight uppercase"
              style={itemTypography()}
            >
              {typeof content.title === 'string' && content.title.trim()
                ? content.title
                : 'KONTROL VE DOĞRULAMA'}
            </h4>
            <p
              className="text-[10px] text-zinc-400 font-medium leading-tight italic"
              style={itemTypography({ fontStyle: block.style?.fontStyle ?? 'italic' })}
            >
              <EditableText value={recursiveSafeText(content.text || content.label || 'Çalışmanı tamamladıktan sonra doğrula.')} tag="span" />
            </p>
          </div>
          {content.targetValue && (
            <div className="flex items-center gap-3 bg-white/10 px-3 py-1.5 rounded-xl border border-white/20">
              <div className="text-center">
                <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest block">
                  HEDEF
                </span>
                <div className="target-value text-xl font-black text-amber-400 font-mono leading-none">
                  {content.targetValue}
                </div>
              </div>
              <div className="w-px h-6 bg-white/20"></div>
              <div className="text-center">
                <span className="text-[8px] font-black text-zinc-400 uppercase tracking-widest block">
                  CEVABIM
                </span>
                <div className="w-12 h-5 border-b-2 border-dashed border-zinc-400"></div>
              </div>
            </div>
          )}
          {content.options && Array.isArray(content.options) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {content.options.map((opt: string, i: number) => (
                <span key={i} className="px-2 py-0.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs cursor-pointer border border-white/10">
                  {opt}
                </span>
              ))}
            </div>
          )}
        </div>
      );

    case 'svg_shape': {
      const shapeSize = Number(content.size) > 0 ? `${Number(content.size)}px` : '8rem';
      const strokeWidth = Number(content.strokeWidth) > 0 ? Number(content.strokeWidth) : 3;
      const filled = content.fill === true || content.fill === 'solid';
      // Stil panelindeki hizalama sembol kutusunu da taşır.
      const shapeJustify =
        block.style?.textAlign === 'left'
          ? 'justify-start'
          : block.style?.textAlign === 'right'
            ? 'justify-end'
            : 'justify-center';
      return (
        <div className={`block-svg-shape flex ${shapeJustify} mb-4 break-inside-avoid print:break-inside-avoid`}>
          <div
            className="svg-container p-2 border-2 rounded-2xl bg-white shadow-sm"
            style={{
              width: shapeSize,
              height: shapeSize,
              borderColor: content.frameColor || '#f4f4f5',
              backgroundColor: content.frameBackground || undefined,
              borderRadius: Number(content.radius) >= 0 ? `${Number(content.radius)}px` : undefined,
            }}
          >
            <svg
              viewBox={content.viewBox || '0 0 100 100'}
              className="w-full h-full"
              style={{ color: content.color || '#111827' }}
              role="img"
              aria-label={content.alt || 'Şekil'}
            >
              {(content.paths || []).map((p: string, i: number) => (
                <path
                  key={i}
                  d={p}
                  fill={filled ? 'currentColor' : 'none'}
                  stroke={filled ? 'none' : 'currentColor'}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </svg>
          </div>
        </div>
      );
    }

    case 'cloze_test': {
      const rawText = recursiveSafeText(content.text || content);
      const parts = rawText.split(/(\[.*?\])/g);
      return (
        <div
          className="block-cloze p-3 print:p-2 bg-zinc-50 border border-dashed border-zinc-300 rounded-xl mb-2 print:mb-1 relative break-inside-avoid print:break-inside-avoid"
          style={{
            ...blockStyle,
            lineHeight: block.style?.lineHeight !== undefined ? block.style.lineHeight : 2.0,
            fontSize: block.style?.fontSize
              ? `${block.style.fontSize}px`
              : 'var(--worksheet-font-size, 15px)',
            marginBottom:
              block.style?.paragraphSpacing !== undefined
                ? `${block.style.paragraphSpacing}px`
                : undefined,
          }}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 bg-zinc-900 text-white text-[8px] font-black uppercase tracking-widest rounded-full">
              <i className="fa-solid fa-pen-nib mr-1"></i>Boşluk Doldur
            </span>
            {content.blanks && (
              <span className="text-[8px] text-zinc-400 font-bold">
                {content.blanks.length} boşluk
              </span>
            )}
          </div>
          <div className="font-dyslexic text-zinc-800" style={{ lineHeight: '2.0' }}>
            {parts.map((part: string, i: number) =>
              part.startsWith('[') && part.endsWith(']') ? (
                <span key={i} className="inline-flex flex-col items-center mx-1 align-bottom">
                  <span className="cloze-blank inline-block min-w-[70px] border-b-[2px] border-zinc-700 text-transparent select-none text-xs leading-none pb-0.5">
                    {part.slice(1, -1)}
                  </span>
                  <span className="cloze-label text-[6px] text-zinc-300 font-bold tracking-widest">
                    YAZ
                  </span>
                </span>
              ) : (
                <EditableText key={i} value={part} tag="span" />
              )
            )}
          </div>
        </div>
      );
    }

    case 'categorical_sorting': {
      const cats: string[] = content.categories || [];
      const items: BlockItem[] = content.items || [];
      const unassigned = items.filter((it) => !it.category);
      const colCount = Math.min(cats.length || 2, 4);
      return (
        <div className="block-categorical mb-4 break-inside-avoid print:break-inside-avoid">
          {unassigned.length > 0 && (
            <div className="block-cat-bank mb-3 p-3 bg-white border-2 border-zinc-100 rounded-xl">
              <p className="text-[8px] font-black text-zinc-400 uppercase tracking-widest mb-2">
                Sırala →
              </p>
              <div className="flex flex-wrap gap-1.5">
                {unassigned.map((item, j: number) => (
                  <span
                    key={j}
                    className="block-cat-item px-2 py-1 bg-zinc-100 border border-zinc-200 rounded-lg text-xs font-black text-zinc-700"
                    style={itemTypography()}
                  >
                    {recursiveSafeText(item.label || item)}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${colCount}, 1fr)` }}>
            {cats.map((cat: string, i: number) => {
              const catItems = items.filter((item) => item.category === cat);
              return (
                <div key={i} className="flex flex-col gap-1.5">
                  <div className="block-cat-header bg-zinc-900 text-white p-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest text-center">
                    {cat}
                  </div>
                  <div className="block-cat-body flex-1 min-h-[80px] border-2 border-zinc-200 border-dashed rounded-xl p-2 flex flex-col gap-1 bg-white/50">
                    {catItems.map((item, j: number) => (
                      <div
                        key={j}
                        className="block-cat-item px-2 py-1 bg-white border border-zinc-200 rounded-lg text-xs font-bold flex items-center gap-1.5"
                        style={itemTypography()}
                      >
                        <div className="w-1 h-1 rounded-full bg-zinc-300 flex-shrink-0"></div>
                        {recursiveSafeText(item.label || item)}
                      </div>
                    ))}
                    {catItems.length === 0 && (
                      <div className="flex-1 flex items-center justify-center">
                        <p className="text-[8px] text-zinc-300 font-bold">Boş Bırak</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    case 'match_columns': {
      const CIRCLED = [
        '\u2460',
        '\u2461',
        '\u2462',
        '\u2463',
        '\u2464',
        '\u2465',
        '\u2466',
        '\u2467',
        '\u2468',
        '\u2469',
      ];
      const leftItems: BlockItem[] = content.leftColumn || (Array.isArray(content.left) ? (content.left as BlockItem[]) : []);
      const rightItems: BlockItem[] = content.rightColumn || (Array.isArray(content.right) ? (content.right as BlockItem[]) : []);
      return (
        <div className="block-match mb-2 print:mb-1 break-inside-avoid print:break-inside-avoid p-3 print:p-2 bg-white border border-zinc-200 rounded-xl shadow-xs">
          <div className="flex gap-2.5">
            <div className="flex-1 flex flex-col gap-1.5">
              <p className="block-match-label text-[8px] font-black text-zinc-400 uppercase tracking-widest mb-1 text-center">
                Kavram
              </p>
              {leftItems.map((item, i: number) => (
                <div
                  key={i}
                  className="block-match-item flex items-center gap-2 p-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-bold"
                  style={itemTypography()}
                >
                  <span className="block-match-circled text-indigo-500 font-black flex-shrink-0">
                    {CIRCLED[i] || i + 1}
                  </span>
                  <span className="flex-1">{recursiveSafeText(item.text || item)}</span>
                  <div className="w-2.5 h-2.5 rounded-full border-2 border-zinc-400 bg-white flex-shrink-0"></div>
                </div>
              ))}
            </div>
            <div className="flex flex-col items-center w-6 pt-6">
              {leftItems.map((_, i: number) => (
                <div key={i} className="flex-1 flex items-center">
                  <div className="w-5 border-t border-dashed border-zinc-200"></div>
                </div>
              ))}
            </div>
            <div className="flex-1 flex flex-col gap-1.5">
              <p className="block-match-label text-[8px] font-black text-zinc-400 uppercase tracking-widest mb-1 text-center">
                Eşleşim
              </p>
              {rightItems.map((item, i: number) => (
                <div
                  key={i}
                  className="block-match-item flex items-center gap-2 p-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-bold"
                  style={itemTypography()}
                >
                  <div className="w-2.5 h-2.5 rounded-full border-2 border-zinc-400 bg-white flex-shrink-0"></div>
                  <span className="flex-1">{recursiveSafeText(item.text || item)}</span>
                  <span className="w-5 border-b border-zinc-400 inline-block flex-shrink-0"></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case 'dual_column': {
      const readSide = (key: 'left' | 'right') => {
        const raw = content[key];
        const obj =
          raw && typeof raw === 'object' && !Array.isArray(raw)
            ? (raw as Record<string, unknown>)
            : null;
        const grid = obj && Array.isArray(obj.grid) ? (obj.grid as unknown[][]) : undefined;
        const items = obj
          ? Array.isArray(obj.items)
            ? obj.items
            : []
          : Array.isArray(raw)
            ? raw
            : raw === undefined || raw === null
              ? []
              : [raw];
        return { title: obj ? recursiveSafeText(obj.title ?? '') : '', items, grid };
      };
      const left = readSide('left');
      const right = readSide('right');
      const columns = Math.max(1, Math.min(Number(content.columns) || 4, 10));
      const gap = Number(content.gap) >= 0 ? Number(content.gap) : 8;
      const numbering =
        content.numbering === 'letter' ? 'letter' : content.numbering === 'none' ? 'none' : 'number';
      const divider =
        content.divider === 'none' ? 'none' : content.divider === 'solid' ? 'solid' : 'dashed';
      const mark = (index: number) =>
        numbering === 'letter' ? String.fromCharCode(65 + index) : String(index + 1);
      const renderSide = (side: ReturnType<typeof readSide>, sideKey: 'left' | 'right') => (
        <div className="flex-1 min-w-0">
          {side.title && (
            <p className="mb-1 text-[9px] font-black uppercase tracking-widest text-zinc-500">
              {side.title}
            </p>
          )}
          {side.grid ? (
            <div
              className="grid"
              style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: `${gap}px` }}
            >
              {side.grid.map((row, rowIndex) =>
                (Array.isArray(row) ? row : [row]).map((cell, cellIndex) => (
                  <div
                    key={`${sideKey}-${rowIndex}-${cellIndex}`}
                    className="flex aspect-square items-center justify-center rounded-md border border-zinc-400 bg-white text-[11px] font-black text-zinc-800"
                    style={itemTypography({ textAlign: 'center' })}
                  >
                    {recursiveSafeText(cell)}
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="flex flex-col" style={{ gap: `${gap}px` }}>
              {side.items.map((item, index) => (
                <div
                  key={`${sideKey}-${index}`}
                  className="flex items-start gap-2 text-xs font-bold text-zinc-800"
                  style={itemTypography()}
                >
                  {numbering !== 'none' && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-zinc-400 text-[9px] font-black">
                      {mark(index)}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    {recursiveSafeText(
                      item && typeof item === 'object'
                        ? (item as Record<string, unknown>).text
                        : item
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
      return (
        <div
          className="block-dual-column mb-3 print:mb-2 break-inside-avoid print:break-inside-avoid"
          style={{
            ...blockStyle,
            textAlign:
              content.align === 'center' || content.align === 'right' || content.align === 'left'
                ? content.align
                : blockStyle.textAlign,
          }}
        >
          <div className="flex items-stretch gap-4">
            {renderSide(left, 'left')}
            {divider !== 'none' && (
              <div
                aria-hidden="true"
                className={`w-px shrink-0 ${
                  divider === 'solid' ? 'bg-zinc-300' : 'border-l border-dashed border-zinc-300'
                }`}
              />
            )}
            {renderSide(right, 'right')}
          </div>
        </div>
      );
    }

    case 'visual_clue_card':
      return (
        <div
          className="block-clue-card p-4 bg-gradient-to-br from-indigo-50 to-white border-2 border-indigo-100 rounded-[1.5rem] mb-3 flex items-start gap-3 border-l-4 border-l-indigo-500 break-inside-avoid print:break-inside-avoid"
          style={blockStyle}
        >
          <div className="clue-icon w-10 h-10 bg-indigo-500 text-white rounded-xl flex items-center justify-center text-base shadow-sm flex-shrink-0">
            <i className={`fa-solid ${content.icon || 'fa-lightbulb'}`}></i>
          </div>
          <div className="flex-1 min-w-0">
            <h5 className="text-[9px] font-black text-indigo-500 uppercase tracking-[0.15em] mb-0.5">
              {content?.title || 'KLİNİK İPUCU'}
            </h5>
            <p
              className="text-xs font-bold text-zinc-700 leading-snug italic"
              style={itemTypography({ fontStyle: block.style?.fontStyle ?? 'italic' })}
            >
              {content.clue || content.description}
            </p>
          </div>
        </div>
      );

    case 'neuro_marker': {
      const position =
        content.position === 'center' ? 'center' : content.position === 'right' ? 'right' : 'left';
      const dotCount = Math.max(3, Math.min(Number(content.dotCount) || 5, 9));
      const dots = Array.from({ length: dotCount });
      // Odak modunda da nokta sayısı araca bağlıdır (iki yana eşit dağılır).
      const focusDots = Math.max(1, Math.min(4, Math.round(dotCount / 2)));
      const label = recursiveSafeText(content.label || '');
      return (
        <div
          className={`block-neuro my-2 flex flex-col gap-1 ${
            position === 'center'
              ? 'items-center'
              : position === 'right'
                ? 'items-end'
                : 'items-start'
          }`}
        >
          {content.neuroType === 'tracking' && (
            <div className="flex gap-1.5 items-center opacity-30">
              {dots.map((_dot, i) => (
                <div key={i} className="neuro-dot w-2 h-2 rounded-full bg-zinc-900"></div>
              ))}
              <i className="fa-solid fa-eye text-[9px]"></i>
              {dots.map((_dot, i) => (
                <div key={i} className="neuro-dot w-2 h-2 rounded-full bg-zinc-900"></div>
              ))}
            </div>
          )}
          {content.neuroType === 'saccadic' && (
            <div className="w-full flex justify-between px-6 relative h-10 items-center">
              <div className="absolute inset-x-6 h-0.5 bg-zinc-100 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-zinc-200"></div>
              <div className="w-7 h-10 border-2 border-zinc-900 rounded-full flex items-center justify-center bg-white z-10 shadow-sm relative">
                <div className="w-2.5 h-2.5 bg-zinc-900 rounded-full"></div>
                <div className="absolute -bottom-5 text-[6px] font-black text-zinc-400 uppercase">
                  BAŞLA
                </div>
              </div>
              <div className="w-10 h-5 border-2 border-zinc-300 rounded-lg bg-zinc-50 z-10"></div>
              <div className="w-7 h-10 border-2 border-zinc-900 rounded-full flex items-center justify-center bg-white z-10 shadow-sm relative">
                <div className="w-3.5 h-3.5 border-2 border-zinc-900 rounded-full flex items-center justify-center">
                  <div className="w-1 h-1 bg-zinc-900 rounded-full"></div>
                </div>
                <div className="absolute -bottom-5 text-[6px] font-black text-zinc-400 uppercase">
                  BİTİR
                </div>
              </div>
            </div>
          )}
          {content.neuroType === 'focus' && (
            <div className="flex gap-3 items-center">
              {Array.from({ length: focusDots }).map((_dot, i) => (
                <div
                  key={`focus-left-${i}`}
                  className="neuro-dot w-3 h-3 rounded-full border-2 border-zinc-900"
                  style={{ opacity: 0.1 * ((i + 1) * 3) }}
                ></div>
              ))}
              <div className="w-4 h-4 rounded-full bg-zinc-900 opacity-70"></div>
              {Array.from({ length: focusDots }).map((_dot, i) => (
                <div
                  key={`focus-right-${i}`}
                  className="neuro-dot w-3 h-3 rounded-full border-2 border-zinc-900"
                  style={{ opacity: 0.1 * ((focusDots - i) * 3) }}
                ></div>
              ))}
            </div>
          )}
          {label && (
            <p className="text-[8px] font-black uppercase tracking-[0.15em] text-zinc-400">
              {label}
            </p>
          )}
        </div>
      );
    }

    case 'image': {
      const source =
        typeof content.src === 'string' && content.src.trim()
          ? content.src
          : typeof content.base64 === 'string' && content.base64.trim()
            ? content.base64
            : undefined;
      const height = Number(content.height) > 0 ? `${Number(content.height)}px` : '192px';
      const fit = content.fit === 'contain' ? 'object-contain' : 'object-cover';
      const radius = Number(content.radius) >= 0 ? `${Number(content.radius)}px` : '2rem';
      const borderWidth = Number(content.borderWidth) >= 0 ? Number(content.borderWidth) : 4;
      // Hizalama: içerik ayarı yoksa Stil panelindeki hizalama geçerlidir.
      // (Önceden yalnızca content.align okunuyordu; panelden seçim etkisizdi.)
      const alignSource =
        typeof content.align === 'string' && content.align
          ? content.align
          : block.style?.textAlign;
      const align =
        alignSource === 'left' ? 'justify-start' : alignSource === 'right' ? 'justify-end' : 'justify-center';
      const width = content.wide === false ? 'min(420px, 100%)' : '100%';
      return (
        <figure
          className={`block-image mb-4 break-inside-avoid print:break-inside-avoid flex flex-col items-center`}
          style={blockStyle}
        >
          <div className={`flex w-full ${align}`}>
            <div
              className="overflow-hidden bg-zinc-50 shadow-md"
              style={{
                width,
                height,
                borderRadius: radius,
                borderWidth: `${borderWidth}px`,
                borderStyle: 'solid',
                borderColor: content.borderColor || '#ffffff',
              }}
            >
              <ImageDisplay
                prompt={content.prompt}
                base64={source}
                description={typeof content.alt === 'string' && content.alt ? content.alt : 'image'}
                className={`w-full h-full ${fit}`}
              />
            </div>
          </div>
          {typeof content.caption === 'string' && content.caption.trim().length > 0 && (
            <figcaption className="mt-1.5 text-center text-[9px] font-bold text-zinc-500">
              {content.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    default:
      return (
        <div className="p-4 border-2 border-amber-100 bg-amber-50 rounded-2xl text-[9px] font-mono text-amber-700 opacity-50">
          [Bilinmeyen Blok: {block.type}] - Veri: {JSON.stringify(content).slice(0, 50)}...
        </div>
      );
  }
});