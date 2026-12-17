import React from 'react';
import { ProceduralMazeData, ProceduralMazeItem } from '../../../services/offlineGenerators/proceduralMaze';

interface ProceduralMazeSheetProps {
  data: ProceduralMazeData;
}

const THEME_BADGE: Record<ProceduralMazeItem['theme'], { start: string; end: string; accent: string }> = {
  uzay: { start: '🚀', end: '🪐', accent: '#4F46E5' },
  orman: { start: '🦊', end: '🌲', accent: '#0D9488' },
  hazine: { start: '🧭', end: '💎', accent: '#D97706' },
  klasik: { start: '▶', end: '★', accent: '#1E293B' },
};

const STROKE_MAP: Record<ProceduralMazeItem['wallThickness'], number> = {
  ince: 1.5,
  normal: 2.2,
  kalin: 3.2,
};

export const ProceduralMazeSheet: React.FC<ProceduralMazeSheetProps> = ({ data }) => {
  const items = data.items || [];

  return (
    <div className="w-full font-lexend text-slate-900 space-y-5">
      <div className="border-b-2 border-slate-800 pb-3">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">{data.title}</h2>
        <p className="text-sm text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
      </div>

      <div className={`grid gap-6 ${items.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {items.map((maze) => {
          const cellSize = maze.width <= 10 ? 28 : maze.width <= 14 ? 22 : 16;
          const svgW = maze.width * cellSize + 6;
          const svgH = maze.height * cellSize + 6;
          const badge = THEME_BADGE[maze.theme] || THEME_BADGE.klasik;
          const strokeWidth = STROKE_MAP[maze.wallThickness] || 2.2;

          const solutionPoints =
            maze.showSolutionHint && maze.solutionPath?.length
              ? maze.solutionPath
                  .map((p) => `${p.x * cellSize + cellSize / 2},${p.y * cellSize + cellSize / 2}`)
                  .join(' ')
              : '';

          return (
            <div
              key={maze.id}
              className="border border-slate-300 rounded-xl p-4 bg-white flex flex-col items-center break-inside-avoid"
            >
              <div className="w-full flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-slate-800">{maze.title}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {maze.width}×{maze.height}
                </span>
              </div>

              <svg
                width={svgW}
                height={svgH}
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="max-w-full h-auto"
                role="img"
                aria-label={maze.title}
              >
                <g transform="translate(3, 3)">
                  {solutionPoints && (
                    <polyline
                      points={solutionPoints}
                      fill="none"
                      stroke={badge.accent}
                      strokeWidth={Math.max(2, cellSize * 0.14)}
                      strokeDasharray="4 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.55}
                    />
                  )}
                  {maze.cells.map((row, y) =>
                    row.map((cell, x) => {
                      const cx = x * cellSize;
                      const cy = y * cellSize;
                      const isStart = x === 0 && y === 0;
                      const isEnd = x === maze.width - 1 && y === maze.height - 1;
                      return (
                        <g key={`${x}-${y}`}>
                          {cell.top && !isStart && (
                            <line x1={cx} y1={cy} x2={cx + cellSize} y2={cy} stroke="#1E293B" strokeWidth={strokeWidth} strokeLinecap="round" />
                          )}
                          {cell.left && (
                            <line x1={cx} y1={cy} x2={cx} y2={cy + cellSize} stroke="#1E293B" strokeWidth={strokeWidth} strokeLinecap="round" />
                          )}
                          {cell.bottom && !isEnd && (
                            <line x1={cx} y1={cy + cellSize} x2={cx + cellSize} y2={cy + cellSize} stroke="#1E293B" strokeWidth={strokeWidth} strokeLinecap="round" />
                          )}
                          {cell.right && (
                            <line x1={cx + cellSize} y1={cy} x2={cx + cellSize} y2={cy + cellSize} stroke="#1E293B" strokeWidth={strokeWidth} strokeLinecap="round" />
                          )}
                          {isStart && (
                            <text
                              x={cx + cellSize / 2}
                              y={cy + cellSize / 2 + 4}
                              textAnchor="middle"
                              fontSize={Math.max(10, cellSize * 0.55)}
                            >
                              {badge.start}
                            </text>
                          )}
                          {isEnd && (
                            <text
                              x={cx + cellSize / 2}
                              y={cy + cellSize / 2 + 4}
                              textAnchor="middle"
                              fontSize={Math.max(10, cellSize * 0.55)}
                            >
                              {badge.end}
                            </text>
                          )}
                        </g>
                      );
                    })
                  )}
                </g>
              </svg>

              <div className="w-full flex justify-between text-[11px] text-slate-500 mt-2 px-1">
                <span>GİRİŞ ({badge.start})</span>
                <span>ÇIKIŞ ({badge.end})</span>
              </div>
            </div>
          );
        })}
      </div>

      {data.pedagogicalNote && (
        <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
          <strong className="font-semibold text-slate-900">Öğretmen Notu:</strong> {data.pedagogicalNote}
        </div>
      )}
    </div>
  );
};
