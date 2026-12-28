import React from 'react';

export interface MathStepSheetItem {
  id: string;
  problem: string;
  prompts: {
    understand: string;
    plan: string;
    solve: string;
    check: string;
  };
  solution: {
    understand: string;
    plan: string;
    solve: string;
    check: string;
  };
  answer: string;
}

export interface InfographicMathStepSheetPayload {
  problemType: string;
  layoutStyle?: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  items: MathStepSheetItem[];
  workedExample?: boolean;
  includeSummaryBox?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  difficulty?: string;
}

interface InfographicMathStepSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    infographicMathStepData?: InfographicMathStepSheetPayload;
  };
}

const STEPS: Array<{
  key: 'understand' | 'plan' | 'solve' | 'check';
  title: string;
  icon: string;
  color: string;
  bg: string;
}> = [
  { key: 'understand', title: '1. Anla', icon: '🔎', color: '#0369A1', bg: '#E0F2FE' },
  { key: 'plan', title: '2. Planla', icon: '🗺️', color: '#6D28D9', bg: '#EDE9FE' },
  { key: 'solve', title: '3. Çöz', icon: '✏️', color: '#B45309', bg: '#FEF3C7' },
  { key: 'check', title: '4. Kontrol Et', icon: '✅', color: '#047857', bg: '#D1FAE5' },
];

export const InfographicMathStepSheet: React.FC<InfographicMathStepSheetProps> = ({ data }) => {
  const payload = data.infographicMathStepData;
  if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">
        Matematik adım verisi hazırlanamadı.
      </div>
    );
  }

  const workedExample = payload.workedExample !== false;
  const includeSummaryBox = payload.includeSummaryBox !== false;
  const includeSelfEval = payload.includeSelfEval !== false;
  const showAnswerKey = Boolean(payload.showAnswerKey);
  const accent = payload.layoutStyle === 'minimal' ? '#111827' : payload.layoutStyle === 'modern' ? '#4F46E5' : '#0369A1';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık */}
      <div className="rounded-2xl border-2 p-4 break-inside-avoid" style={{ borderColor: accent, backgroundColor: '#EFF6FF' }}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center text-xl shrink-0"
              style={{ backgroundColor: accent }}
            >
              🧭
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Matematik Adım İnfografiği'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <span
            className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white shrink-0"
            style={{ backgroundColor: accent }}
          >
            {data.difficulty || payload.difficulty || 'Orta'}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-slate-300/70 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-slate-400 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* Problemler */}
      <div className="space-y-3">
        {payload.items.map((item, index) => {
          const isExample = workedExample && index === 0;
          return (
            <div
              key={item.id}
              className="rounded-2xl border-2 border-slate-300 bg-white p-3 break-inside-avoid shadow-sm"
            >
              <div className="flex items-start gap-2 mb-2">
                <span
                  className="w-6 h-6 rounded-full text-white text-[11px] font-black flex items-center justify-center shrink-0"
                  style={{ backgroundColor: accent }}
                >
                  {index + 1}
                </span>
                <p className="text-xs font-bold text-slate-800 leading-relaxed flex-1">{item.problem}</p>
                {isExample && (
                  <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
                    Çözümlü Örnek
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 print:grid-cols-4 gap-2">
                {STEPS.map((step) => (
                  <div
                    key={step.key}
                    className="rounded-xl border-2 p-2 flex flex-col gap-1 min-h-[92px]"
                    style={{
                      borderColor: step.color,
                      backgroundColor: isExample ? step.bg : '#FFFFFF',
                    }}
                  >
                    <div className="flex items-center gap-1 text-[10px] font-black" style={{ color: step.color }}>
                      <span>{step.icon}</span>
                      <span>{step.title}</span>
                    </div>
                    <p className="text-[10px] font-semibold text-slate-700 leading-snug">
                      {item.prompts[step.key]}
                    </p>
                    {isExample ? (
                      <p className="text-[10px] font-bold text-slate-900 leading-snug mt-auto">
                        {item.solution[step.key]}
                      </p>
                    ) : (
                      <div className="mt-auto space-y-2">
                        <div className="border-b border-dashed border-slate-400" />
                        <div className="border-b border-dashed border-slate-300" />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-2 flex items-center justify-end gap-2 text-[11px] font-extrabold text-slate-800">
                <span>Sonuç:</span>
                <span className="inline-block w-24 h-6 rounded-lg border-2 border-dashed border-slate-400 bg-slate-50 text-center leading-6">
                  {isExample || showAnswerKey ? item.answer : ''}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Özet */}
      {includeSummaryBox && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            📝 Problem Çözme Özetim
          </div>
          <div className="border-b border-slate-300" />
          <div className="border-b border-slate-300" />
        </div>
      )}

      {/* Cevap Anahtarı + Self Eval + Teacher Note */}
      <div className="space-y-2 break-inside-avoid">
        {showAnswerKey && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700">
            <strong className="font-bold text-slate-900">Cevap Anahtarı:</strong>{' '}
            {payload.items.map((item, i) => `${i + 1}) ${item.answer}`).join(' · ')}
          </div>
        )}
        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Adımları takip ederken nasıldım?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span>😊 Çok Rahat</span>
              <span>😐 Adımları Tek Tek Yaptım</span>
              <span>💪 Tekrar Deneyeceğim</span>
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

export default InfographicMathStepSheet;
