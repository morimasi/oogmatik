import React from 'react';

type ClockVariant = 'analog-to-digital' | 'digital-to-analog' | 'verbal-match';
type ClockSubVariant = 'standard' | 'no-minute' | 'no-hour' | 'full' | 'numbers-only' | 'blank' | '4-options' | '6-options';

interface ClockItem {
  hour: number;
  minute: number;
  timeString?: string;
  problemText?: string;
  verbalTime?: string;
  options?: string[];
  variant?: ClockVariant;
  subVariant?: ClockSubVariant;
  answerText?: string;
}

interface ClockSettings {
  showNumbers?: boolean;
  showTicks?: boolean;
  showHands?: boolean;
  showOptions?: boolean;
  difficulty?: string;
  precision?: string;
  itemCount?: number;
  mixedMode?: boolean;
  includeElapsed?: boolean;
  includeRoutine?: boolean;
  is24Hour?: boolean;
  includeSelfEval?: boolean;
  showAnswerKey?: boolean;
  variant?: string;
  subVariant?: string;
}

interface RoutineSlot {
  time: string;
  activity: string;
}

interface ClockReadingSheetData {
  title?: string;
  instruction?: string;
  difficulty?: string;
  difficultyLevel?: string;
  pedagogicalNote?: string;
  variant?: ClockVariant;
  subVariant?: string;
  clocks?: ClockItem[];
  routine?: RoutineSlot[];
  settings?: ClockSettings;
  data?: {
    title?: string;
    instruction?: string;
    variant?: ClockVariant;
    subVariant?: string;
    clocks?: ClockItem[];
    routine?: RoutineSlot[];
    settings?: ClockSettings;
    pedagogicalNote?: string;
  };
}

interface ClockReadingSheetProps {
  data: ClockReadingSheetData;
}

const SUB_FALLBACK: Record<ClockVariant, ClockSubVariant> = {
  'analog-to-digital': 'standard',
  'digital-to-analog': 'full',
  'verbal-match': '4-options',
};

const VARIANT_LABEL: Record<ClockVariant, string> = {
  'analog-to-digital': 'Analog → Dijital',
  'digital-to-analog': 'Dijital → Çizim',
  'verbal-match': 'Sözel Eşleştirme',
};

const PRECISION_LABEL: Record<string, string> = {
  'hour': 'Tam saat',
  '30-min': '30 dakika',
  '15-min': '15 dakika',
  '5-min': '5 dakika',
  '1-min': '1 dakika',
};

const ClockSvg = ({
  hour,
  minute,
  showNumbers = true,
  showTicks = true,
  showHourHand = true,
  showMinuteHand = true,
  showCenterDot = true,
  size = 84,
}: {
  hour: number;
  minute: number;
  showNumbers?: boolean;
  showTicks?: boolean;
  showHourHand?: boolean;
  showMinuteHand?: boolean;
  showCenterDot?: boolean;
  size?: number;
}) => {
  const cx = 50;
  const cy = 50;
  const r = 46;

  const ticks = !showTicks ? null : Array.from({ length: 60 }).map((_, i) => {
    const isHour = i % 5 === 0;
    const a = (i * Math.PI) / 30;
    return (
      <line
        key={i}
        x1={cx + (isHour ? 42 : 45) * Math.sin(a)}
        y1={cy - (isHour ? 42 : 45) * Math.cos(a)}
        x2={cx + 48 * Math.sin(a)}
        y2={cy - 48 * Math.cos(a)}
        stroke="#1a1a2e"
        strokeWidth={isHour ? 2 : 0.8}
        strokeLinecap="round"
      />
    );
  });

  const numbers = !showNumbers ? null : Array.from({ length: 12 }).map((_, i) => {
    const num = i + 1;
    const a = (num * Math.PI) / 6;
    return (
      <text
        key={num}
        x={cx + 36 * Math.sin(a)}
        y={cy - 36 * Math.cos(a)}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={9}
        fontWeight="800"
        fontFamily="Lexend, sans-serif"
        fill="#1a1a2e"
      >
        {num}
      </text>
    );
  });

  const hAngle = ((hour + minute / 60) * Math.PI) / 6;
  const mAngle = (minute * Math.PI) / 30;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ display: 'block' }}>
      <circle cx={cx} cy={cy} r={r} fill="white" stroke="#1a1a2e" strokeWidth={2.5} />
      {ticks}
      {numbers}
      {showHourHand && (
        <line
          x1={cx}
          y1={cy}
          x2={cx + 24 * Math.sin(hAngle)}
          y2={cy - 24 * Math.cos(hAngle)}
          stroke="#1a1a2e"
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      )}
      {showMinuteHand && (
        <line
          x1={cx}
          y1={cy}
          x2={cx + 34 * Math.sin(mAngle)}
          y2={cy - 34 * Math.cos(mAngle)}
          stroke="#1a1a2e"
          strokeWidth={2}
          strokeLinecap="round"
        />
      )}
      {showCenterDot && <circle cx={cx} cy={cy} r={3} fill="#1a1a2e" />}
    </svg>
  );
};

export const ClockReadingSheet: React.FC<ClockReadingSheetProps> = ({ data }) => {
  const resolved = data?.data || data;
  const settings: ClockSettings = resolved?.settings || data?.settings || {};
  const clocks: ClockItem[] = resolved?.clocks || data?.clocks || [];
  const routine: RoutineSlot[] = resolved?.routine || data?.routine || [];

  const variantRoot = (resolved?.variant || data?.variant || settings.variant || 'analog-to-digital') as ClockVariant;
  const subVariantRoot = (resolved?.subVariant || data?.subVariant || settings.subVariant || SUB_FALLBACK[variantRoot]) as ClockSubVariant;

  const showNumbers = settings.showNumbers !== false;
  const showTicks = settings.showTicks !== false;
  const includeSelfEval = settings.includeSelfEval !== false;
  const showAnswerKey = Boolean(settings.showAnswerKey);
  const mixedMode = settings.mixedMode === true || resolved?.variant === undefined && settings.variant === undefined;

  const difficulty = settings.difficulty || data?.difficulty || data?.difficultyLevel || 'Orta';
  const precisionLabel = PRECISION_LABEL[settings.precision || '15-min'] || '15 dakika';
  const teacherNote = data?.pedagogicalNote || resolved?.pedagogicalNote;

  if (clocks.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 font-lexend">
        Saat verisi hazırlanamadı.
      </div>
    );
  }

  const cols = clocks.length > 12 ? 4 : clocks.length > 8 ? 3 : 2;

  return (
    <div
      className="w-full font-lexend text-slate-900 space-y-4 print:space-y-3"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* Başlık ve öğrenci bilgi şeridi */}
      <div className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-4 break-inside-avoid">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-white flex items-center justify-center text-xl shrink-0">
              ⏰
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                {data.title || resolved?.title || 'Saat Okuma Atölyesi'}
              </h2>
              <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                {data.instruction || resolved?.instruction}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-500 text-white">
              {difficulty}
            </span>
            <span className="text-[10px] font-semibold text-slate-600">
              {clocks.length} Saat · {mixedMode ? 'Karışık' : VARIANT_LABEL[variantRoot]}
            </span>
            <span className="text-[9px] font-semibold text-slate-500">Hassasiyet: {precisionLabel}</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-2 mt-3 border-t border-amber-200 text-[11px] text-slate-700">
          {['Ad Soyad', 'Sınıf', 'Tarih'].map((label) => (
            <div key={label} className="flex items-end gap-1.5">
              <span className="font-bold whitespace-nowrap">{label}:</span>
              <span className="flex-1 border-b border-dashed border-amber-300 h-4" />
            </div>
          ))}
        </div>
      </div>

      {/* Saat kartları */}
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {clocks.map((clock, index) => {
          const itemVariant: ClockVariant = clock.variant || variantRoot;
          const itemSub: ClockSubVariant =
            clock.subVariant || (itemVariant === variantRoot ? subVariantRoot : SUB_FALLBACK[itemVariant]);
          const timeString = clock.timeString || `${String(clock.hour).padStart(2, '0')}:${String(clock.minute).padStart(2, '0')}`;

          const hideMinuteHand = itemVariant === 'analog-to-digital' && itemSub === 'no-minute';
          const hideHourHand = itemVariant === 'analog-to-digital' && itemSub === 'no-hour';
          const blankClock = itemVariant === 'digital-to-analog' && itemSub === 'blank';
          const numbersOnly = itemVariant === 'digital-to-analog' && itemSub === 'numbers-only';
          const isVerbal = itemVariant === 'verbal-match';

          return (
            <div
              key={index}
              className="flex flex-col items-center gap-1.5 p-2.5 print:p-2 border-2 border-zinc-800 rounded-2xl bg-white break-inside-avoid relative"
            >
              <div className="absolute -top-2 -left-2 w-5 h-5 bg-zinc-800 text-white rounded-full flex items-center justify-center font-black text-[8px] border-2 border-white shadow-sm z-10">
                {index + 1}
              </div>

              {itemVariant === 'analog-to-digital' && (
                <>
                  <ClockSvg
                    hour={clock.hour}
                    minute={clock.minute}
                    showNumbers={showNumbers}
                    showTicks={showTicks}
                    showHourHand={!hideHourHand}
                    showMinuteHand={!hideMinuteHand}
                  />
                  {clock.problemText && (
                    <div className="text-[8px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-1.5 py-0.5 text-center leading-tight">
                      {clock.problemText}
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <div className="w-9 h-7 border-2 border-zinc-800 rounded-md bg-zinc-50 flex items-center justify-center text-[9px] font-mono font-black text-zinc-400">
                      00
                    </div>
                    <span className="font-black text-sm text-zinc-800">:</span>
                    <div className="w-9 h-7 border-2 border-zinc-800 rounded-md bg-zinc-50 flex items-center justify-center text-[9px] font-mono font-black text-zinc-400">
                      00
                    </div>
                  </div>
                </>
              )}

              {itemVariant === 'digital-to-analog' && (
                <>
                  <div className="bg-zinc-900 text-amber-400 font-mono font-black text-base px-3 py-1 rounded-lg border-2 border-zinc-800 tracking-widest">
                    {timeString}
                  </div>
                  {clock.problemText && (
                    <div className="text-[8px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-1.5 py-0.5 text-center leading-tight">
                      {clock.problemText}
                    </div>
                  )}
                  <ClockSvg
                    hour={clock.hour}
                    minute={clock.minute}
                    showNumbers={!blankClock && !numbersOnly && showNumbers}
                    showTicks={!blankClock && !numbersOnly && showTicks}
                    showHourHand={false}
                    showMinuteHand={false}
                    showCenterDot={!blankClock}
                  />
                </>
              )}

              {isVerbal && (
                <>
                  <div className="text-[9px] font-bold text-zinc-700 text-center leading-tight bg-zinc-100 px-2 py-1 rounded-lg border border-zinc-200 w-full">
                    {clock.verbalTime || timeString}
                    {clock.problemText && (
                      <span className="block text-[7px] font-medium text-amber-600 mt-0.5">{clock.problemText}</span>
                    )}
                  </div>
                  {clock.options && clock.options.length > 0 && (
                    <div className="grid grid-cols-2 gap-1 w-full mt-0.5">
                      {clock.options.map((option, optionIndex) => {
                        const [h, m] = option.split(':').map(Number);
                        const isCorrect = option === timeString || (h === clock.hour && m === clock.minute);
                        return (
                          <div
                            key={optionIndex}
                            className={`p-1 rounded-lg border-2 flex flex-col items-center gap-0.5 ${
                              showAnswerKey && isCorrect
                                ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200'
                                : 'border-zinc-200 bg-white'
                            }`}
                          >
                            <ClockSvg
                              hour={Number.isFinite(h) ? h : 0}
                              minute={Number.isFinite(m) ? m : 0}
                              showNumbers={showNumbers}
                              showTicks={showTicks}
                              size={48}
                            />
                            <span className="text-[7px] font-mono font-black text-zinc-700">{option}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Günlük rutin çizelgesi */}
      {settings.includeRoutine && routine.length > 0 && (
        <div className="rounded-xl border-2 border-slate-300 bg-white p-3 break-inside-avoid">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-600 mb-2">
            Günlük Rutin Çizelgesi
          </h3>
          <div className="grid grid-cols-5 gap-2">
            {routine.map((slot, index) => (
              <div key={index} className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-center">
                <div className="text-[11px] font-mono font-black text-amber-700">{slot.time}</div>
                <div className="text-[8px] font-semibold text-slate-600 leading-tight mt-0.5">{slot.activity}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showAnswerKey && (
        <div className="rounded-xl border-2 border-indigo-300 bg-indigo-50 p-3 break-inside-avoid">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-indigo-800 mb-2">
            Cevap Anahtarı
          </h3>
          <div className="grid grid-cols-4 gap-x-3 gap-y-1 text-[11px] text-indigo-900">
            {clocks.map((clock, index) => (
              <div key={index}>
                <strong>{index + 1}.</strong> {clock.answerText || clock.timeString}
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

export default ClockReadingSheet;
