import React from 'react';

export type ScaleSheetShape = 'circle' | 'triangle' | 'square';

export interface ScaleSheetItem {
  id: string;
  display: string;
  symbols: ScaleSheetShape[];
  knownValues: Partial<Record<ScaleSheetShape, number>>;
  total: number;
  unknownShape: ScaleSheetShape | null;
  answer: number;
  isInequality: boolean;
  inequalityText?: string;
}

export interface VisualEquationScaleSheetPayload {
  maxWeight: number;
  includeInequality?: boolean;
  includeBalanceVisuals?: boolean;
  showStepHints?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  items: ScaleSheetItem[];
  difficulty?: string;
}

interface VisualEquationScaleSheetProps {
  data: {
    title?: string;
    instruction?: string;
    difficulty?: string;
    pedagogicalNote?: string;
    visualEquationScaleData?: VisualEquationScaleSheetPayload;
  };
}

const SYMBOL_TEXT: Record<ScaleSheetShape, string> = {
  circle: '●',
  triangle: '▲',
  square: '■',
};

const ShapeMark: React.FC<{ shape: ScaleSheetShape; x: number; y: number; size?: number }> = ({
  shape,
  x,
  y,
  size = 18,
}) => {
  if (shape === 'circle') {
    return <circle cx={x} cy={y} r={size / 2} fill="#4F46E5" stroke="#312E81" strokeWidth={1.5} />;
  }
  if (shape === 'triangle') {
    return (
      <polygon
        points={`${x},${y - size / 2} ${x + size / 2},${y + size / 2} ${x - size / 2},${y + size / 2}`}
        fill="#0D9488"
        stroke="#115E59"
        strokeWidth={1.5}
      />
    );
  }
  return (
    <rect
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      rx={2}
      fill="#D97706"
      stroke="#92400E"
      strokeWidth={1.5}
    />
  );
};

const BalanceScaleSvg: React.FC<{ item: ScaleSheetItem; showAnswer: boolean }> = ({ item, showAnswer }) => {
  const leftSymbols = item.symbols;
  const panY = 58;
  const counts = leftSymbols.length;
  return (
    <svg viewBox="0 0 240 110" className="w-full h-auto" role="img" aria-label="Terazi dengesi">
      {/* Direk ve taban */}
      <line x1={120} y1={28} x2={120} y2={96} stroke="#334155" strokeWidth={3} />
      <polygon points="120,96 104,104 136,104" fill="#334155" />
      {/* Kiriş */}
      <line
        x1={38}
        y1={item.isInequality ? 32 : 28}
        x2={202}
        y2={item.isInequality ? 24 : 28}
        stroke="#0F172A"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={120} cy={27} r={5} fill="#0F172A" />
      {/* Sol kefe */}
      <line x1={38} y1={item.isInequality ? 32 : 28} x2={38} y2={panY} stroke="#64748B" strokeWidth={1.5} />
      <path d={`M 16 ${panY} Q 38 ${panY + 18} 60 ${panY}`} fill="#EEF2FF" stroke="#4F46E5" strokeWidth={2} />
      {leftSymbols.slice(0, 4).map((shape, index) => (
        <ShapeMark
          key={`${shape}-${index}`}
          shape={shape}
          x={38 - (Math.min(counts, 4) - 1) * 8 + index * 16}
          y={panY - 12}
          size={14}
        />
      ))}
      {/* Sağ kefe */}
      <line x1={202} y1={item.isInequality ? 24 : 28} x2={202} y2={panY} stroke="#64748B" strokeWidth={1.5} />
      <path d={`M 180 ${panY} Q 202 ${panY + 18} 224 ${panY}`} fill="#FFF7ED" stroke="#D97706" strokeWidth={2} />
      <text x={202} y={panY - 6} textAnchor="middle" fontSize="15" fontWeight={900} fill="#92400E">
        {item.total}
      </text>
      {item.isInequality && (
        <text x={202} y={panY + 34} textAnchor="middle" fontSize="9" fontWeight={800} fill="#B45309">
          {showAnswer ? `En küçük: ${item.answer}` : 'En küçük ?'}
        </text>
      )}
    </svg>
  );
};

export const VisualEquationScaleSheet: React.FC<VisualEquationScaleSheetProps> = ({ data }) => {
  const payload = data.visualEquationScaleData;
  if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">Terazi verisi hazırlanamadı.</div>
    );
  }

  const includeBalanceVisuals = payload.includeBalanceVisuals !== false;
  const showStepHints = payload.showStepHints !== false;
  const includeSelfEval = payload.includeSelfEval !== false;
  const showAnswerKey = Boolean(payload.showAnswerKey);
  const unknownKey = (item: ScaleSheetItem): string => {
    if (item.isInequality) return '●';
    return item.unknownShape ? SYMBOL_TEXT[item.unknownShape] : '?';
  };

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık */}
      <div className="rounded-2xl border-2 border-violet-600 bg-violet-50 p-4 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-violet-600 text-white flex items-center justify-center text-xl shrink-0">
              ⚖️
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || 'Görsel Terazi & Denklem Dengesi'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">{data.instruction}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-violet-600 text-white">
              {data.difficulty || payload.difficulty || 'Orta'}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {payload.items.length} Denge · Maks: {payload.maxWeight}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-violet-200 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-violet-300 h-4" />
            </div>
          ))}
        </div>
      </div>

      {showStepHints && (
        <div className="rounded-xl border border-violet-200 bg-violet-50/60 px-3.5 py-2 text-[11px] text-violet-900">
          <strong>İpucu:</strong> İki kefe dengede olduğunda toplam ağırlık eşittir. Bilinen şeklin
          değerini toplamdan çıkararak bilinmeyeni bulun.
        </div>
      )}

      {/* Sorular */}
      <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3">
        {payload.items.map((item, index) => (
          <div
            key={item.id}
            className="rounded-2xl border-2 border-slate-300 bg-white p-3 break-inside-avoid shadow-sm flex flex-col gap-2"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-violet-600 text-white text-[11px] font-black flex items-center justify-center">
                  {index + 1}
                </span>
                <span className="text-[11px] font-black text-slate-800">{item.display}</span>
              </div>
              <span className="text-[11px] font-extrabold text-violet-700">
                {unknownKey(item)} ={' '}
                <span className="inline-block w-12 border-b-2 border-dashed border-violet-400 text-center align-middle">
                  {showAnswerKey ? item.answer : ''}
                </span>
              </span>
            </div>
            {includeBalanceVisuals ? (
              <BalanceScaleSvg item={item} showAnswer={showAnswerKey} />
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-center text-xs font-bold text-slate-700">
                {item.display} → {unknownKey(item)} = ______
              </div>
            )}
            {item.isInequality && (
              <div className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                Eşitsizliği sağlayan en küçük tam sayıyı yazın.
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Cevap Anahtarı + Self Eval + Teacher Note */}
      <div className="space-y-2 break-inside-avoid">
        {showAnswerKey && (
          <div className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-700">
            <strong className="font-bold text-slate-900">Cevap Anahtarı:</strong>{' '}
            {payload.items
              .map((item, i) => `${i + 1}) ${unknownKey(item)} = ${item.answer}`)
              .join(' · ')}
          </div>
        )}
        {includeSelfEval && (
          <div className="rounded-xl border border-slate-300 bg-white px-4 py-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Teraziyi dengelerken nasıldım?</span>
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

export default VisualEquationScaleSheet;
