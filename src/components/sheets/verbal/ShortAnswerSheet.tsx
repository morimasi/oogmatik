import React from 'react';
import { Lightbulb, BrainCircuit, Award } from 'lucide-react';

export const ShortAnswerSheet = React.memo(
  ({
    data,
    settings: settingsProp,
  }: {
    data: Record<string, unknown>;
    settings?: Record<string, unknown> | undefined;
  }) => {
    const content = (data?.content || data) as Record<string, unknown>;
    const questions = (content.questions as Record<string, unknown>[]) || [];
    const settings = { ...(data?.settings || {}), ...(settingsProp || {}) } as Record<string, unknown>;
    const insight = content.insight || {
      title: 'BİLİŞSEL İPUCU',
      text: 'Cevapları kısa, öz ve net bir şekilde yazmaya özen gösterin.',
    };

    const lineStyle = String(settings.lineStyle || 'single');
    const answerLineCount = Math.min(Math.max(Number(settings.answerLineCount || 3), 1), 5);
    const columns = Number(settings.columns || 2) === 1 ? 1 : 2;
    const fontSize = String(settings.fontSize || 'medium');
    const includeHints = settings.includeHints !== false;
    const includePoints = settings.includePoints !== false;
    const includeSelfEval = settings.includeSelfEval !== false;

    const totalPoints = (questions as Record<string, unknown>[]).reduce(
      (sum: number, q: Record<string, unknown>) => sum + Number((q as Record<string, unknown>).points || 10),
      0
    );

    const questionTextClass =
      fontSize === 'large'
        ? 'text-[13px] print:text-[11px]'
        : fontSize === 'small'
        ? 'text-[10.5px] print:text-[9.5px]'
        : 'text-[11.5px] print:text-[10px]';

    return (
      <div
        className="flex flex-col w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
        style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
      >
        {/* Premium Header */}
        <div className="rounded-2xl border-2 border-indigo-700 bg-indigo-50/70 p-4 space-y-2.5 break-inside-avoid">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-indigo-700 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
                ✍️
              </div>
              <div>
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                  {(data.title as string) || (content.title as string) || 'Kısa Cevaplı Sorular'}
                </h2>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  {(data.instruction as string) ||
                    (content.instruction as string) ||
                    'Soruları dikkatlice okuyun ve cevapları boşluklara yazın.'}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-700 text-white">
                {(data.difficulty as string) || 'Orta'}
              </span>
              {includePoints && (
                <span className="text-[10px] font-bold text-indigo-900 bg-white border border-indigo-200 px-2 py-0.5 rounded-full">
                  Puan: ____ / {totalPoints}
                </span>
              )}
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

        {/* Soru Izgarası */}
        <div
          className={`grid gap-3 print:gap-2 ${
            columns === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {questions.map((q: Record<string, unknown>, idx: number) => (
            <div
              key={(q.id as string) || idx}
              className="flex flex-col p-3 print:p-2.5 bg-white border-2 border-slate-300 rounded-2xl break-inside-avoid shadow-sm"
            >
              <div className="flex justify-between items-center mb-2 pb-1.5 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-slate-900 text-white flex items-center justify-center text-[11px] font-black">
                    {idx + 1}
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Soru {idx + 1}
                  </span>
                </div>
                {includePoints && (
                  <div className="px-2 py-0.5 bg-slate-50 border border-slate-300 rounded-lg text-[9px] font-extrabold text-slate-700">
                    ____ / {Number(q.points) || 10} p
                  </div>
                )}
              </div>

              <p className={`${questionTextClass} font-bold leading-snug text-slate-900 mb-2`}>
                {(q.text || q.question) as React.ReactNode}
              </p>

              {/* Yazdırılabilir İpucu */}
              {includeHints && Boolean(q.hint) && (
                <div className="mb-2 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-1.5 text-[9.5px] font-medium text-amber-900">
                  <Lightbulb size={11} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    <strong>İpucu:</strong> {String(q.hint)}
                  </span>
                </div>
              )}

              {/* Yanıt Alanı */}
              <div className="mt-auto pt-1">
                {lineStyle === 'single' && (
                  <div className="space-y-2.5">
                    {Array.from({ length: answerLineCount }).map((_, i) => (
                      <div key={i} className="h-3.5 border-b border-slate-400 border-dashed" />
                    ))}
                  </div>
                )}

                {lineStyle === 'square' && (
                  <div
                    className="w-full rounded-lg border border-slate-300"
                    style={{
                      height: `${Math.max(40, answerLineCount * 18)}px`,
                      backgroundImage:
                        'linear-gradient(to right, #CBD5E1 1px, transparent 1px), linear-gradient(to bottom, #CBD5E1 1px, transparent 1px)',
                      backgroundSize: '14px 14px',
                    }}
                  />
                )}

                {lineStyle === 'blank' && (
                  <div
                    className="w-full border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/50"
                    style={{ height: `${Math.max(40, answerLineCount * 18)}px` }}
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Bilişsel İpucu & Kazanım */}
        <div className="grid grid-cols-4 gap-2.5 items-stretch break-inside-avoid">
          <div className="col-span-3 p-3 bg-slate-900 text-white rounded-2xl flex items-center gap-3 shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
              <BrainCircuit className="text-white" size={18} />
            </div>
            <div>
              <h5 className="text-[9px] font-black text-indigo-300 uppercase tracking-widest mb-0.5">
                {(insight as Record<string, unknown>).title as string || 'BİLİŞSEL İPUCU'}
              </h5>
              <p className="text-[10.5px] font-medium leading-snug text-slate-100">
                {(insight as Record<string, unknown>).text as string}
              </p>
            </div>
          </div>

          <div className="p-2.5 bg-indigo-50 rounded-2xl flex flex-col justify-center items-center text-center border border-indigo-200">
            <Award size={16} className="text-indigo-700 mb-1" />
            <span className="text-[8px] font-bold uppercase tracking-wider text-slate-500">
              Odak Beceri
            </span>
            <span className="text-[9.5px] font-black text-indigo-900 uppercase">
              Yazılı İfade
            </span>
          </div>
        </div>

        {/* Öz Değerlendirme & Öğretmen Notu */}
        <div className="space-y-2 break-inside-avoid">
          {includeSelfEval && (
            <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">Soruları cevaplarken nasıldım?</span>
              <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😊 Çok Rahat
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 😐 İpucuyla Çözdüm
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full border border-slate-400 inline-block" /> 💪 Tekrar Bakacağım
                </span>
              </div>
            </div>
          )}

          {Boolean(data.pedagogicalNote) && (
            <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
              <strong className="font-bold text-slate-900">Öğretmen Notu:</strong>{' '}
              {String(data.pedagogicalNote)}
            </div>
          )}
        </div>
      </div>
    );
  }
);
