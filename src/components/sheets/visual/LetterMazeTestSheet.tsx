import React from 'react';
import type { LetterMazeCoord } from '../../../services/offlineGenerators/letterMazeTest';

interface LetterMazeSheetData {
  title?: string;
  instruction?: string;
  difficulty?: string;
  grid?: string[][];
  rows?: number;
  cols?: number;
  targetLetter?: string;
  start?: LetterMazeCoord;
  end?: LetterMazeCoord;
  path?: LetterMazeCoord[];
  showAnswerKey?: boolean;
  includeSelfEval?: boolean;
  pedagogicalNote?: string;
  targetSkills?: string[];
  settings?: unknown;
}

interface LetterMazeTestSheetProps {
  data: LetterMazeSheetData;
  settings?: unknown;
}

const sameCoord = (a: LetterMazeCoord | undefined, b: LetterMazeCoord): boolean =>
  Boolean(a) && a?.r === b.r && a?.c === b.c;

export const LetterMazeTestSheet: React.FC<LetterMazeTestSheetProps> = ({ data, settings }) => {
  const grid = data?.grid;
  if (!Array.isArray(grid) || grid.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">
        Harf labirenti verisi hazırlanamadı.
      </div>
    );
  }

  const rows = data.rows || grid.length;
  const cols = data.cols || grid[0]?.length || 0;
  const targetLetter = data.targetLetter || '';
  const settingsShowAnswerKey =
    typeof settings === 'object' && settings !== null && 'showAnswerKey' in settings
      ? Boolean((settings as { showAnswerKey?: unknown }).showAnswerKey)
      : false;
  const showAnswerKey = Boolean(data.showAnswerKey || settingsShowAnswerKey);
  const includeSelfEval = data.includeSelfEval !== false;
  const path = data.path || [];
  const pathKeys = new Set(path.map((p) => `${p.r},${p.c}`));
  const cellSize = Math.max(34, Math.min(64, Math.floor(460 / Math.max(rows, cols, 1))));

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık Kartı */}
      <div className="rounded-2xl border-2 border-teal-600 bg-teal-50 p-4 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center text-xl shrink-0">
              🧭
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Harf Labirenti Testi'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                {data.instruction || 'Hedef harfleri takip ederek çıkışı bulun.'}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-teal-600 text-white">
              {data.difficulty || 'Orta'}
            </span>
            {targetLetter && (
              <span className="text-[11px] font-extrabold text-teal-800 bg-white border border-teal-300 px-2.5 py-1 rounded-full">
                Hedef Harf: {targetLetter}
              </span>
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-teal-200 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-teal-400 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* Labirent Izgarası */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-4 flex flex-col items-center break-inside-avoid shadow-sm">
        <div
          className="grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${cols}, ${cellSize}px)` }}
        >
          {grid.map((row, r) =>
            row.map((letter, c) => {
              const coord = { r, c };
              const isStart = sameCoord(data.start, coord) || (r === 0 && c === 0);
              const isEnd = sameCoord(data.end, coord) || (r === rows - 1 && c === cols - 1);
              const onPath = showAnswerKey && pathKeys.has(`${r},${c}`);
              return (
                <div
                  key={`${r}-${c}`}
                  className={`relative flex items-center justify-center rounded-lg border-2 font-extrabold text-slate-900 ${
                    isStart
                      ? 'bg-teal-500 border-teal-700 text-white'
                      : isEnd
                        ? 'bg-amber-400 border-amber-600'
                        : onPath
                          ? 'bg-teal-100 border-teal-500'
                          : 'bg-white border-slate-300'
                  }`}
                  style={{ width: cellSize, height: cellSize, fontSize: Math.max(15, cellSize * 0.42) }}
                >
                  {letter}
                  {isStart && (
                    <span className="absolute -top-1 -left-1 text-[9px] bg-white text-teal-700 border border-teal-500 rounded px-1 font-black">
                      GİRİŞ
                    </span>
                  )}
                  {isEnd && (
                    <span className="absolute -top-1 -right-1 text-[9px] bg-white text-amber-700 border border-amber-500 rounded px-1 font-black">
                      ÇIKIŞ
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
        <div className="mt-3 flex items-center gap-4 text-[10px] text-slate-600 font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-teal-500 inline-block" /> Başlangıç
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-400 inline-block" /> Çıkış
          </span>
          {showAnswerKey && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-teal-100 border border-teal-500 inline-block" /> Çözüm Yolu
            </span>
          )}
        </div>
      </div>

      {/* Cevap Anahtarı + Öz Değerlendirme + Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        {showAnswerKey && path.length > 0 && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700">
            <strong className="font-bold text-slate-900">Çözüm Yolu:</strong>{' '}
            {path.map((p) => `${p.r + 1}.${p.c + 1}`).join(' → ')}
          </div>
        )}
        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Harfleri takip ederken nasıldım?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span>😊 Çok Rahat</span>
              <span>😐 Biraz Düşündüm</span>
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
