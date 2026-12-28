import React from 'react';
import { StyleSettings } from '../../../types';
import {
  SemanticLinkerData,
  SemanticLinkerItem,
  SemanticLinkerOption,
} from '../../../modules/activities/semantic-linker/types';

interface SemanticLinkerSheetProps {
  data: SemanticLinkerData | Record<string, unknown>;
  settings?: StyleSettings;
}

const CATEGORY_LABELS: Record<string, string> = {
  ozellik: 'Özellik',
  islev: 'İşlev',
  ortam: 'Mekân',
  kategori: 'Kategori',
};

export const SemanticLinkerSheet: React.FC<SemanticLinkerSheetProps> = ({ data }) => {
  const resolvedData = (data as Record<string, unknown>) || {};
  const rawItems = (resolvedData.items ||
    (resolvedData.content as Record<string, unknown>)?.items) as unknown;
  const items: SemanticLinkerItem[] = Array.isArray(rawItems)
    ? (rawItems as SemanticLinkerItem[])
    : [];

  const title = (resolvedData.title as string) || 'Anlamsal İlişki Kurma';
  const instruction =
    (resolvedData.instruction as string) ||
    'Hedef sözcük ile seçenekler arasındaki anlamsal bağı inceleyerek doğru seçeneği işaretleyiniz.';
  const pedagogicalNote = (resolvedData.pedagogicalNote as string) || '';
  const difficulty = (resolvedData.difficulty as string) || 'Orta';
  const columns =
    Number(resolvedData.columns) === 1
      ? 1
      : Number(resolvedData.columns) === 2
      ? 2
      : items.length > 6
      ? 2
      : 1;
  const showRelationBadge = resolvedData.showRelationBadge !== false;
  const showAnswerKey = Boolean(resolvedData.showAnswerKey);
  const includeSelfEval = resolvedData.includeSelfEval !== false;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-3.5 print:space-y-2.5"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Premium Header */}
      <div className="rounded-2xl border-2 border-indigo-600 bg-indigo-50/70 p-4 space-y-2.5 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-xl shrink-0 shadow-sm">
              🔗
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {title}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-600 text-white">
              {difficulty}
            </span>
            <span className="text-[10px] font-semibold text-indigo-900">
              {items.length} Soru
            </span>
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
          columns === 2 ? 'grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {items.map((item, idx) => {
          const isNegated = Boolean(item.isNegated);
          const options: SemanticLinkerOption[] = Array.isArray(item.options) ? item.options : [];

          return (
            <div
              key={item.id || `item-${idx}`}
              className="rounded-2xl border-2 border-slate-300 bg-white p-3 print:p-2.5 flex flex-col justify-between break-inside-avoid shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-slate-900 text-white flex items-center justify-center text-[11px] font-black shrink-0">
                    {idx + 1}
                  </span>
                  {showRelationBadge && (
                    <span
                      className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                        isNegated
                          ? 'bg-rose-50 text-rose-800 border-rose-200'
                          : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                      }`}
                    >
                      {isNegated ? 'İlişkili Değildir' : 'İlişkilidir'}
                    </span>
                  )}
                </div>
                {showRelationBadge && item.category && (
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                    {CATEGORY_LABELS[item.category] || item.category}
                  </span>
                )}
              </div>

              <p className="text-xs print:text-[11px] font-bold text-slate-900 leading-snug mb-2.5">
                <span className="px-1.5 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-900 font-black">
                  {item.targetWord}
                </span>{' '}
                sözcüğü hangisiyle{' '}
                {isNegated ? (
                  <span className="text-rose-700 font-black underline decoration-rose-300 underline-offset-2">
                    ilişkili değildir?
                  </span>
                ) : (
                  <span className="text-indigo-900 font-black">ilişkilidir?</span>
                )}
              </p>

              {/* Seçenekler — Öğrenci kâğıdında doğru cevap gizli */}
              <div className="grid grid-cols-3 gap-1.5 mt-auto">
                {options.map((opt, oIdx) => {
                  const letter = String.fromCharCode(65 + oIdx);
                  return (
                    <div
                      key={opt.id || `opt-${oIdx}`}
                      className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-slate-50 border border-slate-300"
                    >
                      <span className="w-5 h-5 rounded-full border-2 border-slate-500 bg-white flex items-center justify-center text-[10px] font-black text-slate-800 shrink-0">
                        {letter}
                      </span>
                      <span className="text-[10.5px] font-bold text-slate-800 leading-tight">
                        {opt.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Öğretmen Cevap Anahtarı */}
      {showAnswerKey && items.length > 0 && (
        <div className="rounded-xl border border-dashed border-slate-400 bg-slate-50 px-3 py-1.5 flex items-center justify-between text-[10px] text-slate-600 break-inside-avoid">
          <span className="font-bold text-slate-800 uppercase tracking-wider">Cevap Anahtarı:</span>
          <div className="flex items-center gap-3 font-mono font-bold flex-wrap">
            {items.map((item, i) => {
              const correctIdx = item.options.findIndex(
                (o) => o.isCorrect || o.id === item.correctAnswerId
              );
              const letter = correctIdx >= 0 ? String.fromCharCode(65 + correctIdx) : '?';
              return (
                <span key={item.id || i}>
                  {i + 1}:{letter}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Skor Şeridi + Öz Değerlendirme + Öğretmen Notu */}
      <div className="space-y-2 break-inside-avoid">
        <div className="flex items-center justify-between rounded-xl border border-slate-300 bg-white px-4 py-2 text-[11px] font-bold">
          <span>Değerlendirme Özeti</span>
          <div className="flex items-center gap-4">
            <span>Doğru: ____</span>
            <span>Yanlış: ____</span>
            <span className="text-indigo-700">Puan: ____ / 100</span>
          </div>
        </div>

        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Kelimeler arası bağı kurmak nasıldı?</span>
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

        {pedagogicalNote && (
          <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
            <strong className="font-bold text-slate-900">Öğretmen Notu:</strong> {pedagogicalNote}
          </div>
        )}
      </div>
    </div>
  );
};
