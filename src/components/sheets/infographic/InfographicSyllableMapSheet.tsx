import React from 'react';
import { InfographicSyllableMapPayload } from '../../../services/offlineGenerators/infographicSyllableMap';

interface InfographicSyllableMapSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    syllableMapData?: InfographicSyllableMapPayload;
  };
}

const SYL_COLORS = [
  { border: '#0284C7', bg: '#E0F2FE', text: '#0369A1' },
  { border: '#D97706', bg: '#FEF3C7', text: '#B45309' },
  { border: '#059669', bg: '#D1FAE5', text: '#047857' },
  { border: '#7C3AED', bg: '#EDE9FE', text: '#6D28D9' },
];

export const InfographicSyllableMapSheet: React.FC<InfographicSyllableMapSheetProps> = ({ data }) => {
  const payload = data.syllableMapData;
  if (!payload || !payload.words?.length) return null;

  const isMinimal = payload.layoutStyle === 'minimal';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMinimal ? 'border-slate-900 bg-slate-50' : 'border-sky-700 bg-sky-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#0369A1' }}
            >
              🧩
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Hece Haritası İnfografiği'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#0369A1' }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.words.length} Kelime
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

      {/* Hece Blok Kartları */}
      <div className="space-y-2.5 break-inside-avoid">
        {payload.words.map((w, idx) => {
          const showText = payload.workMode === 'filled' || (payload.workMode === 'guided' && idx === 0);
          return (
            <div
              key={w.word}
              className="rounded-2xl border-2 border-slate-300 bg-white px-3.5 py-2.5 flex items-center gap-3 shadow-sm break-inside-avoid"
            >
              <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                {idx + 1}
              </span>

              <div className="flex items-center gap-2 w-[155px] shrink-0">
                <span className="text-xl leading-none">{w.icon}</span>
                <span className="text-sm font-black text-slate-900 tracking-wide">{w.word}</span>
              </div>

              <div className="flex items-center gap-1.5 flex-1">
                {w.syllables.map((syl, sIdx) => {
                  const col = SYL_COLORS[sIdx % SYL_COLORS.length];
                  return (
                    <React.Fragment key={sIdx}>
                      <div
                        className="flex-1 h-11 rounded-xl border-2 flex items-center justify-center font-black text-sm"
                        style={
                          payload.showColorBlocks && !isMinimal
                            ? { borderColor: col.border, backgroundColor: col.bg, color: col.text }
                            : { borderColor: '#475569', backgroundColor: '#F8FAFC', color: '#0F172A' }
                        }
                      >
                        {showText ? syl : ''}
                      </div>
                      {sIdx < w.syllables.length - 1 && (
                        <span className="text-slate-400 font-black text-xs">-</span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {payload.includeClapCount && (
                <div className="w-[74px] shrink-0 rounded-xl border border-dashed border-slate-400 bg-slate-50 py-1 text-center">
                  <div className="text-[8px] font-bold uppercase text-slate-500">👏 Hece</div>
                  <div className="text-xs font-black text-slate-900">
                    {showText ? w.syllables.length : '___'}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Kelimeleri hecelerine ayırmak nasıldı?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Rahat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 Alkışlayarak Buldum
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
