import React from 'react';

export interface LogicalDeductionSheetPayload {
  matrixSize: '3x3' | '4x4';
  entities: string[];
  lessons: string[];
  colors: string[];
  clues: string[];
  solution: Array<{ entity: string; lesson: string; color: string }>;
  includeEliminationGrid?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  difficulty?: string;
}

interface LogicalDeductionMatrixSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    logicalDeductionData?: LogicalDeductionSheetPayload;
  };
}

export const LogicalDeductionMatrixSheet: React.FC<LogicalDeductionMatrixSheetProps> = ({ data }) => {
  const payload = data.logicalDeductionData;
  if (!payload || !Array.isArray(payload.entities) || payload.entities.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">Mantık matrisi verisi hazırlanamadı.</div>
    );
  }

  const includeGrid = payload.includeEliminationGrid !== false;
  const includeSelfEval = payload.includeSelfEval !== false;
  const showAnswerKey = Boolean(payload.showAnswerKey);
  const attributes = [
    ...payload.lessons.map((label) => ({ group: 'Ders', label })),
    ...payload.colors.map((label) => ({ group: 'Renk', label })),
  ];

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık */}
      <div className="rounded-2xl border-2 border-rose-600 bg-rose-50 p-4 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center text-xl shrink-0">
              🧩
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Çoklu İpucu Mantık Matrisi'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-rose-600 text-white">
              {data.difficulty || payload.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.matrixSize} · {payload.entities.length} Kişi
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-rose-200 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-rose-300 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* İpucu Kartları */}
      <div className="break-inside-avoid">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-2">
          🔍 İpuçları
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-2">
          {payload.clues.map((clue, index) => (
            <div
              key={index}
              className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-800 flex items-start gap-2"
            >
              <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black flex items-center justify-center shrink-0">
                {index + 1}
              </span>
              <span>{clue.replace(/^\d+\)\s*/, '')}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Eleme Matrisi */}
      {includeGrid && (
        <div className="rounded-2xl border-2 border-slate-300 bg-white overflow-hidden break-inside-avoid shadow-sm">
          <div className="bg-slate-900 text-white px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider">
            Eleme Tablosu — İhtimalleri (✓) ile işaretleyin
          </div>
          <table className="w-full text-[11px] border-collapse">
            <thead>
              <tr className="bg-slate-100">
                <th className="px-2 py-1.5 text-left font-extrabold text-slate-700 border-b border-slate-300">
                  Kişi
                </th>
                {attributes.map((attr) => (
                  <th
                    key={`${attr.group}-${attr.label}`}
                    className={`px-1 py-1.5 text-center font-bold border-b border-l border-slate-300 ${
                      attr.group === 'Renk' ? 'bg-rose-50 text-rose-800' : 'bg-sky-50 text-sky-800'
                    }`}
                  >
                    {attr.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payload.entities.map((entity) => (
                <tr key={entity} className="border-b border-slate-200">
                  <td className="px-2 py-2 font-extrabold text-slate-800">{entity}</td>
                  {attributes.map((attr) => (
                    <td
                      key={`${entity}-${attr.group}-${attr.label}`}
                      className="px-1 py-2 text-center border-l border-slate-200"
                    >
                      <span className="inline-block w-4 h-4 rounded border border-slate-400 align-middle" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Sonuç Tablosu */}
      <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50 p-3 break-inside-avoid">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 mb-2">
          📝 Eşleştirme Sonucu
        </div>
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="text-slate-700">
              <th className="text-left px-2 py-1.5 font-extrabold">Kişi</th>
              <th className="text-left px-2 py-1.5 font-extrabold">Sevdiği Ders</th>
              <th className="text-left px-2 py-1.5 font-extrabold">Sevdiği Renk</th>
            </tr>
          </thead>
          <tbody>
            {payload.entities.map((entity) => (
              <tr key={entity} className="border-t border-slate-300">
                <td className="px-2 py-1.5 font-bold text-slate-800">{entity}</td>
                <td className="px-2 py-1.5">
                  <span className="block border-b border-dashed border-slate-400 h-4">&nbsp;</span>
                </td>
                <td className="px-2 py-1.5">
                  <span className="block border-b border-dashed border-slate-400 h-4">&nbsp;</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cevap Anahtarı + Self Eval + Teacher Note */}
      <div className="space-y-2 break-inside-avoid">
        {showAnswerKey && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700">
            <strong className="font-bold text-slate-900">Cevap Anahtarı:</strong>{' '}
            {payload.solution.map((row) => `${row.entity} → ${row.lesson} / ${row.color}`).join(' · ')}
          </div>
        )}
        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">İpuçlarını çözerken nasıldım?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span>😊 Kolayca Çözdüm</span>
              <span>😐 Tabloyu Kullandım</span>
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

export default LogicalDeductionMatrixSheet;
