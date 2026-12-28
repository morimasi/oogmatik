import React from 'react';
import { ExecutivePlannerPayload } from '../../../services/offlineGenerators/executivePlannerLab';

interface ExecutivePlannerLabSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    executivePlannerData?: ExecutivePlannerPayload;
  };
}

export const ExecutivePlannerLabSheet: React.FC<ExecutivePlannerLabSheetProps> = ({ data }) => {
  const payload = data.executivePlannerData;
  if (!payload || !payload.tasks?.length) {
    return null;
  }

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className="rounded-2xl border-2 border-teal-600 bg-teal-50/70 p-4 space-y-2.5 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
              📋
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Adım Adım Planlama & Hata Ayıklama'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-600 text-white">
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-teal-800">
              {payload.tasks.length} Senaryo · {payload.errorCount} Hedef Hata
            </span>
          </div>
        </div>

        {/* Öğrenci Bilgi Şeridi */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-teal-200 text-[11px] text-slate-700">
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

      {/* Yürütücü İşlev Strateji Döngüsü */}
      {payload.includeFlowDiagram && (
        <div className="grid grid-cols-4 gap-2 break-inside-avoid">
          {[
            { num: '1', label: 'DUR', desc: 'Tüm adımları oku', bg: 'bg-rose-50 border-rose-300 text-rose-800' },
            { num: '2', label: 'HATA BUL', desc: 'Mantıksızı işaretle', bg: 'bg-amber-50 border-amber-300 text-amber-800' },
            { num: '3', label: 'SIRALA', desc: '1→2→3 numara ver', bg: 'bg-sky-50 border-sky-300 text-sky-800' },
            { num: '4', label: 'KONTROL ET', desc: 'Baştan tekrar oku', bg: 'bg-emerald-50 border-emerald-300 text-emerald-800' },
          ].map((item) => (
            <div key={item.num} className={`rounded-xl border px-3 py-2 flex items-center gap-2 ${item.bg}`}>
              <span className="w-6 h-6 rounded-full bg-white border border-current text-[11px] font-black flex items-center justify-center shrink-0">
                {item.num}
              </span>
              <div className="leading-tight">
                <div className="text-[10px] font-extrabold tracking-wide">{item.label}</div>
                <div className="text-[9px] opacity-80">{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Senaryo Kartları */}
      <div className="space-y-4 print:space-y-3">
        {payload.tasks.map((task, tIdx) => {
          const correctCount = task.steps.length - task.targetErrorCount;
          return (
            <div
              key={task.key}
              className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm"
            >
              {/* Kart Başlığı */}
              <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base">{task.icon}</span>
                  <span className="text-xs font-extrabold tracking-wide">
                    {tIdx + 1}. Görev: {task.title}
                  </span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-slate-900">
                  {task.targetErrorCount} Mantık Hatası Gizli
                </span>
              </div>

              {/* Adım Tablosu */}
              <div className="p-3">
                <div className="grid grid-cols-[44px_1fr_92px] gap-2 px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <span className="text-center">Sıra</span>
                  <span>Adım Açıklaması (Karışık)</span>
                  <span className="text-center">Durum</span>
                </div>

                <div className="divide-y divide-slate-200/80">
                  {task.steps.map((step) => (
                    <div
                      key={step.id}
                      className="grid grid-cols-[44px_1fr_92px] gap-2 items-center px-2 py-2"
                    >
                      <div className="flex justify-center">
                        <div className="w-8 h-8 rounded-full border-2 border-slate-400 bg-slate-50 flex items-center justify-center text-[10px] font-bold text-slate-400">
                          &nbsp;
                        </div>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 leading-snug">
                        <span className="inline-block w-5 text-teal-700 font-black">{step.label})</span>
                        {step.text}
                      </div>
                      <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-slate-600">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-slate-300 bg-slate-50">
                          <span className="w-3 h-3 rounded-sm border border-slate-400 bg-white inline-block" />
                          Hata
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Sıralı Akış Zinciri */}
                {payload.includeFlowDiagram && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wide">
                      Doğru Sıra Zinciri:
                    </span>
                    {Array.from({ length: Math.max(2, correctCount) }, (_, idx) => (
                      <React.Fragment key={idx}>
                        <div className="flex items-center gap-1">
                          <span className="w-8 h-8 rounded-lg border-2 border-dashed border-teal-500 bg-teal-50/40 flex items-center justify-center text-[10px] font-black text-teal-700">
                            {idx + 1}
                          </span>
                        </div>
                        {idx < Math.max(2, correctCount) - 1 && (
                          <span className="text-slate-400 font-bold text-xs">→</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}

                {/* Hata Düzeltme Kutusu */}
                {payload.includeCorrectionBox && (
                  <div className="mt-3 rounded-xl bg-amber-50/60 border border-amber-200 p-2.5 space-y-2">
                    <div className="text-[10px] font-extrabold text-amber-900 uppercase tracking-wider">
                      Bulduğun Hataları Düzelt (Harfini yazıp doğrusunu açıkla)
                    </div>
                    {Array.from({ length: task.targetErrorCount }, (_, idx) => (
                      <div key={idx} className="grid grid-cols-[60px_1fr] gap-2 items-center text-[11px]">
                        <div className="h-6 rounded-md border border-dashed border-amber-400 bg-white flex items-center justify-center text-[10px] font-bold text-amber-700">
                          {idx + 1}) ___
                        </div>
                        <div className="h-6 border-b border-dashed border-slate-400" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Planlama ve hata bulma nasıl geçti?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Tüm hataları buldum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Sıralamayı kontrol ettim
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 İpucuyla tamamladım
              </span>
            </div>
          </div>
        )}

        {data.pedagogicalNote && (
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
            <strong className="font-bold text-slate-900">Öğretmen Notu:</strong> {data.pedagogicalNote}
          </div>
        )}
      </div>
    </div>
  );
};
