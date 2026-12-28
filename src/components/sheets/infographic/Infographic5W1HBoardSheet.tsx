import React from 'react';
import { Infographic5W1HBoardPayload } from '../../../services/offlineGenerators/infographic5W1HBoard';

interface Infographic5W1HBoardSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    fiveWOneHBoardData?: Infographic5W1HBoardPayload;
  };
}

export const Infographic5W1HBoardSheet: React.FC<Infographic5W1HBoardSheetProps> = ({ data }) => {
  const payload = data.fiveWOneHBoardData;
  if (!payload || !payload.cards?.length) return null;

  const isMinimal = payload.layoutStyle === 'minimal';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMinimal ? 'border-slate-900 bg-slate-50' : 'border-indigo-600 bg-indigo-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#4F46E5' }}
            >
              {payload.topicIcon}
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `5N1K Panosu: ${payload.topicTitle}`}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#4F46E5' }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.workMode === 'filled' ? 'Örnek Çözüm' : payload.workMode === 'blank' ? 'Boş Pano' : 'İpuçlu'}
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

      {/* Okuma Metni Kutusu */}
      {payload.includeStoryBox && (
        <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 break-inside-avoid shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
            <span>📖</span>
            <span>Okuma Metni — {payload.topicTitle}</span>
          </div>
          <p className="text-[13.5px] leading-[1.85] text-slate-900 font-medium tracking-[0.01em]">
            {payload.storyText}
          </p>
        </div>
      )}

      {/* 2x3 Renk Kodlu 5N1K Kartları */}
      <div className="grid grid-cols-2 gap-3 break-inside-avoid">
        {payload.cards.map((card) => (
          <div
            key={card.key}
            className="rounded-2xl border-2 p-3.5 flex flex-col justify-between min-h-[126px] shadow-sm"
            style={{ borderColor: card.color, backgroundColor: card.softBg }}
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-7 h-7 rounded-lg text-white text-sm flex items-center justify-center shrink-0 shadow-sm"
                    style={{ backgroundColor: card.color }}
                  >
                    {card.icon}
                  </span>
                  <span
                    className="text-sm font-black uppercase tracking-wider"
                    style={{ color: card.color }}
                  >
                    {card.label}
                  </span>
                </div>
                {!card.isBlank && payload.workMode === 'guided' && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/90 border border-slate-300 text-slate-600 uppercase">
                    Örnek
                  </span>
                )}
              </div>

              {payload.includeHintQuestions && (
                <p className="text-[10.5px] font-medium text-slate-600 italic pl-9">
                  {card.hintQuestion}
                </p>
              )}
            </div>

            <div className="mt-2.5 pt-2 border-t border-slate-300/60">
              {card.isBlank || !card.answer ? (
                <div className="space-y-4 pt-1">
                  <div className="border-b border-dashed border-slate-500" />
                  <div className="border-b border-dashed border-slate-400" />
                </div>
              ) : (
                <p className="text-xs font-bold text-slate-900 leading-snug">{card.answer}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Ana Fikir / Özet Kutusu */}
      {payload.includeSummaryBox && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3.5 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            📝 Tek Cümlelik Özet (Tüm 5N1K yanıtlarını birleştir):
          </div>
          {payload.workMode === 'filled' && payload.summarySample ? (
            <p className="text-xs font-semibold text-slate-800 leading-relaxed">{payload.summarySample}</p>
          ) : (
            <div className="space-y-4 pt-1">
              <div className="border-b border-slate-300" />
              <div className="border-b border-slate-300" />
            </div>
          )}
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Tüm 5N1K sorularını kolayca bulabildim mi?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Hepsini Buldum
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Çoğunu Buldum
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
