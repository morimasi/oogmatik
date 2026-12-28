import React from 'react';
import { InfographicStoryMapPayload } from '../../../services/offlineGenerators/infographicStoryMap';

interface InfographicStoryMapSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    storyMapData?: InfographicStoryMapPayload;
  };
}

const RuledLines: React.FC<{ count?: number }> = ({ count = 2 }) => (
  <div className="space-y-4 pt-1">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="border-b border-dashed border-slate-400" />
    ))}
  </div>
);

export const InfographicStoryMapSheet: React.FC<InfographicStoryMapSheetProps> = ({ data }) => {
  const payload = data.storyMapData;
  if (!payload) return null;

  const isMinimal = payload.layoutStyle === 'minimal';
  const showField = (key: 'characters' | 'setting' | 'beginning' | 'middle' | 'ending' | 'problem' | 'solution' | 'moral') => {
    if (payload.workMode === 'filled') return true;
    if (payload.workMode === 'blank') return false;
    // guided: show characters, setting, and beginning as warm-up examples
    return key === 'characters' || key === 'setting' || key === 'beginning';
  };

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div
        className={`rounded-2xl border-2 p-4 space-y-2.5 break-inside-avoid ${
          isMinimal ? 'border-slate-900 bg-slate-50' : 'border-emerald-700 bg-emerald-50/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0 shadow-sm"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#047857' }}
            >
              {payload.storyIcon}
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `Hikaye Haritası: ${payload.storyTitle}`}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: isMinimal ? '#0F172A' : '#047857' }}
            >
              {data.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.workMode === 'filled' ? 'Örnek Çözüm' : payload.workMode === 'blank' ? 'Boş Harita' : 'İpuçlu'}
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
        <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 break-inside-avoid shadow-sm space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
            📖 Hikaye — {payload.storyTitle}
          </div>
          <p className="text-[13px] leading-[1.85] text-slate-900 font-medium">{payload.storyText}</p>
        </div>
      )}

      {/* Üst Satır: Kahramanlar & Yer-Zaman */}
      <div className="grid grid-cols-2 gap-3 break-inside-avoid">
        <div className="rounded-2xl border-2 border-sky-400 bg-sky-50/50 p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-900">
              👥 Kahramanlar (Kimler?)
            </span>
            {showField('characters') && payload.workMode === 'guided' && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white border border-sky-200 text-sky-800">
                Örnek
              </span>
            )}
          </div>
          {showField('characters') && payload.characters ? (
            <p className="text-xs font-bold text-slate-900">{payload.characters}</p>
          ) : (
            <RuledLines count={2} />
          )}
        </div>

        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50/50 p-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">
              📍 Yer & Zaman (Nerede / Ne Zaman?)
            </span>
            {showField('setting') && payload.workMode === 'guided' && (
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white border border-amber-200 text-amber-800">
                Örnek
              </span>
            )}
          </div>
          {showField('setting') && payload.setting ? (
            <p className="text-xs font-bold text-slate-900">{payload.setting}</p>
          ) : (
            <RuledLines count={2} />
          )}
        </div>
      </div>

      {/* Olay Örgüsü: Serim → Düğüm → Çözüm */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-3.5 space-y-2.5 break-inside-avoid shadow-sm">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 text-center">
          🗺️ Olay Örgüsü Haritası
        </div>
        <div className="grid grid-cols-[1fr_20px_1fr_20px_1fr] items-stretch gap-1">
          {[
            { key: 'beginning' as const, num: '1', label: 'SERİM (Başlangıç)', color: '#0284C7', bg: '#F0F9FF', text: payload.beginning },
            { key: 'middle' as const, num: '2', label: 'DÜĞÜM (Gelişme)', color: '#7C3AED', bg: '#F5F3FF', text: payload.middle },
            { key: 'ending' as const, num: '3', label: 'ÇÖZÜM (Sonuç)', color: '#059669', bg: '#ECFDF5', text: payload.ending },
          ].map((stage, i) => (
            <React.Fragment key={stage.key}>
              <div
                className="rounded-xl border-2 p-2.5 flex flex-col gap-2 min-h-[112px]"
                style={{ borderColor: isMinimal ? '#0F172A' : stage.color, backgroundColor: isMinimal ? '#F8FAFC' : stage.bg }}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-5 h-5 rounded-full text-white text-[10px] font-black flex items-center justify-center shrink-0"
                    style={{ backgroundColor: isMinimal ? '#0F172A' : stage.color }}
                  >
                    {stage.num}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-tight text-slate-900">
                    {stage.label}
                  </span>
                </div>
                {showField(stage.key) && stage.text ? (
                  <p className="text-[11px] font-semibold text-slate-800 leading-snug">{stage.text}</p>
                ) : (
                  <RuledLines count={3} />
                )}
              </div>
              {i < 2 && (
                <div className="flex items-center justify-center text-slate-400 font-black text-base">
                  →
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Problem ↔ Çözüm Bandı */}
      {payload.includeConflictResolution && (
        <div className="grid grid-cols-2 gap-3 break-inside-avoid">
          <div className="rounded-2xl border-2 border-rose-400 bg-rose-50/50 p-3 space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-900">
              ⚡ Problem (Sorun Neydi?)
            </div>
            {showField('problem') && payload.problem ? (
              <p className="text-xs font-semibold text-slate-800">{payload.problem}</p>
            ) : (
              <RuledLines count={2} />
            )}
          </div>

          <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50/50 p-3 space-y-1.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-900">
              ✅ Çözüm (Nasıl Çözüldü?)
            </div>
            {showField('solution') && payload.solution ? (
              <p className="text-xs font-semibold text-slate-800">{payload.solution}</p>
            ) : (
              <RuledLines count={2} />
            )}
          </div>
        </div>
      )}

      {/* Ana Fikir / Ders */}
      {payload.includeSummaryBox && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-1.5 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            💡 Ana Fikir / Bu Hikayeden Çıkardığım Ders:
          </div>
          {showField('moral') && payload.moral ? (
            <p className="text-xs font-bold text-slate-900">{payload.moral}</p>
          ) : (
            <RuledLines count={2} />
          )}
        </div>
      )}

      {/* Öz Değerlendirme & Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {payload.includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Hikayenin bölümlerini kolayca bulabildim mi?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Rahat
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 İpucuyla Yaptım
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
