import React from 'react';

export interface MultiplicationMapSheetPayload {
  size: number;
  tableMode?: 'filled' | 'practice';
  highlightMode?: 'row' | 'diagonal' | 'none';
  includeRhythmPattern?: boolean;
  rhythmTargets?: number[];
  blankCells?: Array<{ r: number; c: number; answer: number }>;
  layoutStyle?: 'dyslexic-high-contrast' | 'modern' | 'minimal';
  includeSummaryBox?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  difficulty?: string;
}

interface InfographicMultiplicationMapSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    infographicMultiplicationMapData?: MultiplicationMapSheetPayload;
  };
}

const ROW_TINTS = ['#EFF6FF', '#F0FDFA', '#FEF3C7', '#FCE7F3', '#EDE9FE'];

export const InfographicMultiplicationMapSheet: React.FC<InfographicMultiplicationMapSheetProps> = ({
  data,
}) => {
  const payload = data.infographicMultiplicationMapData;
  if (!payload || !payload.size) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">
        Çarpım tablosu verisi hazırlanamadı.
      </div>
    );
  }

  const size = payload.size;
  const tableMode = payload.tableMode === 'practice' ? 'practice' : 'filled';
  const highlightMode = payload.highlightMode || 'row';
  const includeRhythm = payload.includeRhythmPattern !== false;
  const includeSummary = payload.includeSummaryBox !== false;
  const includeSelfEval = payload.includeSelfEval !== false;
  const showAnswerKey = Boolean(payload.showAnswerKey);
  const accent = payload.layoutStyle === 'minimal' ? '#111827' : payload.layoutStyle === 'modern' ? '#4F46E5' : '#0369A1';
  const blankKeys = new Set((payload.blankCells || []).map((cell) => `${cell.r},${cell.c}`));
  const rhythmTargets = payload.rhythmTargets || [2, 3, 4];
  const cellFont = size >= 12 ? 'text-[7px]' : size >= 10 ? 'text-[8px]' : 'text-[10px]';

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
              ✖️
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || `Çarpım Tablosu Haritası (${size} × ${size})`}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full text-white"
              style={{ backgroundColor: accent }}
            >
              {data.difficulty || payload.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {size} × {size} · {tableMode === 'practice' ? 'Boşluk Doldurma' : 'Dolu Tablo'}
            </span>
          </div>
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

      {/* Çarpım Tablosu */}
      <div className="rounded-2xl border-2 border-slate-300 bg-white p-2.5 break-inside-avoid shadow-sm overflow-hidden">
        <div
          className="grid gap-[2px]"
          style={{ gridTemplateColumns: `repeat(${size + 1}, minmax(0, 1fr))` }}
        >
          <div
            className="flex items-center justify-center rounded bg-slate-900 text-white font-black text-[9px] py-1"
          >
            ×
          </div>
          {Array.from({ length: size }, (_, i) => i + 1).map((col) => (
            <div
              key={`h-${col}`}
              className="flex items-center justify-center rounded font-black text-white text-[9px] py-1"
              style={{ backgroundColor: accent }}
            >
              {col}
            </div>
          ))}
          {Array.from({ length: size }, (_, rIdx) => rIdx + 1).map((row) => (
            <React.Fragment key={`row-${row}`}>
              <div
                className="flex items-center justify-center rounded font-black text-white text-[9px] py-1"
                style={{ backgroundColor: accent }}
              >
                {row}
              </div>
              {Array.from({ length: size }, (_, cIdx) => cIdx + 1).map((col) => {
                const value = row * col;
                const isBlank = tableMode === 'practice' && blankKeys.has(`${row},${col}`);
                const isDiagonal = highlightMode === 'diagonal' && row === col;
                const rowBg = highlightMode === 'row' ? ROW_TINTS[(row - 1) % ROW_TINTS.length] : '#FFFFFF';
                return (
                  <div
                    key={`${row}-${col}`}
                    className={`flex items-center justify-center rounded border border-slate-200 font-semibold py-[3px] ${cellFont} ${
                      isBlank
                        ? 'bg-amber-50 border-amber-400 text-amber-800 font-black'
                        : isDiagonal
                          ? 'text-white font-black'
                          : 'text-slate-800'
                    }`}
                    style={{
                      backgroundColor: isBlank
                        ? undefined
                        : isDiagonal
                          ? accent
                          : rowBg,
                    }}
                  >
                    {isBlank ? (showAnswerKey ? value : '?') : value}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
        {tableMode === 'practice' && (
          <p className="mt-2 text-[10px] font-semibold text-amber-800">
            “?” olan kutuları çarpım tablosundaki örüntüye göre doldurun.
          </p>
        )}
      </div>

      {/* Ritmik Sayma Şeritleri */}
      {includeRhythm && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50/70 p-3 space-y-3 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            🔁 Ritmik Sayma Şeritleri
          </div>
          {rhythmTargets.map((target) => (
            <div key={target} className="flex items-center gap-2 flex-wrap">
              <span
                className="px-2 py-0.5 rounded-lg text-[10px] font-black text-white shrink-0"
                style={{ backgroundColor: accent }}
              >
                {target}'şer
              </span>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((step) => {
                  const value = target * step;
                  const isHidden = tableMode === 'practice' && step % 3 === 0;
                  return (
                    <span
                      key={step}
                      className={`min-w-[34px] text-center text-[11px] font-bold rounded-lg border px-1.5 py-0.5 ${
                        isHidden
                          ? 'bg-white border-dashed border-amber-400 text-amber-800'
                          : 'bg-white border-slate-300 text-slate-800'
                      }`}
                    >
                      {isHidden ? (showAnswerKey ? value : '___') : value}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Özet */}
      {includeSummary && (
        <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-white p-3 space-y-2 break-inside-avoid">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
            📝 Çarpım Örüntüm
          </div>
          <div className="border-b border-slate-300" />
          <div className="border-b border-slate-300" />
        </div>
      )}

      {/* Cevap Anahtarı + Self Eval + Teacher Note */}
      <div className="space-y-2 break-inside-avoid">
        {showAnswerKey && tableMode === 'practice' && (payload.blankCells?.length || 0) > 0 && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700">
            <strong className="font-bold text-slate-900">Boş Kutu Cevapları:</strong>{' '}
            {(payload.blankCells || [])
              .map((cell) => `${cell.r} × ${cell.c} = ${cell.answer}`)
              .join(' · ')}
          </div>
        )}
        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Çarpım tablosunda nasıldım?</span>
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
              <span>😊 Kolayca Yaptım</span>
              <span>😐 Örüntüye Baktım</span>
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

export default InfographicMultiplicationMapSheet;
