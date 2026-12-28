import React from 'react';
import { InfographicCharacterAnalysisPayload } from '../../../services/offlineGenerators/infographicCharacterAnalysis';

interface InfographicCharacterAnalysisSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    characterAnalysisData?: InfographicCharacterAnalysisPayload;
  };
}

export const InfographicCharacterAnalysisSheet: React.FC<InfographicCharacterAnalysisSheetProps> = ({
  data,
}) => {
  const payload = data.characterAnalysisData;
  if (!payload || !payload.aspects?.length) return null;

  const isMinimal = payload.layoutStyle === 'minimal';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMinimal ? 'border-slate-900 bg-slate-50' : 'border-rose-600 bg-rose-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#E11D48' }}
            >
              {payload.characterIcon}
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `Karakter Analizi: ${payload.characterName}`}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#E11D48' }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.sourceTitle}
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

      {/* Karakter Profili & Tanıtım */}
      {payload.includeBioBox && (
        <div className="rounded-2xl border-2 border-slate-300 bg-white p-3.5 break-inside-avoid shadow-sm flex items-start gap-3">
          <div className="w-16 h-16 rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50 flex flex-col items-center justify-center shrink-0">
            <span className="text-2xl leading-none">{payload.characterIcon}</span>
            <span className="text-[7px] font-bold uppercase text-slate-400 mt-1">Portre</span>
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
              📖 Kahraman Tanıtımı — {payload.characterName}
            </div>
            <p className="text-[12.5px] leading-[1.75] text-slate-900 font-medium">
              {payload.bioText}
            </p>
          </div>
        </div>
      )}

      {/* 2x3 Karakter Analiz Kartları */}
      <div className="grid grid-cols-2 gap-3 break-inside-avoid">
        {payload.aspects.map((asp, idx) => {
          const showFilled =
            payload.workMode === 'filled' || (payload.workMode === 'guided' && idx < 2);
          return (
            <div
              key={asp.key}
              className="rounded-2xl border-2 p-3 flex flex-col gap-2 shadow-sm"
              style={{ borderColor: asp.color, backgroundColor: asp.softBg }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-lg text-white text-sm flex items-center justify-center shrink-0 shadow-sm"
                    style={{ backgroundColor: asp.color }}
                  >
                    {asp.icon}
                  </span>
                  <div>
                    <div className="text-xs font-black uppercase tracking-wide" style={{ color: asp.color }}>
                      {asp.label}
                    </div>
                    <div className="text-[9.5px] text-slate-600 italic">{asp.prompt}</div>
                  </div>
                </div>
                {showFilled && payload.workMode === 'guided' && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-600">
                    Örnek
                  </span>
                )}
              </div>

              <div className="rounded-xl bg-white/90 border border-slate-200 p-2 space-y-1.5">
                {showFilled && asp.value ? (
                  <p className="text-[11px] font-bold text-slate-900 leading-snug">{asp.value}</p>
                ) : (
                  <div className="space-y-3 py-0.5">
                    <div className="border-b border-dashed border-slate-400" />
                    <div className="border-b border-dashed border-slate-300" />
                  </div>
                )}

                {payload.includeEvidence && (
                  <div className="pt-1.5 mt-1 border-t border-dashed border-slate-200">
                    <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                      🔎 Metinden Kanıt:
                    </div>
                    {showFilled && asp.evidence ? (
                      <p className="text-[10px] italic text-slate-700 leading-snug mt-0.5">
                        {asp.evidence}
                      </p>
                    ) : (
                      <div className="border-b border-dashed border-slate-300 h-4" />
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dönüşüm Kutusu: Başlangıç → Son */}
      {payload.includeChangeBox && (
        <div className="grid grid-cols-[1fr_24px_1fr] items-stretch gap-2 break-inside-avoid">
          <div className="rounded-2xl border-2 border-slate-300 bg-slate-50 p-3 space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
              ⏪ Hikayenin Başında {payload.characterName}
            </div>
            {payload.workMode === 'filled' && payload.changeStart ? (
              <p className="text-[11px] font-semibold text-slate-800">{payload.changeStart}</p>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="border-b border-dashed border-slate-400" />
                <div className="border-b border-dashed border-slate-300" />
              </div>
            )}
          </div>

          <div className="flex items-center justify-center text-slate-400 font-black text-lg">
            →
          </div>

          <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50/50 p-3 space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-900">
              ⏩ Hikayenin Sonunda {payload.characterName}
            </div>
            {payload.workMode === 'filled' && payload.changeEnd ? (
              <p className="text-[11px] font-semibold text-slate-800">{payload.changeEnd}</p>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="border-b border-dashed border-emerald-500" />
                <div className="border-b border-dashed border-emerald-400" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Empati Sorusu */}
      <div className="rounded-2xl border-2 border-dashed border-rose-400 bg-rose-50/40 p-3 space-y-1.5 break-inside-avoid">
        <div className="text-[11px] font-extrabold text-rose-900">
          💭 Empati Sorusu: {payload.empathyQuestion}
        </div>
        <div className="space-y-3.5 pt-1">
          <div className="border-b border-dashed border-rose-400" />
          <div className="border-b border-dashed border-rose-300" />
        </div>
      </div>

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Karakterin özelliklerini kanıtlarıyla bulabildim mi?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Rahat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 İpucuyla Yaptım
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Tekrar Okudum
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
