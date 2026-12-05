import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  PageFlow,
  createRectSpec,
  createTextSpec,
} from '../layout';
import type { CrosswordPuzzle } from '../algorithms/crossword';

/**
 * Çengel bulmaca → Fabric spec.
 *
 * Yalnız dolu hücreler çizilir; **çözüm harfleri basılmaz** (öğrenci bulacak).
 * Numaralar ve ipuçları basılır; cevaplar `answerKey`'e gider.
 */

export interface CrosswordSpecOptions {
  caption?: string;
  cellSize?: number;
  maxHeight?: number;
}

export interface CrosswordSpecResult {
  height: number;
  cellSize: number;
}

export const buildCrosswordSpecs = (
  flow: PageFlow,
  puzzle: CrosswordPuzzle,
  options: CrosswordSpecOptions = {}
): CrosswordSpecResult => {
  const maxHeight = options.maxHeight ?? 420;
  const byWidth = Math.floor(CONTENT_WIDTH / puzzle.cols);
  const byHeight = Math.floor(maxHeight / puzzle.rows);
  const cellSize = Math.max(14, Math.min(options.cellSize ?? 34, byWidth, byHeight));
  const boardWidth = cellSize * puzzle.cols;
  const boardHeight = cellSize * puzzle.rows;
  const captionHeight = options.caption ? 22 : 0;

  flow.ensure(captionHeight + boardHeight + 24);
  const left = PAGE_MARGIN.left + Math.max(0, Math.round((CONTENT_WIDTH - boardWidth) / 2));
  const top = flow.y + captionHeight;
  const meta = { ...flow.generatorMeta, sourceField: 'crossword' };
  const specs: HybridObjectSpec[] = [];

  if (options.caption) {
    specs.push(
      createTextSpec(flow.nextId('cw-caption'), {
        text: options.caption,
        left,
        top: flow.y,
        width: boardWidth,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
        kind: 'crossword-caption',
      })
    );
  }

  puzzle.cells.forEach((cell) => {
    const cellLeft = left + cell.x * cellSize;
    const cellTop = top + cell.y * cellSize;
    specs.push(
      createRectSpec(flow.nextId('cw-cell'), {
        left: cellLeft,
        top: cellTop,
        width: cellSize,
        height: cellSize,
        fill: PALETTE.paper,
        stroke: PALETTE.ink,
        strokeWidth: 1.5,
        rx: 2,
        meta,
        kind: 'crossword-cell',
      })
    );
    if (cell.number !== undefined) {
      specs.push(
        createTextSpec(flow.nextId('cw-number'), {
          text: String(cell.number),
          left: cellLeft + 2,
          top: cellTop + 1,
          width: Math.max(10, cellSize * 0.5),
          fontSize: Math.max(6, Math.round(cellSize * 0.3)),
          fill: PALETTE.muted,
          meta,
          kind: 'crossword-number',
        })
      );
    }
  });

  flow.addObjects(specs, captionHeight + boardHeight + 14);

  const sorted = [...puzzle.placements].sort((a, b) => a.number - b.number);
  const across = sorted.filter((placement) => placement.orientation === 'across');
  const down = sorted.filter((placement) => placement.orientation === 'down');

  if (across.length || down.length) {
    // Tek akış: soldan sağa ipuçları birinci sütunu, aşağı ipuçları taşarsa
    // ikinci sütunu doldurur. İki ayrı `columns` çağrısı her listeyi yeni
    // sayfaya atardı.
    flow.columns({ columns: 2, gap: 20 }, (column) => {
      if (across.length) {
        column.text('Soldan Sağa', { fontSize: 10.5, bold: true, fill: PALETTE.accent, gapAfter: 4, kind: 'crossword-heading' });
        across.forEach((placement) => {
          column.text(
            `${placement.number}. ${placement.clue ?? 'İpucu yok'} (${placement.answer.length} harf)`,
            { fontSize: 9.5, lineHeight: 1.4, gapAfter: 3, kind: 'crossword-clue' }
          );
        });
      }
      if (down.length) {
        column.text('Yukarıdan Aşağıya', {
          fontSize: 10.5,
          bold: true,
          fill: PALETTE.teal,
          gapAfter: 4,
          kind: 'crossword-heading',
        });
        down.forEach((placement) => {
          column.text(
            `${placement.number}. ${placement.clue ?? 'İpucu yok'} (${placement.answer.length} harf)`,
            { fontSize: 9.5, lineHeight: 1.4, gapAfter: 3, kind: 'crossword-clue' }
          );
        });
      }
    });
  }

  if (puzzle.unplaced.length) {
    flow.text(
      `Yerleşemeyen cevaplar: ${puzzle.unplaced.join(', ')}`,
      { fontSize: 8.5, fill: PALETTE.rose, gapAfter: 6, kind: 'crossword-warning' }
    );
  }

  return { height: captionHeight + boardHeight + 14, cellSize };
};
