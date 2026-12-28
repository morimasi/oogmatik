import React from 'react';
import { InfographicVocabTreePayload } from '../../../services/offlineGenerators/infographicVocabTree';

interface InfographicVocabTreeSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    vocabTreeData?: InfographicVocabTreePayload;
  };
}

export const InfographicVocabTreeSheet: React.FC<InfographicVocabTreeSheetProps> = ({ data }) => {
  const payload = data.vocabTreeData;
  if (!payload || !payload.leaves?.length) return null;

  const isMinimal = payload.layoutStyle === 'minimal';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMinimal ? 'border-slate-900 bg-slate-50' : 'border-emerald-700 bg-emerald-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#047857' }}
            >
              🌳
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `Kelime Ağacı: ${payload.rootWord}`}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#047857' }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.leaves.length} Yaprak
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

      {/* Yaprak Taç Alanı + Gövde + Kök */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 break-inside-avoid shadow-sm flex flex-col items-center gap-3">
        <div className="grid grid-cols-2 gap-3 w-full">
          {payload.leaves.map((leaf, idx) => {
            const showWord =
              payload.workMode === 'filled' || (payload.workMode === 'guided' && idx < 2);
            return (
              <div
                key={idx}
                className={`rounded-2xl border-2 p-3 space-y-1.5 ${
                  isMinimal
                    ? 'border-slate-800 bg-slate-50'
                    : 'border-emerald-500 bg-emerald-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                    <span>🍃</span>
                    {showWord && leaf.word ? leaf.word : '________________'}
                  </span>
                  {leaf.suffix && (
                    <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-white border border-emerald-300 text-emerald-800">
                      {leaf.suffix}
                    </span>
                  )}
                </div>
                <p className="text-[10.5px] text-slate-700 font-medium leading-snug">
                  {leaf.meaning}
                </p>
              </div>
            );
          })}
        </div>

        {/* Ağaç Gövdesi (Bağlantı) */}
        <div className="w-8 h-6 rounded-b-lg bg-amber-800/80 border-x-2 border-amber-900" />

        {/* Kök Kutusu */}
        <div className="w-full max-w-[340px] rounded-2xl border-4 border-amber-700 bg-amber-50 p-3 text-center shadow-sm">
          <div className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-800">
            Kök Kelime
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-wide mt-0.5">
            {payload.rootIcon} {payload.rootWord}
          </div>
          <div className="text-[11px] font-semibold text-amber-900 mt-0.5">
            {payload.rootMeaning}
          </div>
        </div>
      </div>

      {/* Cümle Kurma Kutusu */}
      {payload.includeSentenceBox && (
        <div className="rounded-2xl border-2 border-dashed border-emerald-500 bg-emerald-50/40 p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
            📝 Yapraklardan 2 kelime seç ve her biriyle birer cümle kur:
          </div>
          <div className="space-y-4 pt-1">
            <div className="border-b border-dashed border-emerald-600" />
            <div className="border-b border-dashed border-emerald-500" />
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Aynı kökten türeyen kelimeleri bulabildim mi?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Hepsini Buldum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Çoğunu Buldum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Kontrol Ettim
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
