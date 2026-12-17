import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  PageFlow,
  SERIES_COLORS,
  createPathSpec,
  createRectSpec,
  createTextSpec,
} from '../layout';
import type { WordSearchPuzzle } from '../algorithms/wordSearch';

/**
 * Kelime avı → Fabric spec.
 *
 * Izgara çizgileri tek `Path`, harfler ayrı `Textbox`'tır: öğretmen tek bir
 * harfi büyütüp renklendirebilir. Yerleşimler (cevaplar) spec'e yazılmaz.
 */

export interface WordSearchSpecOptions {
  caption?: string;
  cellSize?: number;
  maxHeight?: number;
  showBank?: boolean;
}

export interface WordSearchSpecResult {
  height: number;
  cellSize: number;
}

export const buildWordSearchSpecs = (
  flow: PageFlow,
  puzzle: WordSearchPuzzle,
  options: WordSearchSpecOptions = {}
): WordSearchSpecResult => {
  const maxHeight = options.maxHeight ?? 560;
  const byWidth = Math.floor(CONTENT_WIDTH / puzzle.cols);
  const byHeight = Math.floor(maxHeight / puzzle.rows);
  const cellSize = Math.max(16, Math.min(options.cellSize ?? 34, byWidth, byHeight));
  const boardWidth = cellSize * puzzle.cols;
  const boardHeight = cellSize * puzzle.rows;
  const captionHeight = options.caption ? 22 : 0;
  const showBank = options.showBank !== false && puzzle.placements.length > 0;
  const bankHeight = showBank ? 34 : 0;

  flow.ensure(captionHeight + boardHeight + bankHeight + 20);
  const left = PAGE_MARGIN.left + Math.max(0, Math.round((CONTENT_WIDTH - boardWidth) / 2));
  const top = flow.y + captionHeight;
  const meta = { ...flow.generatorMeta, sourceField: 'word-search' };
  const specs: HybridObjectSpec[] = [];

  if (options.caption) {
    specs.push(
      createTextSpec(flow.nextId('ws-caption'), {
        text: options.caption,
        left,
        top: flow.y,
        width: boardWidth,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
        kind: 'word-search-caption',
      })
    );
  }

  specs.push(
    createRectSpec(flow.nextId('ws-bg'), {
      left,
      top,
      width: boardWidth,
      height: boardHeight,
      fill: PALETTE.paper,
      stroke: PALETTE.ink,
      strokeWidth: 2,
      rx: 6,
      meta,
      kind: 'word-search-bg',
    })
  );

  // Tek path ızgara çizgileri.
  const lines: string[] = [];
  for (let column = 1; column < puzzle.cols; column += 1) {
    lines.push(`M ${column * cellSize} 0 v ${boardHeight}`);
  }
  for (let row = 1; row < puzzle.rows; row += 1) {
    lines.push(`M 0 ${row * cellSize} h ${boardWidth}`);
  }
  if (lines.length) {
    specs.push(
      createPathSpec(flow.nextId('ws-grid-lines'), {
        path: lines.join(' '),
        left,
        top,
        fill: 'transparent',
        stroke: PALETTE.gridLine,
        strokeWidth: 0.8,
        strokeUniform: true,
        meta,
        kind: 'word-search-grid',
      })
    );
  }

  const fontSize = Math.max(10, Math.round(cellSize * 0.5));
  puzzle.grid.forEach((row, y) => {
    row.forEach((letter, x) => {
      if (!letter) return;
      specs.push(
        createTextSpec(flow.nextId('ws-letter'), {
          text: letter,
          left: left + x * cellSize,
          top: top + y * cellSize + (cellSize - fontSize * 1.2) / 2,
          width: cellSize,
          fontSize,
          bold: true,
          align: 'center',
          fill: PALETTE.ink,
          meta: { ...meta, itemIndex: y * puzzle.cols + x },
          kind: 'word-search-letter',
        })
      );
    });
  });

  flow.addObjects(specs, captionHeight + boardHeight + 10);

  if (showBank) {
    const words = puzzle.placements.map((placement) => placement.word);
    flow.text(words.join('   •   '), {
      fontSize: 11,
      fill: SERIES_COLORS[0],
      bold: true,
      align: 'center',
      gapAfter: 10,
      kind: 'word-search-bank',
    });
  }

  if (puzzle.unplaced.length) {
    flow.text(
      `Yerleşemeyen kelimeler: ${puzzle.unplaced.join(', ')}`,
      { fontSize: 8.5, fill: PALETTE.rose, gapAfter: 8, kind: 'word-search-warning' }
    );
  }

  return { height: captionHeight + boardHeight + bankHeight + 10, cellSize };
};
