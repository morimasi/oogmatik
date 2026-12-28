import React from 'react';
import {
  ProceduralMazeData,
  ProceduralMazeItem,
  MazeTheme,
} from '../../../services/offlineGenerators/proceduralMaze';

interface ProceduralMazeSheetProps {
  data: ProceduralMazeData;
}

const THEME_BADGE: Record<MazeTheme, { start: string; end: string; accent: string; softBg: string; label: string }> = {
  uzay: { start: '🚀', end: '🪐', accent: '#4F46E5', softBg: '#EEF2FF', label: 'Uzay Görevi' },
  orman: { start: '🦊', end: '🌲', accent: '#0D9488', softBg: '#F0FDFA', label: 'Orman Patikası' },
  hazine: { start: '🧭', end: '💎', accent: '#D97706', softBg: '#FFFBEB', label: 'Hazine Avı' },
  deniz: { start: '🐢', end: '🏝️', accent: '#0284C7', softBg: '#F0F9FF', label: 'Deniz Altı' },
  sehir: { start: '🚌', end: '🏫', accent: '#2563EB', softBg: '#EFF6FF', label: 'Şehir Rotası' },
  klasik: { start: '▶', end: '★', accent: '#1E293B', softBg: '#F8FAFC', label: 'Klasik' },
};

const STROKE_MAP: Record<ProceduralMazeItem['wallThickness'], number> = {
  ince: 1.5,
  normal: 2.3,
  kalin: 3.4,
};

const PATTERN_LABELS: Record<ProceduralMazeItem['mazePattern'], string> = {
  standart: 'Tek Yol',
  kisa_yol: 'Döngülü',
  uzun_rota: 'Labirent+',
};

const getColumnLabel = (idx: number): string => {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return letters[idx] || String(idx + 1);
};

export const ProceduralMazeSheet: React.FC<ProceduralMazeSheetProps> = ({ data }) => {
  const items = data.items || [];
  const themeKey: MazeTheme = data.theme || items[0]?.theme || 'hazine';
  const themeMeta = THEME_BADGE[themeKey] || THEME_BADGE.klasik;
  const isSingle = items.length === 1;
  const isQuad = items.length >= 4;

  const gridClass = isSingle
    ? 'grid-cols-1'
    : isQuad
    ? 'grid-cols-2'
    : 'grid-cols-1 md:grid-cols-2 print:grid-cols-2';

  const getCellSize = (maze: ProceduralMazeItem): number => {
    const maxDim = Math.max(maze.width, maze.height);
    if (isSingle) {
      if (maxDim <= 8) return 44;
      if (maxDim <= 12) return 36;
      if (maxDim <= 16) return 28;
      if (maxDim <= 20) return 24;
      return 20;
    }
    if (isQuad) {
      if (maxDim <= 8) return 24;
      if (maxDim <= 12) return 19;
      if (maxDim <= 16) return 15;
      return 12;
    }
    // 2 mazes
    if (maxDim <= 8) return 30;
    if (maxDim <= 12) return 23;
    if (maxDim <= 16) return 18;
    return 14;
  };

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className="rounded-2xl border-2 p-4 flex flex-col gap-3 break-inside-avoid"
        style={{ borderColor: themeMeta.accent, backgroundColor: themeMeta.softBg }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shadow-sm shrink-0 text-white"
              style={{ backgroundColor: themeMeta.accent }}
            >
              {themeMeta.start}
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: themeMeta.accent }}
            >
              {data.difficulty}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {items.length} Labirent · {themeMeta.label}
            </span>
          </div>
        </div>

        {/* Öğrenci Bilgi Şeridi */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-slate-300/70 text-[11px] text-slate-700">
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Ad Soyad:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Sınıf:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
          <div className="flex items-end gap-1.5">
            <span className="font-bold whitespace-nowrap">Tarih:</span>
            <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
          </div>
        </div>
      </div>

      {/* Süre & Hata Takip Kutusu */}
      {data.includeTimerBox !== false && (
        <div className="grid grid-cols-4 gap-2 break-inside-avoid">
          {[
            { label: 'Başlangıç', sub: 'ss:dd' },
            { label: 'Bitiş', sub: 'ss:dd' },
            { label: 'Toplam Süre', sub: 'dk / sn' },
            { label: 'Duvar Teması', sub: 'adet' },
          ].map((box) => (
            <div
              key={box.label}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 flex items-center justify-between"
            >
              <div>
                <div className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">{box.label}</div>
                <div className="text-[9px] text-slate-400">{box.sub}</div>
              </div>
              <div className="w-12 h-6 rounded-md border border-dashed border-slate-300 bg-slate-50" />
            </div>
          ))}
        </div>
      )}

      {/* Labirent Izgarası */}
      <div className={`grid gap-4 ${gridClass}`}>
        {items.map((maze) => {
          const cellSize = getCellSize(maze);
          const padLeft = maze.showCoordinates ? 22 : 10;
          const padTop = maze.showCoordinates ? 20 : 12;
          const padRight = 10;
          const padBottom = 12;
          const svgW = maze.width * cellSize + padLeft + padRight;
          const svgH = maze.height * cellSize + padTop + padBottom;
          const badge = THEME_BADGE[maze.theme] || THEME_BADGE.klasik;
          const strokeWidth = STROKE_MAP[maze.wallThickness] || 2.3;

          const solutionPoints =
            maze.showSolutionHint && maze.solutionPath?.length
              ? maze.solutionPath
                  .map((p) => `${p.x * cellSize + cellSize / 2},${p.y * cellSize + cellSize / 2}`)
                  .join(' ')
              : '';

          return (
            <div
              key={maze.id}
              className="border-2 border-slate-300 rounded-2xl p-3.5 bg-white flex flex-col items-center justify-between break-inside-avoid shadow-sm"
            >
              {/* Kart Başlığı */}
              <div className="w-full flex items-center justify-between mb-2.5 pb-1.5 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{maze.title}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {maze.width}×{maze.height}
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: badge.softBg, color: badge.accent }}
                  >
                    {PATTERN_LABELS[maze.mazePattern] || 'Tek Yol'}
                  </span>
                  {maze.estimatedMinutes ? (
                    <span className="text-[10px] font-medium text-slate-500">
                      ~{maze.estimatedMinutes} dk
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Labirent SVG */}
              <svg
                width={svgW}
                height={svgH}
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="max-w-full h-auto"
                role="img"
                aria-label={maze.title}
              >
                {/* Arka plan hafif vurgu */}
                <rect
                  x={padLeft}
                  y={padTop}
                  width={maze.width * cellSize}
                  height={maze.height * cellSize}
                  fill="#FFFFFF"
                  rx={4}
                />

                {/* Koordinat Etiketleri */}
                {maze.showCoordinates &&
                  Array.from({ length: maze.width }, (_, x) => (
                    <text
                      key={`col-${x}`}
                      x={padLeft + x * cellSize + cellSize / 2}
                      y={padTop - 6}
                      textAnchor="middle"
                      fontSize={Math.max(8, Math.min(11, cellSize * 0.42))}
                      fontWeight={700}
                      fill="#64748B"
                    >
                      {getColumnLabel(x)}
                    </text>
                  ))}
                {maze.showCoordinates &&
                  Array.from({ length: maze.height }, (_, y) => (
                    <text
                      key={`row-${y}`}
                      x={padLeft - 8}
                      y={padTop + y * cellSize + cellSize / 2 + 3}
                      textAnchor="end"
                      fontSize={Math.max(8, Math.min(11, cellSize * 0.42))}
                      fontWeight={700}
                      fill="#64748B"
                    >
                      {y + 1}
                    </text>
                  ))}

                <g transform={`translate(${padLeft}, ${padTop})`}>
                  {/* Başlangıç ve Bitiş Hücre Dolguları */}
                  <rect
                    x={1}
                    y={1}
                    width={cellSize - 2}
                    height={cellSize - 2}
                    fill={badge.softBg}
                    rx={3}
                  />
                  <rect
                    x={(maze.width - 1) * cellSize + 1}
                    y={(maze.height - 1) * cellSize + 1}
                    width={cellSize - 2}
                    height={cellSize - 2}
                    fill={badge.softBg}
                    rx={3}
                  />

                  {/* Çözüm Yolu İpucu */}
                  {solutionPoints && (
                    <polyline
                      points={solutionPoints}
                      fill="none"
                      stroke={badge.accent}
                      strokeWidth={Math.max(2, cellSize * 0.16)}
                      strokeDasharray="5 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.65}
                    />
                  )}

                  {/* Duvarlar */}
                  {maze.cells.map((row, y) =>
                    row.map((cell, x) => {
                      const cx = x * cellSize;
                      const cy = y * cellSize;
                      const isStart = x === 0 && y === 0;
                      const isEnd = x === maze.width - 1 && y === maze.height - 1;
                      return (
                        <g key={`${x}-${y}`}>
                          {cell.top && !isStart && (
                            <line
                              x1={cx}
                              y1={cy}
                              x2={cx + cellSize}
                              y2={cy}
                              stroke="#0F172A"
                              strokeWidth={strokeWidth}
                              strokeLinecap="round"
                            />
                          )}
                          {cell.left && (
                            <line
                              x1={cx}
                              y1={cy}
                              x2={cx}
                              y2={cy + cellSize}
                              stroke="#0F172A"
                              strokeWidth={strokeWidth}
                              strokeLinecap="round"
                            />
                          )}
                          {cell.bottom && !isEnd && (
                            <line
                              x1={cx}
                              y1={cy + cellSize}
                              x2={cx + cellSize}
                              y2={cy + cellSize}
                              stroke="#0F172A"
                              strokeWidth={strokeWidth}
                              strokeLinecap="round"
                            />
                          )}
                          {cell.right && (
                            <line
                              x1={cx + cellSize}
                              y1={cy}
                              x2={cx + cellSize}
                              y2={cy + cellSize}
                              stroke="#0F172A"
                              strokeWidth={strokeWidth}
                              strokeLinecap="round"
                            />
                          )}
                        </g>
                      );
                    })
                  )}

                  {/* Ara Kontrol Noktaları */}
                  {maze.includeCheckpoints &&
                    maze.checkpoints?.map((cp) => {
                      const cx = cp.x * cellSize + cellSize / 2;
                      const cy = cp.y * cellSize + cellSize / 2;
                      const r = Math.max(6, cellSize * 0.32);
                      return (
                        <g key={`cp-${cp.order}`}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={r}
                            fill="#FFFFFF"
                            stroke={badge.accent}
                            strokeWidth={1.5}
                          />
                          <text
                            x={cx}
                            y={cy + r * 0.35}
                            textAnchor="middle"
                            fontSize={Math.max(7, cellSize * 0.38)}
                            fontWeight={800}
                            fill={badge.accent}
                          >
                            {cp.order}
                          </text>
                        </g>
                      );
                    })}

                  {/* Başlangıç ve Bitiş İkonları */}
                  <text
                    x={cellSize / 2}
                    y={cellSize / 2 + Math.max(3, cellSize * 0.18)}
                    textAnchor="middle"
                    fontSize={Math.max(10, cellSize * 0.56)}
                  >
                    {badge.start}
                  </text>
                  <text
                    x={(maze.width - 1) * cellSize + cellSize / 2}
                    y={(maze.height - 1) * cellSize + cellSize / 2 + Math.max(3, cellSize * 0.18)}
                    textAnchor="middle"
                    fontSize={Math.max(10, cellSize * 0.56)}
                  >
                    {badge.end}
                  </text>
                </g>
              </svg>

              {/* Alt Bilgi & Kontrol Noktası İşaretleri */}
              <div className="w-full flex items-center justify-between text-[10px] text-slate-600 mt-2 pt-1.5 border-t border-slate-100">
                <span className="font-bold">GİRİŞ {badge.start}</span>
                {maze.includeCheckpoints && maze.checkpoints?.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    {maze.checkpoints.map((cp) => (
                      <span
                        key={cp.order}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 bg-slate-50 font-semibold"
                      >
                        <span className="w-2.5 h-2.5 rounded-sm border border-slate-400 bg-white inline-block" />
                        <span>{cp.order}</span>
                      </span>
                    ))}
                  </div>
                )}
                <span className="font-bold">ÇIKIŞ {badge.end}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="grid grid-cols-1 gap-2.5 break-inside-avoid">
        {data.includeSelfEval !== false && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Bu labirenti çözerken nasıl hissettim?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Rahat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Biraz Düşündüm
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Zorlandım ama Başardım
              </span>
            </div>
          </div>
        )}

        {data.pedagogicalNote && (
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
            <strong className="font-bold text-slate-900">Öğretmen Notu:</strong> {data.pedagogicalNote}
          </div>
        )}
      </div>
    </div>
  );
};
