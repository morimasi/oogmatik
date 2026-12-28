import React from 'react';
import { InferenceDetectivePayload } from '../../../services/offlineGenerators/inferenceDetective';

interface InferenceDetectiveSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    inferenceDetectiveData?: InferenceDetectivePayload;
  };
}

export const InferenceDetectiveSheet: React.FC<InferenceDetectiveSheetProps> = ({ data }) => {
  const payload = data.inferenceDetectiveData;
  if (!payload || !payload.cases?.length) return null;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className="rounded-2xl border-2 border-amber-600 bg-amber-50/70 p-4 space-y-2.5 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
              🕵️
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Çıkarım & İpucu Dedektifi'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-600 text-white">
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-amber-900">
              {payload.cases.length} Vaka Dosyası
            </span>
          </div>
        </div>

        {/* Öğrenci Bilgi Şeridi */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-amber-200 text-[11px] text-slate-700">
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

      {/* Dedektif Formül Şeridi */}
      <div className="rounded-xl bg-slate-900 text-white px-4 py-2 flex items-center justify-center gap-3 text-[11px] font-bold break-inside-avoid">
        <span className="px-2.5 py-0.5 rounded-lg bg-amber-500 text-slate-900">📖 Metindeki İpucu</span>
        <span className="text-amber-400 text-sm">+</span>
        <span className="px-2.5 py-0.5 rounded-lg bg-sky-500 text-white">🧠 Ön Bilgim</span>
        <span className="text-amber-400 text-sm">=</span>
        <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500 text-slate-900">🔍 Güçlü Çıkarımım</span>
      </div>

      {/* Vaka Kartları */}
      <div className="space-y-3 print:space-y-2">
        {payload.cases.map((c, idx) => (
          <div
            key={c.id}
            className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm"
          >
            <div className="bg-slate-100 border-b border-slate-200 px-3.5 py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-600 text-white text-[11px] font-black flex items-center justify-center">
                  {idx + 1}
                </span>
                <span className="text-xs font-extrabold text-slate-900">
                  Vaka #{idx + 1}: {c.title}
                </span>
              </div>
              {payload.showConfidenceMeter && (
                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                  <span>Eminlik:</span>
                  <span className="text-amber-500 tracking-widest">☆☆☆</span>
                </div>
              )}
            </div>

            <div className="p-3 space-y-2.5">
              {/* Hikaye Metni */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                <p className="text-xs font-semibold text-slate-900 leading-relaxed">{c.story}</p>
                <p className="text-[10.5px] font-bold text-amber-800 mt-1">❓ {c.question}</p>
              </div>

              {/* 2 veya 3 Sütunlu Çıkarım Formülü */}
              <div
                className={`grid gap-2 ${
                  payload.includePriorKnowledge ? 'grid-cols-3' : 'grid-cols-2'
                }`}
              >
                {/* İpucu */}
                <div className="rounded-xl border border-amber-300 bg-amber-50/40 p-2">
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-amber-900 mb-1">
                    📖 Metindeki İpucu
                  </div>
                  {payload.clueHighlight ? (
                    <p className="text-[11px] font-semibold text-slate-800 leading-snug">
                      “{c.clue}”
                    </p>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <div className="border-b border-dashed border-amber-400" />
                      <div className="border-b border-dashed border-amber-300" />
                    </div>
                  )}
                </div>

                {/* Ön Bilgi */}
                {payload.includePriorKnowledge && (
                  <div className="rounded-xl border border-sky-300 bg-sky-50/40 p-2">
                    <div className="text-[9px] font-extrabold uppercase tracking-wider text-sky-900 mb-1">
                      🧠 Ön Bilgim
                    </div>
                    <p className="text-[9.5px] italic text-sky-800 mb-1">{c.priorKnowledgeHint}</p>
                    <div className="border-b border-dashed border-sky-400 h-3" />
                  </div>
                )}

                {/* Çıkarımım */}
                <div className="rounded-xl border border-emerald-400 bg-emerald-50/40 p-2">
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-900 mb-1">
                    🔍 Çıkarımım
                  </div>
                  <div className="space-y-3 pt-1">
                    <div className="border-b border-dashed border-emerald-500" />
                    <div className="border-b border-dashed border-emerald-400" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Doğrulama Kutusu (Hybrid Mod) */}
      {payload.responseFormat === 'hybrid' && (
        <div className="rounded-2xl border-2 border-dashed border-amber-500 bg-amber-50/40 p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
            🛡️ Kanıt & Doğrulama: En emin olduğun vakanın numarasını yaz ve nedenini kısaca açıkla:
          </div>
          <div className="grid grid-cols-[90px_1fr] gap-2 items-center">
            <div className="h-7 rounded-lg border border-amber-400 bg-white flex items-center justify-center text-[10px] font-bold text-amber-800">
              Vaka # ___
            </div>
            <div className="border-b border-dashed border-slate-400 h-6" />
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">İpuçlarını birleştirip çıkarım yapabildim mi?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Kolay
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Biraz Düşündüm
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 İpucuyla Çözdüm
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
