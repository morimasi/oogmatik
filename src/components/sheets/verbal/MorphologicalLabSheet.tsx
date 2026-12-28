import React from 'react';
import { MorphologicalLabPayload } from '../../../services/offlineGenerators/morphologicalLab';

interface MorphologicalLabSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    morphologicalLabData?: MorphologicalLabPayload;
  };
}

export const MorphologicalLabSheet: React.FC<MorphologicalLabSheetProps> = ({ data }) => {
  const payload = data.morphologicalLabData;
  if (!payload || !payload.items?.length) return null;

  const focusLabel =
    payload.focusSuffixType === 'yapim'
      ? 'Yapım Eki'
      : payload.focusSuffixType === 'cekim'
      ? 'Çekim Eki'
      : 'Karma (Yapım + Çekim)';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className="rounded-2xl border-2 border-indigo-600 bg-indigo-50/70 p-4 space-y-2.5 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
              🧩
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Morfolojik Kök & Ek Laboratuvarı'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-600 text-white">
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-indigo-900">{focusLabel}</span>
          </div>
        </div>

        {/* Öğrenci Bilgi Şeridi */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-indigo-200 text-[11px] text-slate-700">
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

      {/* Kök + Ek Analiz Tablosu */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm">
        <div className="bg-slate-900 text-white px-4 py-2 grid grid-cols-[28px_1.1fr_0.9fr_0.9fr_1.4fr] gap-2 text-[10px] font-extrabold uppercase tracking-wider">
          <span>#</span>
          <span>Kelime</span>
          <span className="text-sky-300">Kök</span>
          <span className="text-amber-300">Ek(ler)</span>
          <span>Anlam İpucu</span>
        </div>
        <div className="divide-y divide-slate-200">
          {payload.items.map((item, idx) => (
            <div
              key={item.word}
              className="grid grid-cols-[28px_1.1fr_0.9fr_0.9fr_1.4fr] gap-2 items-center px-4 py-2.5 text-xs"
            >
              <span className="w-5 h-5 rounded-md bg-slate-100 border border-slate-300 text-[10px] font-black flex items-center justify-center">
                {idx + 1}
              </span>
              <div className="font-black text-slate-900">
                {payload.showSyllableColoring ? (
                  <span>
                    <span className="text-sky-700">{item.root}</span>
                    <span className="text-slate-400 mx-0.5">·</span>
                    <span className="text-amber-700">{item.suffix.replace(/^-/, '')}</span>
                  </span>
                ) : (
                  item.word
                )}
              </div>
              <div className="h-7 rounded-lg border-2 border-dashed border-sky-300 bg-sky-50/40" />
              <div className="h-7 rounded-lg border-2 border-dashed border-amber-300 bg-amber-50/40" />
              <div className="text-[11px] text-slate-700 font-medium leading-snug">
                {item.meaningHint}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Kelime Bankası */}
      {payload.includeSentenceContext && payload.includeWordBank && (
        <div className="rounded-xl border border-dashed border-indigo-400 bg-indigo-50/40 px-3 py-2 flex items-center gap-2 flex-wrap break-inside-avoid">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-900">
            🗂️ Kelime Bankası:
          </span>
          {payload.items.map((item) => (
            <span
              key={item.word}
              className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-[11px] font-bold text-slate-800"
            >
              {item.word}
            </span>
          ))}
        </div>
      )}

      {/* Bağlam İçinde Kullanım */}
      {payload.includeSentenceContext && (
        <div className="rounded-2xl border-2 border-slate-300 bg-white p-3.5 space-y-2 break-inside-avoid shadow-sm">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 pb-1 border-b border-slate-200">
            📝 Bağlam İçinde Kullanım (Doğru kelimeyi boşluğa yaz)
          </div>
          <div className="space-y-2.5">
            {payload.items.map((item, idx) => (
              <p key={item.word} className="text-xs font-medium text-slate-900 leading-relaxed">
                <strong className="text-indigo-700">{idx + 1}.</strong>{' '}
                {item.sentence.replace('_____', '__________________')}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Öğretmen Cevap Anahtarı */}
      {payload.showAnswerKey && (
        <div className="rounded-xl border border-dashed border-slate-400 bg-slate-50 px-3 py-1.5 flex items-center justify-between text-[10px] text-slate-600 break-inside-avoid">
          <span className="font-bold text-slate-800 uppercase tracking-wider">Cevap Anahtarı:</span>
          <div className="flex items-center gap-3 font-mono font-bold flex-wrap">
            {payload.items.map((it, i) => (
              <span key={it.word}>
                {i + 1}:{it.root}+{it.suffix}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Kök ve ekleri ayırmak nasıldı?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Rahat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 İpucuyla Yaptım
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
