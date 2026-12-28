import React from 'react';

export interface NumberLineJumpSheetItem {
  id: string;
  start: number;
  jumps: number[];
  end: number;
}

export interface NumberLineJumpSheetPayload {
  range: string;
  min: number;
  max: number;
  items: NumberLineJumpSheetItem[];
  showGuideTicks?: boolean;
  includeHints?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  difficulty?: string;
}

interface NumberLineJumperSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    numberLineJumperData?: NumberLineJumpSheetPayload;
  };
}

const SIGN = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export const NumberLineJumperSheet: React.FC<NumberLineJumperSheetProps> = ({ data }) => {
  const payload = data.numberLineJumperData;
  if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">Sayı doğrusu verisi hazırlanamadı.</div>
    );
  }

  const { min, max, items } = payload;
  const span = Math.max(max - min, 1);
  const showGuideTicks = payload.showGuideTicks !== false;
  const includeHints = payload.includeHints !== false;
  const includeSelfEval = payload.includeSelfEval !== false;
  const showAnswerKey = Boolean(payload.showAnswerKey);

  const X0 = 46;
  const X1 = 554;
  const toX = (value: number) => X0 + ((value - min) / span) * (X1 - X0);

  const majorIntervals = span >= 200 ? 10 : span >= 20 ? 10 : span;
  const majorStep = span / majorIntervals;
  const minorCount = showGuideTicks ? Math.min(majorIntervals * 2, 20) : majorIntervals;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık */}
      <div className="rounded-2xl border-2 border-indigo-600 bg-indigo-50 p-4 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xl shrink-0">
              ↔️
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Sayı Doğrusu Zıplama & Tahmin'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-600 text-white">
              {data.difficulty || payload.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {items.length} Soru · {payload.range}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-indigo-200 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-indigo-300 h-4" />
            </div>
          ))}
        </div>
      </div>

      {includeHints && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2 text-[11px] text-indigo-900">
          <strong>İpucu:</strong> Önce onluklara zıplayın, sonra kalan birimleri ekleyin. Geri sayarken
          onluk bozmayı unutmayın.
        </div>
      )}

      {/* Sorular */}
      <div className="space-y-3">
        {items.map((item, index) => {
          const xStart = toX(item.start);
          const positions: number[] = [item.start];
          let acc = item.start;
          for (const jump of item.jumps) {
            acc += jump;
            positions.push(acc);
          }
          const xEnd = toX(item.end);
          return (
            <div
              key={item.id}
              className="rounded-2xl border-2 border-slate-300 bg-white p-3 break-inside-avoid shadow-sm"
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">
                    {index + 1}
                  </span>
                  <span className="text-xs font-bold text-slate-800">
                    {item.start}'den başla, {item.jumps.map(SIGN).join(', ')} zıpla → hedef: ______
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <span className="text-slate-500">Ulaşılan sayı:</span>
                  <span className="w-14 h-6 rounded-lg border border-dashed border-indigo-400 bg-indigo-50/50 inline-block text-center leading-6">
                    {showAnswerKey ? item.end : ''}
                  </span>
                </div>
              </div>

              <svg viewBox="0 0 600 96" className="w-full h-auto" role="img" aria-label={`Sayı doğrusu ${item.start}`}>
                <line x1={X0} y1={72} x2={X1} y2={72} stroke="#0F172A" strokeWidth={2} />
                {/* Çentikler */}
                {Array.from({ length: minorCount + 1 }, (_, i) => {
                  const value = min + (span / minorCount) * i;
                  const x = toX(value);
                  const isMajor = minorCount === majorIntervals || i % (minorCount / Math.max(majorIntervals, 1)) === 0;
                  return (
                    <line
                      key={i}
                      x1={x}
                      y1={isMajor ? 64 : 68}
                      x2={x}
                      y2={isMajor ? 80 : 76}
                      stroke="#334155"
                      strokeWidth={isMajor ? 1.5 : 1}
                    />
                  );
                })}
                {/* Ana ölçek etiketleri */}
                {Array.from({ length: majorIntervals + 1 }, (_, i) => {
                  const value = Math.round((min + majorStep * i) * 100) / 100;
                  return (
                    <text
                      key={i}
                      x={toX(value)}
                      y={92}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight={700}
                      fill="#475569"
                    >
                      {value}
                    </text>
                  );
                })}
                {/* Zıplama yayları */}
                {item.jumps.map((jump, jumpIndex) => {
                  const from = toX(positions[jumpIndex]);
                  const to = toX(positions[jumpIndex + 1]);
                  const mid = (from + to) / 2;
                  const arcHeight = 26 + jumpIndex * 14;
                  return (
                    <g key={jumpIndex}>
                      <path
                        d={`M ${from} 70 Q ${mid} ${70 - arcHeight} ${to} 70`}
                        fill="none"
                        stroke={jump >= 0 ? '#4F46E5' : '#E11D48'}
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                      <text
                        x={mid}
                        y={70 - arcHeight * 0.72}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={800}
                        fill={jump >= 0 ? '#3730A3' : '#9F1239'}
                      >
                        {SIGN(jump)}
                      </text>
                    </g>
                  );
                })}
                {/* Başlangıç noktası */}
                <circle cx={xStart} cy={72} r={5} fill="#0F172A" />
                <text x={xStart} y={58} textAnchor="middle" fontSize="11" fontWeight={800} fill="#0F172A">
                  {item.start}
                </text>
                {/* Hedef */}
                <circle
                  cx={xEnd}
                  cy={72}
                  r={7}
                  fill={showAnswerKey ? '#059669' : '#FFFFFF'}
                  stroke="#059669"
                  strokeWidth={2}
                  strokeDasharray={showAnswerKey ? undefined : '3 2'}
                />
                <text
                  x={xEnd}
                  y={40}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={900}
                  fill="#047857"
                >
                  {showAnswerKey ? item.end : '?'}
                </text>
              </svg>
            </div>
          );
        })}
      </div>

      {/* Cevap Anahtarı + Öz Değerlendirme + Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {showAnswerKey && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700">
            <strong className="font-bold text-slate-900">Cevap Anahtarı:</strong>{' '}
            {items.map((item, i) => `${i + 1}) ${item.end}`).join(' · ')}
          </div>
        )}
        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Zıplarken nasıldım?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span>😊 Kolayca Yaptım</span>
              <span>😐 Parmakla Saydım</span>
              <span>💪 Tekrar Deneyeceğim</span>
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

export default NumberLineJumperSheet;
