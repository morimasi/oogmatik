import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  PageFlow,
  createCircleSpec,
  createPathSpec,
  createRectSpec,
  createTextSpec,
} from '../layout';
import type { MazeGrid } from '../algorithms/maze';

/**
 * Labirent → Fabric spec.
 *
 * Duvarlar hücre hücre `Rect` olarak değil, **tek bir `Path`** içinde yatay
 * koşular hâlinde üretilir: 31×31 labirentte ~900 nesne yerine 2 nesne olur.
 * Öğretmen yine de duvar rengini/kalınlığını tek seçimle değiştirebilir.
 *
 * Çözüm yolu burada **çizilmez**; `answerKey`'e gider (öğrenci nüshasına
 * cevap sızmaz).
 */

export interface MazeSpecOptions {
  cellSize?: number;
  caption?: string;
  maxHeight?: number;
  wallColor?: string;
  wallThickness?: number;
}

export interface MazeSpecResult {
  height: number;
  width: number;
  cellSize: number;
}

const round = (value: number): number => Math.round(value * 100) / 100;

/** Duvar hücrelerini yatay koşulara birleştirip tek `path d` üretir. */
export const mazeWallPath = (maze: MazeGrid, cellSize: number, inset = 0.4): string => {
  const parts: string[] = [];
  maze.cells.forEach((row, y) => {
    let start = -1;
    for (let x = 0; x <= row.length; x += 1) {
      const isWall = x < row.length && row[x] === 1;
      if (isWall && start < 0) {
        start = x;
        continue;
      }
      if (!isWall && start >= 0) {
        const runWidth = (x - start) * cellSize - inset * 2;
        const runHeight = cellSize - inset * 2;
        if (runWidth > 0 && runHeight > 0) {
          parts.push(
            `M ${round(start * cellSize + inset)} ${round(y * cellSize + inset)} ` +
              `h ${round(runWidth)} v ${round(runHeight)} h ${round(-runWidth)} Z`
          );
        }
        start = -1;
      }
    }
  });
  return parts.join(' ');
};

export const buildMazeSpecs = (
  flow: PageFlow,
  maze: MazeGrid,
  options: MazeSpecOptions = {}
): MazeSpecResult => {
  const maxHeight = options.maxHeight ?? 520;
  const byWidth = Math.floor(CONTENT_WIDTH / maze.cols);
  const byHeight = Math.floor(maxHeight / maze.rows);
  const cellSize = Math.max(14, Math.min(options.cellSize ?? 34, byWidth, byHeight));
  const boardWidth = cellSize * maze.cols;
  const boardHeight = cellSize * maze.rows;
  const captionHeight = options.caption ? 22 : 0;

  flow.ensure(captionHeight + boardHeight + 20);
  const left = PAGE_MARGIN.left + Math.max(0, Math.round((CONTENT_WIDTH - boardWidth) / 2));
  const top = flow.y + captionHeight;
  const specs: HybridObjectSpec[] = [];
  const meta = { ...flow.generatorMeta, sourceField: 'maze' };

  if (options.caption) {
    specs.push(
      createTextSpec(flow.nextId('maze-caption'), {
        text: options.caption,
        left,
        top: flow.y,
        width: boardWidth,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
        kind: 'maze-caption',
      })
    );
  }

  specs.push(
    createRectSpec(flow.nextId('maze-bg'), {
      left,
      top,
      width: boardWidth,
      height: boardHeight,
      fill: PALETTE.paper,
      stroke: PALETTE.line,
      strokeWidth: 1,
      rx: 4,
      meta,
      kind: 'maze-bg',
    })
  );

  const wallPath = mazeWallPath(maze, cellSize, Math.max(0.3, (options.wallThickness ?? 1) * 0.4));
  if (wallPath) {
    specs.push(
      createPathSpec(flow.nextId('maze-walls'), {
        path: wallPath,
        left,
        top,
        fill: options.wallColor ?? PALETTE.ink,
        stroke: 'transparent',
        strokeWidth: 0,
        meta,
        kind: 'maze-wall',
      })
    );
  }

  const marker = (label: 'start' | 'goal', point: { x: number; y: number }, color: string): void => {
    const radius = Math.max(4, cellSize * 0.28);
    specs.push(
      createCircleSpec(flow.nextId(`maze-${label}`), {
        left: left + point.x * cellSize + cellSize / 2 - radius,
        top: top + point.y * cellSize + cellSize / 2 - radius,
        radius,
        fill: color,
        stroke: PALETTE.paper,
        strokeWidth: 2,
        kind: `maze-${label}`,
        meta: { ...meta, sourceField: `maze-${label}` },
      })
    );
  };
  marker('start', maze.start, PALETTE.teal);
  marker('goal', maze.goal, PALETTE.rose);

  flow.addObjects(specs, captionHeight + boardHeight + 12);

  if (maze.solution.length === 0) {
    flow.text('Bu labirentte başlangıçtan hedefe ulaşan bir yol bulunamadı.', {
      fontSize: 9.5,
      fill: PALETTE.rose,
      gapAfter: 8,
      kind: 'maze-warning',
    });
  }

  return { height: captionHeight + boardHeight + 12, width: boardWidth, cellSize };
};
