import React from 'react';

export interface NumberLineInfographicSheetItem {
  id: string;
  prompt: string;
  min: number;
  max: number;
  divisions: number;
  tickLabels: string[];
  missingIndex: number;
  answerLabel: string;
}

export interface NumberLineInfographicSheetPayload {
  numberType: 'integer' | 'fraction' | 'decimal';
  range?: string;
  layoutStyle?: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  items: NumberLineInfographicSheetItem[];
  includeSummaryBox?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  difficulty?: string;
}

interface InfographicNumberLineSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    infographicNumberLineData?: NumberLineInfographicSheetPayload;
  };
}

const X0 = 34;
const X1 = 566;

export const InfographicNumberLineSheet: React.FC<InfographicNumberLineSheetProps> = ({ data }) => {
  const payload = data.infographicNumberLineData;
  if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">
        Sayı doğrusu infografiği verisi hazırlanamadı.
      </div>
    );
  }

  const includeSummaryBox = payload.includeSummaryBox !== false;
  const includeSelfEval = payload.includeSelfEval !== false;
  const showAnswerKey = Boolean(payload.showAnswerKey);
  const accent = payload.layoutStyle === 'minimal' ? '#111827' : payload.layoutStyle === 'modern' ? '#4F46E5' : '#0D9488';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık */}
      <div className="rounded-2xl border-2 p-4 break-inside-avoid" style={{ borderColor: accent, backgroundColor: '#F0FDFA' }}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0"
              style={{ backgroundColor: accent }}
            >
              📏
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Sayı Doğrusu İnfografiği'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white shrink-0"
            style={{ backgroundColor: accent }}
          >
            {data.difficulty || payload.difficulty || 'Orta'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-slate-300/70 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* Sayı Doğruları */}
      <div className="space-y-3">
        {payload.items.map((item, index) => (
          <div
            key={item.id}
            className="rounded-2xl border-2 border-slate-300 bg-white p-3 break-inside-avoid shadow-sm"
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span
                  className="w-6 h-6 rounded-full text-white text-[11px] font-black flex items-center justify-center"
                  style={{ backgroundColor: accent }}
                >
                  {index + 1}
                </span>
                <span className="text-xs font-bold text-slate-800">{item.prompt}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                <span>Cevap:</span>
                <span className="inline-block w-20 h-6 rounded-lg border-2 border-dashed border-teal-400 bg-teal-50/40 text-center leading-6 font-black text-teal-800">
                  {showAnswerKey ? item.answerLabel : ''}
                </span>
              </div>
            </div>

            <svg viewBox="0 0 600 96" className="w-full h-auto" role="img" aria-label={`Sayı doğrusu ${index + 1}`}>
              <line x1={X0} y1={62} x2={X1} y2={62} stroke="#0F172A" strokeWidth={2} />
              <polygon points={`${X1 + 8},62 ${X1 - 2},57 ${X1 - 2},67`} fill="#0F172A" />
              {Array.from({ length: item.divisions + 1 }, (_, i) => {
                const x = X0 + ((X1 - X0) / item.divisions) * i;
                const isMissing = i === item.missingIndex;
                const label = item.tickLabels[i] ?? '';
                return (
                  <g key={i}>
                    <line x1={x} y1={52} x2={x} y2={72} stroke="#334155" strokeWidth={1.6} />
                    {isMissing ? (
                      <>
                        <rect
                          x={x - 17}
                          y={78}
                          width={34}
                          height={15}
                          rx={4}
                          fill={showAnswerKey ? '#D1FAE5' : '#FFFBEB'}
                          stroke={showAnswerKey ? '#059669' : '#D97706'}
                          strokeWidth={1.4}
                          strokeDasharray={showAnswerKey ? undefined : '3 2'}
                        />
                        <text
                          x={x}
                          y={89}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight={900}
                          fill={showAnswerKey ? '#047857' : '#B45309'}
                        >
                          {showAnswerKey ? item.answerLabel : '?'}
                        </text>
                      </>
                    ) : (
                      <text x={x} y={88} textAnchor="middle" fontSize="10" fontWeight={700} fill="#475569">
                        {label}
                      </text>
                    )}
                  </g>
                );
              })}
              {/* Eksik çentiğin vurgusu */}
              <line
                x1={X0 + ((X1 - X0) / item.divisions) * item.missingIndex}
                y1={44}
                x2={X0 + ((X1 - X0) / item.divisions) * item.missingIndex}
                y2={72}
                stroke="#D97706"
                strokeWidth={2.4}
                strokeDasharray="4 3"
              />
            </svg>
          </div>
        ))}
      </div>

      {/* Özet */}
      {includeSummaryBox && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            📝 Sayı Doğrusu Notlarım
          </div>
          <div className="border-b border-slate-300" />
          <div className="border-b border-slate-300" />
        </div>
      )}

      {/* Cevap Anahtarı + Self Eval + Teacher Note */}
      <div className="space-y-2 break-inside-avoid">
        {showAnswerKey && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700">
            <strong className="font-bold text-slate-900">Cevap Anahtarı:</strong>{' '}
            {payload.items.map((item, i) => `${i + 1}) ${item.answerLabel}`).join(' · ')}
          </div>
        )}
        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Sayı doğrusunu okurken nasıldım?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span>😊 Kolayca Okudum</span>
              <span>😐 Dikkatle Saydım</span>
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

export default InfographicNumberLineSheet;
