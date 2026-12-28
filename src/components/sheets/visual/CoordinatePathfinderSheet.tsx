import React from 'react';
import {
  CoordinatePathfinderPayload,
  PathfinderTheme,
} from '../../../services/offlineGenerators/coordinatePathfinder';

interface CoordinatePathfinderSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    coordinatePathfinderData?: CoordinatePathfinderPayload;
  };
}

const COLS = 'ABCDEFGH';

const THEME_ACCENT: Record<PathfinderTheme, { color: string; bg: string; label: string }> = {
  hazine: { color: '#D97706', bg: '#FFFBEB', label: 'Hazine Adası' },
  uzay: { color: '#4F46E5', bg: '#EEF2FF', label: 'Uzay Üssü' },
  orman: { color: '#059669', bg: '#ECFDF5', label: 'Orman Kampı' },
  klasik: { color: '#0F172A', bg: '#F8FAFC', label: 'Klasik Izgara' },
};

export const CoordinatePathfinderSheet: React.FC<CoordinatePathfinderSheetProps> = ({ data }) => {
  const payload = data.coordinatePathfinderData;
  if (!payload || !payload.tasks?.length) {
    return null;
  }

  const theme = THEME_ACCENT[payload.theme] || THEME_ACCENT.klasik;
  const n = payload.gridSize;
  const cellSize = n >= 8 ? 34 : n >= 6 ? 40 : 46;
  const pad = 28;
  const svgW = n * cellSize + pad + 10;
  const svgH = n * cellSize + pad + 10;

  const obstacleSet = new Set(payload.obstacles.map((o) => `${o.x},${o.y}`));
  const landmarkMap = new Map(payload.landmarks.map((l) => [`${l.x},${l.y}`, l]));

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className="rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid"
        style={{ borderColor: theme.color, backgroundColor: theme.bg }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: theme.color }}
            >
              🧭
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Koordinat & Yönlü Yol Bulucu'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: theme.color }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {n}×{n} · {payload.mode === 'write-code' ? 'Rota Yaz' : 'Rota İzle'}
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

      {/* Koordinat Izgarası + Yön Pusulası */}
      <div className="grid grid-cols-[1fr_180px] gap-4 items-center rounded-2xl border-2 border-slate-300 bg-white p-4 break-inside-avoid shadow-sm">
        <div className="flex justify-center">
          <svg
            width={svgW}
            height={svgH}
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="max-w-full h-auto"
            role="img"
            aria-label={`${n}x${n} koordinat ızgarası`}
          >
            {/* Sütun Başlıkları (A-H) */}
            {Array.from({ length: n }, (_, x) => (
              <text
                key={`col-${x}`}
                x={pad + x * cellSize + cellSize / 2}
                y={pad - 8}
                textAnchor="middle"
                fontSize={12}
                fontWeight={800}
                fill="#0F172A"
              >
                {COLS[x] || x + 1}
              </text>
            ))}

            {/* Satır Başlıkları (1-8) */}
            {Array.from({ length: n }, (_, y) => (
              <text
                key={`row-${y}`}
                x={pad - 10}
                y={pad + y * cellSize + cellSize / 2 + 4}
                textAnchor="end"
                fontSize={12}
                fontWeight={800}
                fill="#0F172A"
              >
                {y + 1}
              </text>
            ))}

            {/* Izgara Kareleri */}
            {Array.from({ length: n }, (_, y) =>
              Array.from({ length: n }, (_, x) => {
                const cx = pad + x * cellSize;
                const cy = pad + y * cellSize;
                const key = `${x},${y}`;
                const isObstacle = obstacleSet.has(key);
                const landmark = landmarkMap.get(key);

                return (
                  <g key={key}>
                    <rect
                      x={cx}
                      y={cy}
                      width={cellSize}
                      height={cellSize}
                      fill={isObstacle ? '#E2E8F0' : (x + y) % 2 === 0 ? '#FFFFFF' : '#F8FAFC'}
                      stroke="#475569"
                      strokeWidth={1.1}
                    />
                    {isObstacle && (
                      <>
                        <line x1={cx + 4} y1={cy + 4} x2={cx + cellSize - 4} y2={cy + cellSize - 4} stroke="#94A3B8" strokeWidth={1.6} />
                        <line x1={cx + cellSize - 4} y1={cy + 4} x2={cx + 4} y2={cy + cellSize - 4} stroke="#94A3B8" strokeWidth={1.6} />
                      </>
                    )}
                    {!isObstacle && landmark && (
                      <text
                        x={cx + cellSize / 2}
                        y={cy + cellSize / 2 + 5}
                        textAnchor="middle"
                        fontSize={Math.max(14, cellSize * 0.48)}
                      >
                        {landmark.icon}
                      </text>
                    )}
                    {!isObstacle && !landmark && (
                      <text
                        x={cx + 3}
                        y={cy + 9}
                        fontSize={6.5}
                        fontWeight={600}
                        fill="#CBD5E1"
                      >
                        {`${COLS[x]}${y + 1}`}
                      </text>
                    )}
                  </g>
                );
              })
            )}
          </svg>
        </div>

        {/* Yön Pusulası & Açıklama */}
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-300 bg-slate-50 p-3 text-center space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
              Yön Anahtarı
            </div>
            <div className="grid grid-cols-3 gap-1 items-center justify-items-center text-sm font-black text-slate-800">
              <span />
              <span className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center">↑</span>
              <span />
              <span className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center">←</span>
              <span className="text-[10px] font-bold text-slate-500">🧭</span>
              <span className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center">→</span>
              <span />
              <span className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center">↓</span>
              <span />
            </div>
            <div className="text-[9px] text-slate-500 pt-1">
              Örnek: <strong>B3</strong> = B sütunu, 3. satır
            </div>
          </div>

          {payload.includeObstacles && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 flex items-center gap-2 text-[10px] font-semibold text-slate-700">
              <span className="w-5 h-5 rounded border border-slate-400 bg-slate-200 inline-flex items-center justify-center text-slate-500 font-black">
                ✕
              </span>
              <span>Engel karesi (geçilmez)</span>
            </div>
          )}
        </div>
      </div>

      {/* Görev Kartları */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm">
        <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wide">
            {payload.mode === 'write-code' ? 'Senin Rota Kodun (Okları Yaz)' : 'Rota Görevleri (Hedef Koordinatı Bul)'}
          </span>
          <span className="text-[10px] font-semibold text-slate-300">
            {payload.tasks.length} Görev
          </span>
        </div>

        <div className="divide-y divide-slate-200 p-2">
          {payload.tasks.map((task) => (
            <div
              key={task.index}
              className="grid items-center gap-3 px-2 py-2.5"
              style={{ gridTemplateColumns: '32px 74px 1fr 110px' }}
            >
              <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-black flex items-center justify-center">
                {task.index}
              </span>

              <div className="flex items-center gap-1">
                <span className="text-[9px] font-bold text-slate-500 uppercase">Başla:</span>
                <span
                  className="px-2 py-0.5 rounded-md font-black text-xs text-white"
                  style={{ backgroundColor: theme.color }}
                >
                  {task.start.label}
                </span>
              </div>

              {payload.mode === 'write-code' ? (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-500 whitespace-nowrap">Rota:</span>
                  <div className="flex-1 h-8 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50" />
                </div>
              ) : (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {task.arrows.map((arrow, i) => (
                    <span
                      key={i}
                      className="w-7 h-7 rounded-lg border border-slate-300 bg-slate-50 font-black text-sm text-slate-900 flex items-center justify-center shadow-sm"
                    >
                      {arrow}
                    </span>
                  ))}
                </div>
              )}

              {payload.mode === 'write-code' ? (
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-[9px] font-bold text-slate-500 uppercase">Hedef:</span>
                  <span className="px-2 py-0.5 rounded-md border-2 border-slate-900 bg-white font-black text-xs">
                    {task.end.label} {task.endIcon || ''}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-1.5">
                  <span className="text-[9px] font-bold text-slate-500 uppercase">Hedef:</span>
                  <div className="w-14 h-8 rounded-lg border-2 border-dashed border-slate-400 bg-slate-50" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Öğretmen Cevap Anahtarı */}
      {payload.showAnswerKey && (
        <div className="rounded-xl border border-dashed border-slate-400 bg-slate-50 px-3 py-1.5 flex items-center justify-between text-[10px] text-slate-600 break-inside-avoid">
          <span className="font-bold text-slate-800 uppercase tracking-wider">Cevap Anahtarı:</span>
          <div className="flex items-center gap-3 font-mono font-bold flex-wrap">
            {payload.tasks.map((t) => (
              <span key={t.index}>
                {t.index}:{payload.mode === 'write-code' ? t.arrowText : t.end.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Koordinatları takip etmek nasıldı?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Rahat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Biraz Düşündüm
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Tekrar Deneyeceğim
              </span>
            </div>
          </div>
        )}

        {data.pedagogicalNote && (
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
            <strong className="font-bold text-slate-900">Öğretmen Notu:</strong> {data.pedagogicalNote}
          </div>
        )}
      </div>
    </div>
  );
};
