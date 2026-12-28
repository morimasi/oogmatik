import React from 'react';

interface MoneyDenominationCount {
  value: number;
  count: number;
}

interface MoneyPuzzle {
  notes?: MoneyDenominationCount[];
  coins?: MoneyDenominationCount[];
  question?: string;
  options?: string[];
  answer?: string;
}

interface MoneySheetSettings {
  variant?: string;
  numberRange?: string;
  difficulty?: string;
  itemCount?: number;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
}

interface MoneyCountingSheetData {
  title?: string;
  instruction?: string;
  difficulty?: string;
  difficultyLevel?: string;
  pedagogicalNote?: string;
  puzzles?: MoneyPuzzle[];
  settings?: MoneySheetSettings;
  content?: { puzzles?: MoneyPuzzle[] };
  data?: {
    title?: string;
    instruction?: string;
    puzzles?: MoneyPuzzle[];
    settings?: MoneySheetSettings;
    pedagogicalNote?: string;
  };
}

interface MoneyCountingSheetProps {
  data: MoneyCountingSheetData;
}

const MONEY_CONFIG: Record<number, { bg: string; border: string; text: string; type: 'note' | 'coin' }> = {
  200: { bg: 'bg-[#f5d0e9]', border: 'border-[#b666a3]', text: 'text-[#8b3d75]', type: 'note' },
  100: { bg: 'bg-[#d0e5f5]', border: 'border-[#66a3b6]', text: 'text-[#3d758b]', type: 'note' },
  50: { bg: 'bg-[#f5e0d0]', border: 'border-[#b68a66]', text: 'text-[#8b5a3d]', type: 'note' },
  20: { bg: 'bg-[#d0f5d5]', border: 'border-[#66b670]', text: 'text-[#3d8b45]', type: 'note' },
  10: { bg: 'bg-[#f5d0d0]', border: 'border-[#b66666]', text: 'text-[#8b3d3d]', type: 'note' },
  5: { bg: 'bg-[#e5e5e5]', border: 'border-[#999999]', text: 'text-[#666666]', type: 'note' },
  1: { bg: 'bg-[#fbbf24]', border: 'border-[#b45309]', text: 'text-[#78350f]', type: 'coin' },
  0.5: { bg: 'bg-[#fcd34d]', border: 'border-[#d97706]', text: 'text-[#92400e]', type: 'coin' },
  0.25: { bg: 'bg-[#d1d5db]', border: 'border-[#4b5563]', text: 'text-[#1f2937]', type: 'coin' },
  0.1: { bg: 'bg-[#e5e7eb]', border: 'border-[#6b7280]', text: 'text-[#374151]', type: 'coin' },
  0.05: { bg: 'bg-[#f3f4f6]', border: 'border-[#9ca3af]', text: 'text-[#4b5563]', type: 'coin' },
};

const MoneyIcon = ({ value }: { value: number }) => {
  const config = MONEY_CONFIG[value] || { bg: 'bg-zinc-100', border: 'border-zinc-400', text: 'text-zinc-800', type: 'note' as const };

  if (config.type === 'coin') {
    return (
      <div className={`w-8 h-8 print:w-7 print:h-7 rounded-full ${config.bg} border-2 ${config.border} flex flex-col items-center justify-center font-black ${config.text} shadow-sm relative shrink-0`}>
        <span className="text-[9px] leading-none">{value < 1 ? Math.round(value * 100) : value}</span>
        <span className="text-[5px] font-black uppercase leading-none">{value < 1 ? 'KR' : 'TL'}</span>
        <div className="absolute inset-0.5 border border-white/20 rounded-full" />
      </div>
    );
  }

  return (
    <div className={`w-12 h-6 print:w-11 print:h-6 ${config.bg} border-[1.5px] ${config.border} rounded-sm flex items-center justify-center gap-1 font-black ${config.text} shadow-sm relative shrink-0 overflow-hidden`}>
      <div className="absolute inset-0 opacity-5 bg-[radial-gradient(circle,_currentColor_1px,_transparent_1px)] bg-[length:4px_4px]" />
      <span className="text-[9px] relative z-10">{value}</span>
      <span className="text-[5px] uppercase relative z-10">TL</span>
    </div>
  );
};

export const MoneyCountingSheet: React.FC<MoneyCountingSheetProps> = ({ data }) => {
  const resolved = data?.data || data;
  const puzzles: MoneyPuzzle[] = resolved?.puzzles || data?.puzzles || data?.content?.puzzles || [];
  const settings: MoneySheetSettings = resolved?.settings || data?.settings || {};

  const title = data?.title || resolved?.title || 'Paralarımız Atölyesi';
  const instruction = data?.instruction || resolved?.instruction || '';
  const difficulty = settings.difficulty || data?.difficulty || data?.difficultyLevel || 'Orta';
  const includeSelfEval = settings.includeSelfEval !== false;
  const showAnswerKey = Boolean(settings.showAnswerKey);
  const teacherNote = data?.pedagogicalNote || resolved?.pedagogicalNote;
  const rangeLabel = settings.numberRange === '1-20' ? '20 TL' : settings.numberRange === '1-500' ? '500 TL' : '100 TL';
  const variantLabel = settings.variant || 'Karışık';

  if (puzzles.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">
        Para verisi hazırlanamadı.
      </div>
    );
  }

  const gridCols = puzzles.length > 8 ? 'grid-cols-3' : 'grid-cols-2';

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık ve öğrenci bilgi şeridi */}
      <div className="rounded-2xl border-2 border-teal-600 bg-teal-50 p-4 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center text-xl shrink-0">
              💰
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {title}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-600 text-white">
              {difficulty}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {puzzles.length} Cüzdan · {variantLabel}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-teal-200 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-teal-300 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* Cüzdan kartları */}
      <div className={`grid ${gridCols} gap-2.5 print:gap-2`}>
        {puzzles.map((puzzle, index) => (
          <div
            key={index}
            className="rounded-2xl border-2 border-slate-300 bg-white p-2.5 print:p-2 break-inside-avoid shadow-sm relative"
          >
            <div className="absolute -top-2 -left-2 w-6 h-6 bg-teal-600 text-white rounded-full flex items-center justify-center font-black text-[10px] border-2 border-white shadow-sm">
              {index + 1}
            </div>
            <div className="flex flex-wrap gap-1 print:gap-0.5 items-center justify-center p-2 print:p-1 bg-slate-50 rounded-xl border border-dashed border-slate-200 min-h-[72px] mt-1">
              {(puzzle.notes || []).map((note, noteIndex) =>
                Array.from({ length: note.count }).map((_, i) => (
                  <MoneyIcon key={`n-${noteIndex}-${i}`} value={note.value} />
                ))
              )}
              {(puzzle.coins || []).map((coin, coinIndex) =>
                Array.from({ length: coin.count }).map((_, i) => (
                  <MoneyIcon key={`c-${coinIndex}-${i}`} value={coin.value} />
                ))
              )}
            </div>
            <p className="text-[10px] font-black text-slate-800 text-center mt-1.5 leading-snug">
              {puzzle.question || 'Toplam para ne kadardır?'}
            </p>
            {puzzle.options && puzzle.options.length > 0 ? (
              <div className="grid grid-cols-2 gap-1 mt-1.5">
                {puzzle.options.map((option, optionIndex) => (
                  <div
                    key={optionIndex}
                    className="px-2 py-1 border border-slate-700 rounded-lg font-black text-[9px] text-center bg-white"
                  >
                    {option}
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-7 mt-1.5 rounded-lg border-b-2 border-dashed border-teal-300 flex items-center justify-center">
                <span className="text-[8px] font-bold text-teal-500 uppercase tracking-wider">Toplam: ______ TL</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {showAnswerKey && (
        <div className="rounded-xl border-2 border-indigo-300 bg-indigo-50 p-3 break-inside-avoid">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-indigo-800 mb-2">
            Cevap Anahtarı ({rangeLabel} sınırı)
          </h3>
          <div className="grid grid-cols-4 gap-x-3 gap-y-1 text-[11px] text-indigo-900">
            {puzzles.map((puzzle, index) => (
              <div key={index}>
                <strong>{index + 1}.</strong> {puzzle.answer || puzzle.options?.[0] || '—'}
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

export default MoneyCountingSheet;
