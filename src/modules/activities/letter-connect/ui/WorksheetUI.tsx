import React from 'react';
import { LetterConnectDataItem } from '../types';

interface LetterConnectSheetProps {
  data: Record<string, unknown>;
}

export const LetterConnectSheet: React.FC<LetterConnectSheetProps> = ({ data }) => {
  const {
    title = 'Harf Bağlama',
    instruction,
    pedagogicalNote,
    items = [],
    difficulty = 'Orta',
    activityMode = 'standard',
    includeTraceBox = true,
    showAnswerKey = false,
    includeSelfEval = true,
  } = (data || {}) as Record<string, unknown>;
  const typedTitle = String(title);
  const typedInstruction = instruction != null ? String(instruction) : undefined;
  const typedPedagogicalNote = pedagogicalNote != null ? String(pedagogicalNote) : undefined;
  const typedDifficulty = String(difficulty);
  const typedActivityMode = String(activityMode);
  const typedIncludeSelfEval = Boolean(includeSelfEval);
  const typedShowAnswerKey = Boolean(showAnswerKey);
  const typedIncludeTraceBox = Boolean(includeTraceBox);
  const typedItems = (items as LetterConnectDataItem[]) || [];

  const isMono = typedActivityMode === 'mono';
  const isPastel = typedActivityMode === 'pastel' || typedActivityMode === 'girl';
  const accent = isMono ? '#0F172A' : isPastel ? '#DB2777' : '#4F46E5';
  const softBg = isMono ? '#F8FAFC' : isPastel ? '#FDF2F8' : '#EEF2FF';
  const boxSize = typedItems.length >= 11 ? 'h-9 w-12 text-lg' : typedItems.length >= 9 ? 'h-10 w-14 text-xl' : 'h-11 w-14 text-2xl';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className="rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid"
        style={{ borderColor: accent, backgroundColor: softBg }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: accent }}
            >
              🔗
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {typedTitle}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{typedInstruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: accent }}
            >
              {typedDifficulty}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {typedItems.length} Eşleştirme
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

      <div className="rounded-2xl border-2 border-slate-300 bg-white px-8 py-4 break-inside-avoid shadow-sm">
        <div className="grid grid-cols-[1fr_110px_1fr] items-center mb-2 pb-1.5 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
          <span className="text-center">1. Sütun</span>
          <span className="text-center">Çizgi Çiz</span>
          <span className="text-center">2. Sütun</span>
        </div>

        <div className="space-y-2.5">
          {typedItems.map((item: LetterConnectDataItem, idx: number) => (
            <div key={item.id || idx} className="grid grid-cols-[1fr_110px_1fr] items-center">
              {/* Sol Kutu */}
              <div className="flex items-center justify-end gap-3">
                <span className="text-[10px] font-black text-slate-400 w-5 text-right">{idx + 1}.</span>
                <div
                  className={`${boxSize} rounded-xl border-2 bg-white flex items-center justify-center font-black shadow-sm`}
                  style={{ borderColor: accent, color: accent }}
                >
                  {item.leftItem}
                </div>
                <div
                  className="w-4 h-4 rounded-full border-2 bg-white"
                  style={{ borderColor: accent }}
                />
              </div>

              {/* Çizim Koridoru */}
              <div className="h-full flex items-center justify-center">
                <div className="w-full border-b border-dotted border-slate-200" />
              </div>

              {/* Sağ Kutu */}
              <div className="flex items-center justify-start gap-3">
                <div className="w-4 h-4 rounded-full border-2 border-slate-500 bg-white" />
                <div className={`${boxSize} rounded-xl border-2 border-slate-400 bg-slate-50 flex items-center justify-center font-black text-slate-900 shadow-sm`}>
                  {item.rightItem}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {typedIncludeTraceBox && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-2 break-inside-avoid">
          <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-800">
            ✏️ Pekiştirme: Eşleştirdiğin 4 harf çiftini yan yana yaz (Örnek: A - a)
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-10 rounded-xl border border-slate-300 bg-white flex items-end justify-center pb-1.5 text-[10px] text-slate-300 font-bold">
                _____ - _____
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Öğretmen Cevap Anahtarı */}
      {typedShowAnswerKey && (
        <div className="rounded-xl border border-dashed border-slate-400 bg-slate-50 px-3 py-1.5 flex items-center justify-between text-[10px] text-slate-600 break-inside-avoid">
          <span className="font-bold text-slate-800 uppercase tracking-wider">Cevap Anahtarı:</span>
          <div className="flex items-center gap-3 font-mono font-bold flex-wrap">
            {typedItems.map((item: LetterConnectDataItem, idx: number) => (
              <span key={idx}>
                {item.leftItem}↔{item.rightItem || String(item.leftItem).toLocaleLowerCase('tr')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {typedIncludeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Harfleri doğru eşleştirdim mi?</span>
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

        {typedPedagogicalNote && (
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
            <strong className="font-bold text-slate-900">Öğretmen Notu:</strong> {typedPedagogicalNote}
          </div>
        )}
      </div>
    </div>
  );
};
