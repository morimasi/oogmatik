import React from 'react';
import { PhonemeContrastPayload } from '../../../services/offlineGenerators/phonemeContrastStudio';

interface PhonemeContrastStudioSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    phonemeContrastData?: PhonemeContrastPayload;
  };
}

const HighlightWord: React.FC<{ word: string; a: string; b: string; enabled: boolean }> = ({
  word,
  a,
  b,
  enabled,
}) => {
  if (!enabled) return <span>{word}</span>;
  const la = a.toLocaleLowerCase('tr');
  const lb = b.toLocaleLowerCase('tr');
  return (
    <>
      {Array.from(word).map((ch, idx) => {
        const lower = ch.toLocaleLowerCase('tr');
        if (lower === la) {
          return (
            <span key={idx} className="text-sky-700 font-black underline decoration-sky-400 decoration-2 underline-offset-2">
              {ch}
            </span>
          );
        }
        if (lower === lb) {
          return (
            <span key={idx} className="text-rose-700 font-black underline decoration-rose-400 decoration-2 underline-offset-2">
              {ch}
            </span>
          );
        }
        return <span key={idx}>{ch}</span>;
      })}
    </>
  );
};

export const PhonemeContrastStudioSheet: React.FC<PhonemeContrastStudioSheetProps> = ({ data }) => {
  const payload = data.phonemeContrastData;
  if (!payload || !payload.pairs?.length) return null;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className="rounded-2xl border-2 border-sky-700 bg-sky-50/70 p-4 space-y-2.5 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-sky-700 text-white flex items-center justify-center text-lg font-black shrink-0 shadow-sm">
              {payload.letterA}/{payload.letterB}
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Karıştırılan Harf & Ses Çiftleri'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-sky-700 text-white">
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-sky-900">
              {payload.pairs.length} Minimal Çift
            </span>
          </div>
        </div>

        {/* Öğrenci Bilgi Şeridi */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-sky-200 text-[11px] text-slate-700">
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

      {/* Renk Kodu Referansı */}
      <div className="grid grid-cols-2 gap-3 break-inside-avoid">
        <div className="rounded-xl border-2 border-sky-300 bg-sky-50/50 px-4 py-2 flex items-center justify-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-sky-600 text-white font-black text-xl flex items-center justify-center shadow-sm">
            {payload.letterA}
          </span>
          <span className="text-xs font-extrabold text-sky-900 uppercase tracking-wide">
            {payload.letterA.toLocaleUpperCase('tr')} Sesi / Harfi (Mavi)
          </span>
        </div>
        <div className="rounded-xl border-2 border-rose-300 bg-rose-50/50 px-4 py-2 flex items-center justify-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-rose-600 text-white font-black text-xl flex items-center justify-center shadow-sm">
            {payload.letterB}
          </span>
          <span className="text-xs font-extrabold text-rose-900 uppercase tracking-wide">
            {payload.letterB.toLocaleUpperCase('tr')} Sesi / Harfi (Kırmızı)
          </span>
        </div>
      </div>

      {/* Minimal Çift Kartları */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm">
        <div className="bg-slate-900 text-white px-4 py-2 grid grid-cols-[32px_1fr_240px] gap-3 text-[10px] font-extrabold uppercase tracking-wider">
          <span>#</span>
          <span>Anlam İpucu</span>
          <span className="text-center">Doğru Kelimeyi Daire İçine Al</span>
        </div>
        <div className="divide-y divide-slate-200">
          {payload.pairs.map((p, idx) => (
            <div
              key={idx}
              className="grid grid-cols-[32px_1fr_240px] gap-3 items-center px-4 py-2.5"
            >
              <span className="w-6 h-6 rounded-lg bg-slate-100 border border-slate-300 text-[11px] font-black flex items-center justify-center">
                {idx + 1}
              </span>
              <span className="text-xs font-semibold text-slate-900">{p.hint}</span>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border-2 border-slate-300 bg-slate-50 px-2 py-1.5 text-center text-sm font-bold text-slate-900">
                  <HighlightWord
                    word={p.optA}
                    a={payload.letterA}
                    b={payload.letterB}
                    enabled={payload.highlightTargetLetters}
                  />
                </div>
                <div className="rounded-xl border-2 border-slate-300 bg-slate-50 px-2 py-1.5 text-center text-sm font-bold text-slate-900">
                  <HighlightWord
                    word={p.optB}
                    a={payload.letterA}
                    b={payload.letterB}
                    enabled={payload.highlightTargetLetters}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Alt Yazma Pekiştirme Alanı */}
      {payload.includePracticeLine && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-2 break-inside-avoid">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-800">
            ✏️ Seçtiğin 3 doğru kelimeyi özenle yaz:
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-10 rounded-xl border border-slate-300 bg-white flex items-end px-3 pb-1.5">
                <span className="text-[10px] font-bold text-slate-400 mr-1.5">{n}.</span>
                <span className="flex-1 border-b border-dashed border-slate-400" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">
              {payload.letterA} ve {payload.letterB} harflerini ayırt edebildim mi?
            </span>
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
