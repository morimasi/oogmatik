import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  PageFlow,
  createLineSpec,
  createRectSpec,
  createTextSpec,
} from '../layout';

/**
 * Ortak Izgara / Matris Üreticisi.
 *
 * Sudoku, Futoshiki, Kendoku, Kelime Avı, Eşleştirme ızgaraları tek bir resim
 * değil; her hücresi ayrı `Rect` + `Textbox` olan bir katman olarak üretilir.
 * Öğretmen tek bir hücreyi seçip rakamı/harfi değiştirebilir, kutu rengini
 * veya boyutunu oynatabilir.
 */

export interface GridCellInput {
  value: string;
  /** Verili (doldurulmuş) hücre: vurgulu zemin + kalın yazı. */
  given?: boolean;
  /** Öğrencinin dolduracağı, hafif zeminli hücre. */
  blank?: boolean;
}

export interface GridInput {
  rows: number;
  cols: number;
  cells: GridCellInput[];
  caption?: string;
  cellSize?: number;
  /** Hücreler arası boşluk (px). */
  gap?: number;
}

const MAX_CELL = 56;
const MIN_CELL = 16;

export const buildGridSpecs = (flow: PageFlow, grid: GridInput): number => {
  const rows = Math.max(1, Math.min(26, Math.floor(grid.rows)));
  const cols = Math.max(1, Math.min(26, Math.floor(grid.cols)));
  const gap = Math.max(0, grid.gap ?? 2);
  const maxCell = Math.floor((CONTENT_WIDTH - gap * (cols - 1)) / cols);
  const cellSize = Math.max(
    MIN_CELL,
    Math.min(grid.cellSize ?? 44, maxCell, MAX_CELL)
  );
  const boardWidth = cols * cellSize + gap * (cols - 1);
  const boardHeight = rows * cellSize + gap * (rows - 1);
  const captionHeight = grid.caption ? 22 : 0;

  flow.ensure(captionHeight + boardHeight + 16);

  const left = PAGE_MARGIN.left + Math.max(0, Math.round((CONTENT_WIDTH - boardWidth) / 2));
  const captionTop = flow.y;
  const boardTop = captionTop + captionHeight;
  const specs: HybridObjectSpec[] = [];
  const meta = flow.generatorMeta;

  if (grid.caption) {
    specs.push(
      createTextSpec(flow.nextId('grid-caption'), {
        text: grid.caption,
        left,
        top: captionTop,
        width: boardWidth,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
      })
    );
  }

  // Zemin: tek parça levha (baskıda temiz kenar sağlar).
  specs.push(
    createRectSpec(flow.nextId('grid-bg'), {
      left,
      top: boardTop,
      width: boardWidth,
      height: boardHeight,
      fill: PALETTE.paper,
      stroke: PALETTE.ink,
      strokeWidth: 2,
      rx: 8,
      meta,
    })
  );

  const fontSize = Math.max(13, Math.min(Math.round(cellSize * 0.48), 26));
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const cell = grid.cells[row * cols + col];
      const x = left + col * (cellSize + gap);
      const y = boardTop + row * (cellSize + gap);
      const value = cell?.value ?? '';
      const given = cell?.given === true || (!!value && cell?.blank !== true);

      specs.push(
        createRectSpec(flow.nextId('grid-cell'), {
          left: x,
          top: y,
          width: cellSize,
          height: cellSize,
          fill: given && value ? PALETTE.accentSoft : PALETTE.paper,
          stroke: PALETTE.gridLine,
          strokeWidth: 1,
          rx: Math.max(2, Math.round(cellSize * 0.12)),
          meta,
          kind: 'grid-cell',
        })
      );

      if (value) {
        specs.push(
          createTextSpec(flow.nextId('grid-value'), {
            text: value,
            left: x,
            top: y + cellSize / 2 - fontSize * 0.72,
            width: cellSize,
            fontSize,
            bold: given,
            fill: PALETTE.ink,
            align: 'center',
            kind: 'grid-value',
            meta,
          })
        );
      }
    }
  }

  flow.addObjects(specs, captionHeight + boardHeight);
  flow.spacer(16);
  return captionHeight + boardHeight + 16;
};

export interface TableInput {
  headers?: string[];
  rows: string[][];
  caption?: string;
}

/** Basit tablo (eşleştirme, sınıflama, karşılaştırma) — hücre hücre düzenlenir. */
export const buildTableSpecs = (flow: PageFlow, table: TableInput): number => {
  const rows = table.rows.filter((row) => row.some((cell) => `${cell ?? ''}`.trim() !== ''));
  if (!rows.length && !(table.headers ?? []).length) return 0;

  const colCount = Math.max(
    table.headers?.length ?? 0,
    ...rows.map((row) => row.length),
    1
  );
  const gap = 4;
  const cellWidth = Math.floor((CONTENT_WIDTH - gap * (colCount - 1)) / colCount);
  const allRows: string[][] = [];
  if (table.headers?.length) allRows.push(table.headers);
  allRows.push(...rows.map((row) => Array.from({ length: colCount }, (_, i) => row[i] ?? '')));

  const fontSize = 11;
  const rowHeights = allRows.map((row) =>
    Math.max(
      26,
      ...row.map((cell) => Math.ceil(cell.length / Math.max(6, Math.floor(cellWidth / 7))) * 15 + 10)
    )
  );
  const captionHeight = table.caption ? 22 : 0;
  const totalHeight = rowHeights.reduce((sum, h) => sum + h + gap, 0) + captionHeight;

  flow.ensure(Math.min(totalHeight, flow.remaining));

  const meta = flow.generatorMeta;
  const specs: HybridObjectSpec[] = [];
  const left = PAGE_MARGIN.left;
  let top = flow.y;

  if (table.caption) {
    specs.push(
      createTextSpec(flow.nextId('table-caption'), {
        text: table.caption,
        left,
        top,
        width: CONTENT_WIDTH,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
      })
    );
    top += captionHeight;
  }

  allRows.forEach((row, rowIndex) => {
    const rowHeight = rowHeights[rowIndex];
    row.forEach((cell, colIndex) => {
      const x = left + colIndex * (cellWidth + gap);
      const isHeader = !!table.headers?.length && rowIndex === 0;
      specs.push(
        createRectSpec(flow.nextId('table-cell'), {
          left: x,
          top,
          width: cellWidth,
          height: rowHeight,
          fill: isHeader ? PALETTE.accentSoft : PALETTE.paper,
          stroke: PALETTE.gridLine,
          strokeWidth: 1,
          rx: 6,
          meta,
          kind: 'table-cell',
        })
      );
      if (cell) {
        specs.push(
          createTextSpec(flow.nextId('table-text'), {
            text: cell,
            left: x + 6,
            top: top + 6,
            width: cellWidth - 12,
            fontSize,
            bold: isHeader,
            fill: PALETTE.ink,
            kind: 'table-text',
            meta,
          })
        );
      }
    });
    top += rowHeight + gap;
  });

  // Dış çerçeve
  specs.push(
    createLineSpec(flow.nextId('table-frame'), {
      x1: left,
      y1: flow.y + captionHeight,
      x2: left,
      y2: top,
      stroke: PALETTE.line,
      strokeWidth: 1,
      meta,
    })
  );

  flow.addObjects(specs, totalHeight);
  flow.spacer(14);
  return totalHeight + 14;
};
