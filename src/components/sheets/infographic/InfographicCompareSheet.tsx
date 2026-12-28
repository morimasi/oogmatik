import React from 'react';
import { InfographicComparePayload } from '../../../services/offlineGenerators/infographicCompare';

interface InfographicCompareSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    infographicCompareData?: InfographicComparePayload;
  };
}

export const InfographicCompareSheet: React.FC<InfographicCompareSheetProps> = ({ data }) => {
  const payload = data.infographicCompareData;
  if (!payload || !payload.rows?.length) {
    return null;
  }

  const isMinimal = payload.layoutStyle === 'minimal';
  const isContrast = payload.layoutStyle === 'dyslexic-high-contrast';

  const headerBorder = isMinimal ? 'border-slate-900 bg-slate-50' : isContrast ? 'border-sky-700 bg-sky-50' : 'border-indigo-600 bg-indigo-50/70';
  const colAColor = isMinimal ? '#0F172A' : '#0369A1';
  const colABg = isMinimal ? '#F8FAFC' : '#E0F2FE';
  const colBColor = isMinimal ? '#334155' : '#B45309';
  const colBBg = isMinimal ? '#F1F5F9' : '#FEF3C7';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${headerBorder}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#0369A1' }}
            >
              ⚖️
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `Karşılaştırma: ${payload.conceptA} & ${payload.conceptB}`}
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
              {payload.rows.length} Ölçüt · {payload.workMode === 'filled' ? 'Örnek' : payload.workMode === 'blank' ? 'Boş' : 'İpuçlu'}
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

      {/* Ana Karşılaştırma Tablosu */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm">
        {/* Başlık Satırı */}
        <div className="grid grid-cols-[150px_1fr_1fr] border-b-2 border-slate-300">
          <div className="bg-slate-900 text-white px-3 py-3 flex items-center justify-center text-[11px] font-extrabold uppercase tracking-wider">
            Karşılaştırma Ölçütü
          </div>
          <div
            className="px-4 py-3 flex items-center justify-center gap-2 border-l border-slate-300"
            style={{ backgroundColor: colABg, color: colAColor }}
          >
            <span className="text-xl">{payload.iconA}</span>
            <span className="text-sm font-black uppercase tracking-wide">{payload.conceptA}</span>
          </div>
          <div
            className="px-4 py-3 flex items-center justify-center gap-2 border-l border-slate-300"
            style={{ backgroundColor: colBBg, color: colBColor }}
          >
            <span className="text-xl">{payload.iconB}</span>
            <span className="text-sm font-black uppercase tracking-wide">{payload.conceptB}</span>
          </div>
        </div>

        {/* Ölçüt Satırları */}
        <div className="divide-y divide-slate-200">
          {payload.rows.map((row, idx) => (
            <div key={idx} className="grid grid-cols-[150px_1fr_1fr] min-h-[54px]">
              <div className="bg-slate-50 px-3 py-2.5 flex items-center gap-2 border-r border-slate-200">
                <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="text-[11px] font-extrabold text-slate-800 leading-tight">
                  {row.criterion}
                </span>
              </div>

              <div className="px-3.5 py-2.5 border-r border-slate-200 flex items-center">
                {row.valueA ? (
                  <p className="text-xs font-semibold text-slate-900 leading-snug">{row.valueA}</p>
                ) : (
                  <div className="w-full space-y-2.5 py-1">
                    <div className="border-b border-dashed border-slate-400" />
                    <div className="border-b border-dashed border-slate-300" />
                  </div>
                )}
              </div>

              <div className="px-3.5 py-2.5 flex items-center">
                {row.valueB ? (
                  <p className="text-xs font-semibold text-slate-900 leading-snug">{row.valueB}</p>
                ) : (
                  <div className="w-full space-y-2.5 py-1">
                    <div className="border-b border-dashed border-slate-400" />
                    <div className="border-b border-dashed border-slate-300" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ortak & Farklı Özellikler Kutusu */}
      {payload.includeSimDiff && (
        <div className="grid grid-cols-2 gap-3 break-inside-avoid">
          <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50/50 p-3 space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900 flex items-center gap-1.5">
              <span>🤝</span> En Önemli Benzerlikleri
            </div>
            {payload.workMode === 'filled' && payload.sharedTraits.length > 0 ? (
              <ul className="space-y-1 text-xs font-semibold text-slate-800 list-disc list-inside">
                {payload.sharedTraits.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="border-b border-dashed border-emerald-400" />
                <div className="border-b border-dashed border-emerald-400" />
                <div className="border-b border-dashed border-emerald-400" />
              </div>
            )}
          </div>

          <div className="rounded-2xl border-2 border-rose-400 bg-rose-50/50 p-3 space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-900 flex items-center gap-1.5">
              <span>⚡</span> En Temel Farkı
            </div>
            {payload.workMode === 'filled' && payload.keyDifference ? (
              <p className="text-xs font-semibold text-slate-800 leading-relaxed">{payload.keyDifference}</p>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="border-b border-dashed border-rose-400" />
                <div className="border-b border-dashed border-rose-400" />
                <div className="border-b border-dashed border-rose-400" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Ana Fikir / Özet Kutusu */}
      {payload.includeSummaryBox && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            📝 Kendi Cümlelerimle Özet ({payload.conceptA} & {payload.conceptB}):
          </div>
          <div className="space-y-4 pt-1">
            <div className="border-b border-slate-300" />
            <div className="border-b border-slate-300" />
          </div>
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Karşılaştırma yaparken nasıldım?</span>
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
