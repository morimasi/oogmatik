import React from 'react';
import {
  CellCoord,
  MentalRotationPayload,
} from '../../../services/offlineGenerators/mentalRotationBlocks';

interface MentalRotationBlocksSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    mentalRotationData?: MentalRotationPayload;
  };
}

const BlockSvg: React.FC<{ cells: CellCoord[]; color: string; size?: number }> = ({
  cells,
  color,
  size = 13,
}) => {
  const maxX = Math.max(...cells.map((c) => c[0]), 0);
  const maxY = Math.max(...cells.map((c) => c[1]), 0);
  const cols = maxX + 1;
  const rows = maxY + 1;
  const gridDim = Math.max(cols, rows, 3);
  const pad = 4;
  const totalW = gridDim * size + pad * 2;
  const totalH = gridDim * size + pad * 2;
  const offsetX = pad + ((gridDim - cols) * size) / 2;
  const offsetY = pad + ((gridDim - rows) * size) / 2;

  return (
    <svg
      width={totalW}
      height={totalH}
      viewBox={`0 0 ${totalW} ${totalH}`}
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Subtle reference grid dots */}
      {Array.from({ length: gridDim }, (_, gy) =>
        Array.from({ length: gridDim }, (_, gx) => (
          <rect
            key={`bg-${gx}-${gy}`}
            x={pad + gx * size + 0.5}
            y={pad + gy * size + 0.5}
            width={size - 1}
            height={size - 1}
            rx={2}
            fill="#F8FAFC"
            stroke="#E2E8F0"
            strokeWidth={0.6}
          />
        ))
      )}
      {cells.map(([x, y], i) => (
        <g key={i}>
          <rect
            x={offsetX + x * size + 0.8}
            y={offsetY + y * size + 0.8}
            width={size - 1.6}
            height={size - 1.6}
            rx={2.5}
            fill={color}
            stroke="#0F172A"
            strokeWidth={1.1}
          />
          <rect
            x={offsetX + x * size + 2.4}
            y={offsetY + y * size + 2.4}
            width={Math.max(2, size * 0.28)}
            height={Math.max(2, size * 0.28)}
            rx={1}
            fill="#FFFFFF"
            opacity={0.45}
          />
        </g>
      ))}
    </svg>
  );
};

export const MentalRotationBlocksSheet: React.FC<MentalRotationBlocksSheetProps> = ({ data }) => {
  const payload = data.mentalRotationData;
  if (!payload || !payload.questions?.length) {
    return null;
  }

  const isMono = payload.colorMode === 'mono';
  const cellSize = payload.questions.length >= 7 ? 11 : 13;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMono ? 'border-slate-900 bg-slate-50' : 'border-violet-600 bg-violet-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm ${
                isMono ? 'bg-slate-900' : 'bg-violet-600'
              }`}
            >
              🧊
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Zihinsel Döndürme & Blok Perspektifi'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white ${
                isMono ? 'bg-slate-900' : 'bg-violet-600'
              }`}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.questions.length} Soru · {payload.includeMirrorTrap ? 'Ayna Tuzaklı' : 'Standart'}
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

      {/* Soru Kartları */}
      <div className="space-y-2.5 print:space-y-2">
        {payload.questions.map((q) => (
          <div
            key={q.index}
            className="rounded-xl border-2 border-slate-300 bg-white px-3 py-2 flex items-center gap-3 break-inside-avoid shadow-sm"
          >
            {/* Soru No + Referans Blok */}
            <div className="flex items-center gap-2 shrink-0 pr-2 border-r-2 border-dashed border-slate-200">
              <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                {q.index}
              </span>
              <div className="flex flex-col items-center">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                  Referans
                </span>
                <BlockSvg cells={q.referenceCells} color={q.accentColor} size={cellSize} />
              </div>
            </div>

            {/* Dönüş Açısı Oku */}
            <div className="flex flex-col items-center justify-center shrink-0 w-[68px]">
              {payload.showRotationArrow && (
                <span className="text-lg font-black leading-none" style={{ color: q.accentColor }}>
                  ↻
                </span>
              )}
              <span
                className="text-[11px] font-extrabold px-2 py-0.5 rounded-full mt-0.5"
                style={{
                  backgroundColor: isMono ? '#F1F5F9' : `${q.accentColor}1A`,
                  color: q.accentColor,
                }}
              >
                {q.targetAngle}°
              </span>
              <span className="text-[8px] font-semibold text-slate-500 mt-0.5">Saat yönü</span>
            </div>

            {/* 4 Seçenek (A, B, C, D) */}
            <div className="grid grid-cols-4 gap-2 flex-1">
              {q.options.map((opt) => (
                <div
                  key={opt.label}
                  className="rounded-lg border border-slate-300 bg-slate-50/50 py-1.5 px-1 flex flex-col items-center justify-center"
                >
                  <BlockSvg cells={opt.cells} color={q.accentColor} size={Math.max(10, cellSize - 1)} />
                  <div className="flex items-center gap-1 mt-1">
                    <span className="w-4 h-4 rounded-full border border-slate-500 bg-white text-[9px] font-black text-slate-800 flex items-center justify-center">
                      {opt.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Öğretmen Cevap Anahtarı */}
      {payload.showAnswerKey && (
        <div className="rounded-xl border border-dashed border-slate-400 bg-slate-50 px-3 py-1.5 flex items-center justify-between text-[10px] text-slate-600 break-inside-avoid">
          <span className="font-bold text-slate-800 uppercase tracking-wider">Cevap Anahtarı:</span>
          <div className="flex items-center gap-3 font-mono font-bold">
            {payload.questions.map((q) => (
              <span key={q.index}>
                {q.index}:{q.correctLabel}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Blokları zihnimde döndürmek nasıldı?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Kolay
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Dikkatle Çözdüm
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Zorlayıcıydı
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
