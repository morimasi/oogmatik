import React from 'react';
import { PerspectiveSwitcherPayload } from '../../../services/offlineGenerators/perspectiveSwitcher';

interface PerspectiveSwitcherSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    perspectiveData?: PerspectiveSwitcherPayload;
  };
}

export const PerspectiveSwitcherSheet: React.FC<PerspectiveSwitcherSheetProps> = ({ data }) => {
  const payload = data.perspectiveData;
  if (!payload || !payload.characters?.length) return null;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className="rounded-2xl border-2 border-purple-600 bg-purple-50/70 p-4 space-y-2.5 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
              🎭
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Bakış Açısı Değiştirme'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-purple-600 text-white">
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-purple-900">
              {payload.characters.length} Karakter · Empati
            </span>
          </div>
        </div>

        {/* Öğrenci Bilgi Şeridi */}
        <div className="grid grid-cols-3 gap-4 pt-2 border-t border-purple-200 text-[11px] text-slate-700">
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

      {/* Ortak Olay Sahnesi */}
      <div className="rounded-2xl border-2 border-slate-900 bg-slate-900 text-white p-4 break-inside-avoid shadow-sm flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
          {payload.scenarioIcon}
        </div>
        <div>
          <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-purple-300 mb-0.5">
            Ortak Olay — {payload.scenarioTitle}
          </div>
          <p className="text-[13px] font-semibold leading-relaxed text-white">
            {payload.sharedEvent}
          </p>
        </div>
      </div>

      {/* Karakter Kartları */}
      <div className="space-y-3 print:space-y-2.5">
        {payload.characters.map((ch, idx) => (
          <div
            key={ch.name}
            className="rounded-2xl border-2 p-3.5 break-inside-avoid shadow-sm space-y-2.5"
            style={{ borderColor: ch.color, backgroundColor: ch.softBg }}
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-10 h-10 rounded-xl text-white text-xl flex items-center justify-center shrink-0 shadow-sm"
                  style={{ backgroundColor: ch.color }}
                >
                  {ch.icon}
                </div>
                <div>
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
                    {idx + 1}. Karakter Gözünden
                  </div>
                  <div className="text-sm font-black text-slate-900">{ch.name}</div>
                </div>
              </div>

              {payload.includeEmotionTag && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9.5px] font-bold uppercase text-slate-500 mr-1">
                    Duygusu:
                  </span>
                  {ch.emotions.map((em) => (
                    <span
                      key={em}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-slate-300 text-[10.5px] font-bold text-slate-800"
                    >
                      <span className="w-3 h-3 rounded-sm border border-slate-400 inline-block" />
                      {em}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Konuşma / Düşünce Alanı */}
            <div className="rounded-xl bg-white border border-slate-300 p-3 space-y-3.5">
              {payload.includeStarterSentence && (
                <p className="text-[11px] font-bold italic" style={{ color: ch.color }}>
                  “{ch.starterSentence}”
                </p>
              )}
              <div className="border-b border-dashed border-slate-400 h-3" />
              <div className="border-b border-dashed border-slate-400 h-3" />
              <div className="border-b border-dashed border-slate-300 h-3" />
            </div>
          </div>
        ))}
      </div>

      {/* Kelime Bankası */}
      {payload.showWordBank && payload.wordBank.length > 0 && (
        <div className="rounded-2xl border-2 border-dashed border-purple-400 bg-purple-50/40 p-3 space-y-2 break-inside-avoid">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-900">
            📚 Yardımcı Kelime Bankası (Cümlelerinde kullanabilirsin)
          </div>
          <div className="flex flex-wrap gap-2">
            {payload.wordBank.map((w) => (
              <span
                key={w}
                className="px-2.5 py-1 rounded-lg bg-white border border-purple-200 text-[11px] font-bold text-slate-800 shadow-sm"
              >
                {w}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Ortak Çözüm Köprüsü */}
      {payload.includeBridgeQuestion && (
        <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50/50 p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold text-emerald-900">
            🤝 Empati & Çözüm Köprüsü: {payload.bridgeQuestion}
          </div>
          <div className="space-y-4 pt-1">
            <div className="border-b border-dashed border-emerald-500" />
            <div className="border-b border-dashed border-emerald-400" />
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Başkasının gözünden düşünmek nasıldı?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Anlayabildim
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Biraz Düşündüm
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Farklı Açılar Keşfettim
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
