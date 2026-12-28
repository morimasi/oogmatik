import React from 'react';
import {
  DualTaskItem,
  DualTaskPayload,
} from '../../../services/offlineGenerators/dualTaskMemory';

interface DualTaskMemorySheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    dualTaskData?: DualTaskPayload;
  };
}

const renderShapeToken = (item: DualTaskItem) => {
  const color = item.memoryColor || '#4F46E5';
  if (item.memoryShape) {
    return (
      <span
        className="inline-flex items-center justify-center w-9 h-9 rounded-xl border-2 font-black text-xl bg-white shadow-sm"
        style={{ borderColor: color, color }}
      >
        {item.memoryToken}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center px-3 py-1.5 rounded-xl border-2 font-extrabold text-xs tracking-wide bg-white shadow-sm min-w-[74px]"
      style={{ borderColor: color, color }}
    >
      {item.memoryToken}
    </span>
  );
};

export const DualTaskMemorySheet: React.FC<DualTaskMemorySheetProps> = ({ data }) => {
  const payload = data.dualTaskData;
  if (!payload || !payload.sets?.length) {
    return null;
  }

  const isReverse = payload.recallOrder === 'reverse';
  const taskLabel =
    payload.taskType === 'word-color'
      ? 'Soru + Renk'
      : payload.taskType === 'syllable-digit'
      ? 'Hece + Rakam'
      : 'İşlem + Sembol';

  const memoryColLabel =
    payload.taskType === 'word-color'
      ? 'Rengi Aklında Tut'
      : payload.taskType === 'syllable-digit'
      ? 'Rakamı Aklında Tut'
      : 'Sembolü Aklında Tut';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className="rounded-2xl border-2 border-indigo-600 bg-indigo-50/70 p-4 space-y-2.5 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
              🧠
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Çift Görevli Çalışma Belleği'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-600 text-white">
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-indigo-800">
              {taskLabel} · {payload.itemCount} Öğe
            </span>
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

      {/* 3 Adım Görsel Yönerge Şeridi */}
      <div className="grid grid-cols-3 gap-2 break-inside-avoid">
        {[
          { step: '1', text: 'Sol sütundaki görevi çöz / yanıtla', bg: 'bg-slate-50 border-slate-300' },
          { step: '2', text: `Sağdaki hedefi (${payload.itemCount} adet) aklında tut`, bg: 'bg-amber-50 border-amber-300' },
          { step: '3', text: isReverse ? 'Alt kutulara TERS sırayla yaz' : 'Alt kutulara SIRAYLA yaz', bg: 'bg-emerald-50 border-emerald-300' },
        ].map((s) => (
          <div key={s.step} className={`rounded-xl border px-3 py-2 flex items-center gap-2 ${s.bg}`}>
            <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-black flex items-center justify-center shrink-0">
              {s.step}
            </span>
            <span className="text-[11px] font-semibold text-slate-800 leading-tight">{s.text}</span>
          </div>
        ))}
      </div>

      {/* Tur / Set Kartları */}
      <div className="space-y-4 print:space-y-3">
        {payload.sets.map((set) => (
          <div
            key={set.setNumber}
            className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm"
          >
            {/* Tur Başlığı */}
            <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold tracking-wide uppercase">{set.label}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isReverse ? 'bg-amber-400 text-slate-900' : 'bg-indigo-500 text-white'
                  }`}
                >
                  {isReverse ? '⇄ TERS SIRA (N → 1)' : '→ DÜZ SIRA (1 → N)'}
                </span>
              </div>
              {payload.includeTimerBox && (
                <div className="flex items-center gap-3 text-[10px] text-slate-200">
                  <span>Süre: _____ sn</span>
                  <span>Doğru İşlem: ___/{set.items.length}</span>
                  <span>Doğru Sıra: ___/{set.items.length}</span>
                </div>
              )}
            </div>

            {/* Görev Tablosu */}
            <div className="p-3">
              <div className="grid grid-cols-[36px_1fr_130px] gap-2 px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <span>#</span>
                <span>1. Görev</span>
                <span className="text-center">2. {memoryColLabel}</span>
              </div>

              <div className="divide-y divide-slate-200/80">
                {set.items.map((item) => (
                  <div
                    key={item.order}
                    className="grid grid-cols-[36px_1fr_130px] gap-2 items-center px-2 py-2"
                  >
                    <span className="w-6 h-6 rounded-lg bg-slate-100 border border-slate-300 text-[11px] font-black text-slate-700 flex items-center justify-center">
                      {item.order}
                    </span>
                    <span className="text-sm font-bold text-slate-900 tracking-wide">
                      {item.prompt}
                    </span>
                    <div className="flex justify-center">{renderShapeToken(item)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Katla-Kapat Çizgisi */}
            {payload.foldLine && (
              <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 border-y border-dashed border-slate-400 text-[9px] font-bold uppercase tracking-widest text-slate-500">
                <span>✂</span>
                <span className="flex-1 border-b border-dashed border-slate-400" />
                <span>Bu çizgiden katlayıp üstteki hedefleri kapat</span>
                <span className="flex-1 border-b border-dashed border-slate-400" />
                <span>✂</span>
              </div>
            )}

            {/* Ara Çeldirici Soru */}
            {set.distractorQuestion && (
              <div className="mx-3 mt-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-900">
                🧩 {set.distractorQuestion}
              </div>
            )}

            {/* Hatırlama Kutuları */}
            <div className="p-3 bg-slate-50/60">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wide">
                  Hatırladığın {isReverse ? 'Ters' : 'Düz'} Sıra ({set.items.length} Öğe):
                </span>
                <span className="text-[10px] font-semibold text-slate-500">
                  {isReverse ? `${set.items.length} → 1 sırasıyla yaz/çiz` : `1 → ${set.items.length} sırasıyla yaz/çiz`}
                </span>
              </div>
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${set.items.length}, minmax(0, 1fr))` }}>
                {Array.from({ length: set.items.length }, (_, idx) => {
                  const boxLabel = isReverse ? set.items.length - idx : idx + 1;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border-2 border-dashed border-indigo-400 bg-white h-14 flex flex-col items-center justify-start pt-1"
                    >
                      <span className="text-[9px] font-black text-indigo-600">
                        {boxLabel}.
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Bugünkü bellek performansım nasıldı?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Hepsini hatırladım
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Çoğunu hatırladım
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Tekrar deneyeceğim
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
