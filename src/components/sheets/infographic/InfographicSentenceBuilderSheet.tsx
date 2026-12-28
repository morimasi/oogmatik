import React from 'react';
import { InfographicSentenceBuilderPayload } from '../../../services/offlineGenerators/infographicSentenceBuilder';

interface InfographicSentenceBuilderSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    sentenceBuilderData?: InfographicSentenceBuilderPayload;
  };
}

export const InfographicSentenceBuilderSheet: React.FC<InfographicSentenceBuilderSheetProps> = ({
  data,
}) => {
  const payload = data.sentenceBuilderData;
  if (!payload || !payload.rows?.length) return null;

  const isMinimal = payload.layoutStyle === 'minimal';
  const [c1, c2, c3] = payload.colLabels;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMinimal ? 'border-slate-900 bg-slate-50' : 'border-amber-600 bg-amber-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#D97706' }}
            >
              🧱
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Cümle Kurma Panosu'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#D97706' }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.rows.length} Cümle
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

      {/* Renkli Öge Rehberi */}
      <div className="grid grid-cols-3 gap-2.5 break-inside-avoid">
        <div className="rounded-xl border-2 border-sky-400 bg-sky-50 px-3 py-1.5 text-center text-[10.5px] font-black uppercase text-sky-900">
          {c1}
        </div>
        <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-3 py-1.5 text-center text-[10.5px] font-black uppercase text-amber-900">
          {c2}
        </div>
        <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 px-3 py-1.5 text-center text-[10.5px] font-black uppercase text-emerald-900">
          {c3}
        </div>
      </div>

      {/* Cümle Satırları */}
      <div className="space-y-2.5">
        {payload.rows.map((row, idx) => (
          <div
            key={idx}
            className="rounded-2xl border-2 border-slate-300 bg-white p-3 space-y-2.5 shadow-sm break-inside-avoid"
          >
            {payload.includeWordTiles && (
              <div className="grid grid-cols-[26px_1fr_14px_1fr_14px_1fr] items-center gap-1.5">
                <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-black flex items-center justify-center">
                  {idx + 1}
                </span>
                <div className="rounded-xl border-2 border-sky-400 bg-sky-50 px-2.5 py-1.5 text-center text-xs font-extrabold text-sky-950">
                  {row.subject}
                </div>
                <span className="text-center text-slate-400 font-black">+</span>
                <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-2.5 py-1.5 text-center text-xs font-extrabold text-amber-950">
                  {row.middle}
                </div>
                <span className="text-center text-slate-400 font-black">+</span>
                <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-center text-xs font-extrabold text-emerald-950">
                  {row.verb}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="flex-1 h-8 border-b-2 border-dashed border-slate-400 flex items-end justify-start pl-1 pb-0.5 text-[10px] font-bold text-slate-300">
                Cümle {idx + 1}:
              </div>
              {payload.includePunctuationHint && (
                <div className="flex items-center gap-2 shrink-0 text-[9.5px] font-bold text-slate-600">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 bg-slate-50">
                    <span className="w-2.5 h-2.5 rounded-sm border border-slate-400 inline-block" /> Büyük Harf
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 bg-slate-50">
                    <span className="w-2.5 h-2.5 rounded-sm border border-slate-400 inline-block" /> Nokta ({row.punctuation})
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Kurallı ve anlamlı cümleler kurabildim mi?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Hepsini Yazdım
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Kontrol Ettim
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
