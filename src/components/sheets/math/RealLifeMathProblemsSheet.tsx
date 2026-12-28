import React from 'react';

interface SheetQuestion {
  label: string;
  prompt: string;
  answer: string;
  hint?: string;
}

interface SheetProblem {
  id: string;
  scenario: string;
  icon: string;
  text: string;
  questions: SheetQuestion[];
  level?: number;
}

interface RealLifeMathPayload {
  topic: string;
  topicLabel: string;
  difficulty: string;
  problems: SheetProblem[];
  showSteps: boolean;
  includeHints: boolean;
  includeSelfEval: boolean;
  showAnswerKey: boolean;
}

interface LegacyProblem {
  text: string;
  answer?: string;
  operationHint?: string;
  imagePrompt?: string;
}

interface RealLifeMathSheetData {
  title?: string;
  instruction?: string;
  difficulty?: string;
  difficultyLevel?: string;
  pedagogicalNote?: string;
  realLifeMathData?: Partial<RealLifeMathPayload>;
  problems?: LegacyProblem[];
}

interface RealLifeMathProblemsSheetProps {
  data: RealLifeMathSheetData;
}

export const RealLifeMathProblemsSheet: React.FC<RealLifeMathProblemsSheetProps> = ({ data }) => {
  const payload = data?.realLifeMathData;

  const problems: SheetProblem[] = Array.isArray(payload?.problems) && payload.problems.length > 0
    ? payload.problems
    : (data?.problems || []).map((problem, index) => ({
      id: `legacy_${index + 1}`,
      scenario: 'Problem',
      icon: '📝',
      text: problem.text,
      questions: [
        {
          label: '',
          prompt: 'Problemin çözümünü aşağıdaki alana yazın.',
          answer: problem.answer || '',
          hint: problem.operationHint,
        },
      ],
    }));

  const difficulty = payload?.difficulty || data?.difficulty || data?.difficultyLevel || 'Orta';
  const topicLabel = payload?.topicLabel || 'Günlük Hayat';
  const showSteps = payload?.showSteps !== false;
  const includeHints = payload?.includeHints !== false;
  const includeSelfEval = payload?.includeSelfEval !== false;
  const showAnswerKey = Boolean(payload?.showAnswerKey);
  const teacherNote = data?.pedagogicalNote;

  if (problems.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">
        Problem verisi hazırlanamadı.
      </div>
    );
  }

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık ve öğrenci bilgi şeridi */}
      <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-4 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-xl shrink-0">
              🧮
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Gerçek Hayat Matematik Problemleri'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-600 text-white">
              {difficulty}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {problems.length} Problem · {topicLabel}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-emerald-200 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-emerald-300 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* Problemler */}
      <div className="space-y-3">
        {problems.map((problem, index) => (
          <div
            key={problem.id || index}
            className="rounded-2xl border-2 border-slate-300 bg-white p-3 break-inside-avoid shadow-sm"
          >
            <div className="flex items-start gap-2.5">
              <span className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                {index + 1}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {problem.icon} {problem.scenario}
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-slate-800 leading-relaxed">
                  {problem.text}
                </p>
              </div>
            </div>

            <div className="mt-2 ml-9 space-y-2">
              {(problem.questions || []).map((question, qIndex) => (
                <div
                  key={qIndex}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                >
                  <p className="text-[12px] font-bold text-slate-800 mb-1.5">
                    {question.label ? `${question.label}) ` : ''}
                    {question.prompt}
                  </p>
                  {includeHints && question.hint && (
                    <p className="text-[10px] text-emerald-700 mb-1.5">
                      <strong>İpucu:</strong> {question.hint}
                    </p>
                  )}
                  {showSteps ? (
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2 h-10 rounded-lg border border-dashed border-slate-300 bg-white px-2 flex items-center">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">İşlem</span>
                      </div>
                      <div className="h-10 rounded-lg border border-emerald-300 bg-white px-2 flex items-center">
                        <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-wider">Cevap</span>
                      </div>
                    </div>
                  ) : (
                    <div className="h-9 rounded-lg border-b-2 border-dashed border-slate-300 bg-white px-2 flex items-center">
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Cevap</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {showAnswerKey && (
        <div className="rounded-xl border-2 border-indigo-300 bg-indigo-50 p-3 break-inside-avoid">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-indigo-800 mb-2">
            Cevap Anahtarı
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-indigo-900">
            {problems.map((problem, index) => (
              <div key={problem.id || index}>
                <strong>{index + 1}.</strong>{' '}
                {problem.questions.map((question, qIndex) => (
                  <span key={qIndex} className="mr-2">
                    {question.label ? `${question.label}) ` : ''}
                    {question.answer}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {includeSelfEval && (
        <div className="rounded-xl border-2 border-slate-300 bg-white p-3 break-inside-avoid">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-600 mb-2">
            Öz Değerlendirme
          </h3>
          <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-slate-700">
            {['Kolay geldi', 'Biraz zorlandım', 'Daha çok pratik istiyorum'].map((label) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border-2 border-slate-400 inline-block" />
                {label}
              </span>
            ))}
          </div>
        </div>
      )}

      {teacherNote && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-[10px] text-amber-900 leading-relaxed break-inside-avoid">
          <strong>Öğretmen Notu:</strong> {teacherNote}
        </div>
      )}
    </div>
  );
};

export default RealLifeMathProblemsSheet;
