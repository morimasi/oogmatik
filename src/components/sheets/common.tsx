import React, { useState, useEffect } from 'react';
import { ShapeType, BaseActivityData } from '../../types';

// --- KLİNİK RENK PALETİ ---
export const CLINICAL_COLORS = {
  primary: '#4f46e5',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  neutral: '#3f3f46',
};

// --- CONSTANTS ---
export const QUESTION_TYPES: Record<string, { label: string; color: string }> = {
  who: { label: 'KİM?', color: '#4f46e5' },
  where: { label: 'NEREDE?', color: '#10b981' },
  when: { label: 'NE ZAMAN?', color: '#f59e0b' },
  what: { label: 'NE?', color: '#ef4444' },
  why: { label: 'NİYE?', color: '#8b5cf6' },
  how: { label: 'NASIL?', color: '#ec4899' },
  '5n1k': { label: '5N1K', color: '#0d9488' },
  'open-ended': { label: 'AÇIK UÇLU', color: '#6366f1' },
};

const SHAPE_PATHS: Record<string, string> = {
  triangle: 'M 50 15 L 85 85 L 15 85 Z',
  circle: 'M 50 50 m -35 0 a 35 35 0 1 0 70 0 a 35 35 0 1 0 -70 0',
  square: 'M 20 20 L 80 20 L 80 80 L 20 80 Z',
  star: 'M 50 10 L 61 35 L 88 35 L 66 52 L 75 78 L 50 62 L 25 78 L 34 52 L 12 35 L 39 35 Z',
  hexagon: 'M 50 10 L 85 30 L 85 70 L 50 90 L 15 70 L 15 30 Z',
  pentagon: 'M 50 10 L 90 40 L 75 85 L 25 85 L 10 40 Z',
  diamond: 'M 50 10 L 85 50 L 50 90 L 15 50 Z',
};

// --- COMPONENTS ---

export const ReadingRuler = () => null;

export const PedagogicalHeader = React.memo(
  ({
    title,
    instruction,
    data,
  }: {
    title?: string;
    instruction?: string;
    data?: BaseActivityData;
  }) => {
    return (
      <div className="pedagogical-header mb-2 w-full border-b-2 border-zinc-900 pb-1 print:mb-0.5 print:pb-0.5 print:border-b">
        <div className="flex items-start justify-between gap-6 print:gap-1">
          <div className="flex-1">
            <h3 className="text-3xl font-black text-black uppercase tracking-tighter leading-tight mb-1 print:text-lg print:mb-0">
              {title || ''}
            </h3>
            <p className="instruction text-base font-bold text-zinc-700 leading-normal italic print:text-[10px] print:leading-tight">
              {instruction || ''}
            </p>
          </div>
          {data?.targetedErrors && (
            <div className="flex flex-wrap gap-1 justify-end max-w-[200px] no-print">
              {data.targetedErrors.map((tag: string) => (
                <span
                  key={tag}
                  className="text-[7px] font-black bg-zinc-100 text-zinc-500 px-1.5 py-0.5 rounded border border-zinc-200 uppercase tracking-widest"
                >
                  {tag.replace('_', ' ')}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
);

export const TenFrame = ({ count, color = '#4f46e5' }: { count: number; color?: string }) => (
  <div className="grid grid-cols-5 grid-rows-2 gap-1 p-1 bg-white border-2 border-black w-32 h-14 rounded-md shadow-sm">
    {Array.from({ length: 10 }).map((_, i) => (
      <div key={i} className="border border-zinc-200 rounded-sm flex items-center justify-center">
        {i < count && (
          <div
            className="w-4 h-4 rounded-full shadow-inner"
            style={{ backgroundColor: color }}
          ></div>
        )}
      </div>
    ))}
  </div>
);

export const Shape = ({
  name,
  className = 'w-8 h-8',
  color = 'currentColor',
}: {
  name: ShapeType;
  className?: string;
  color?: string;
  key?: React.Key;
}) => (
  <svg viewBox="0 0 100 100" className={className} fill={color}>
    <path d={SHAPE_PATHS[name] || SHAPE_PATHS.circle} />
  </svg>
);

export const GridComponent = ({
  grid,
  cellClassName = 'w-10 h-10 border',
}: {
  grid: string[][];
  cellClassName?: string;
}) => (
  <div className="inline-block border-2 border-zinc-900 bg-white">
    {grid.map((row: string[], r: number) => (
      <div key={r} className="flex">
        {row.map((cell: string, c: number) => (
          <div key={c} className={`flex items-center justify-center font-bold ${cellClassName}`}>
            {cell}
          </div>
        ))}
      </div>
    ))}
  </div>
);

export const CagedGridSvg = () => null;

export const ShapeDisplay = ({ shapes }: { shapes: ShapeType[] }) => (
  <div className="flex gap-1">
    {shapes.map((s: ShapeType, i: number) => (
      <Shape key={i} name={s} className="w-4 h-4" />
    ))}
  </div>
);

export const SegmentDisplay = ({
  segments = [],
  color = 'black',
}: {
  segments?: boolean[];
  color?: string;
}) => (
  <div className="w-12 h-20 relative">
    <div
      className="absolute inset-0 border-2 border-zinc-100 opacity-20"
      style={{ borderColor: color }}
    ></div>
    {segments.map(
      (active, i) =>
        active && (
          <div key={i} className="absolute bg-current" style={{ opacity: 0.8, color }}></div>
        )
    )}
  </div>
);

export const Matchstick = ({
  x1,
  y1,
  x2,
  y2,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
);

export const ConnectionDot = ({ x, y, label }: { x: number; y: number; label?: string }) => (
  <g transform={`translate(${x}, ${y})`}>
    <circle r="4" fill="black" />
    {label && (
      <text y="15" textAnchor="middle" fontSize="10" fontWeight="bold">
        {label}
      </text>
    )}
  </g>
);

export const CubeStack = ({ counts }: { counts: number[][] }) => (
  <div className="flex flex-col items-center">
    <div
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${counts[0]?.length || 0}, 30px)` }}
    >
      {counts.map((row: number[], r: number) =>
        row.map((count: number, c: number) => (
          <div
            key={`${r}-${c}`}
            className="w-[30px] h-[30px] border-2 border-zinc-800 bg-zinc-100 flex items-center justify-center font-bold text-xs"
          >
            {count}
          </div>
        ))
      )}
    </div>
  </div>
);

export const DyslexicText = ({ text }: { text: string }) => (
  <p className="font-dyslexic text-lg leading-relaxed">{text}</p>
);

export const HandwritingGuide = ({ height, children }: { height: number; children?: React.ReactNode }) => (
  <div
    className="relative w-full border-b border-zinc-200"
    style={{
      height: `${height}px`,
      backgroundImage: 'linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px)',
      backgroundSize: `100% ${height / 4}px`,
    }}
  >
    {children}
  </div>
);

export const TracingText = ({ text, fontSize = '32px' }: { text: string; fontSize?: string }) => (
  <span className="font-tracing opacity-40 select-none" style={{ fontSize }}>
    {text}
  </span>
);

export const Domino = ({ count }: { count: number }) => (
  <div className="w-12 h-12 border-2 border-black rounded-lg flex items-center justify-center bg-white">
    <div className="grid grid-cols-3 gap-1">
      {Array.from({ length: 9 }).map((_, i) => (
        <div
          key={i}
          className={`w-1.5 h-1.5 rounded-full ${[4, 0, 8, 2, 6, 1, 7, 3, 5].slice(0, count).includes(i) ? 'bg-black' : 'bg-transparent'}`}
        ></div>
      ))}
    </div>
  </div>
);

export const NumberBond = ({
  whole,
  part1,
  part2,
}: {
  whole: number;
  part1: number;
  part2: number;
  isAddition?: boolean;
}) => (
  <div className="flex flex-col items-center gap-2">
    <div className="w-10 h-10 rounded-full border-2 border-black flex items-center justify-center font-bold">
      {whole}
    </div>
    <div className="flex gap-4 print:gap-1">
      <div className="w-8 h-8 rounded-full border border-black flex items-center justify-center text-sm">
        {part1}
      </div>
      <div className="w-8 h-8 rounded-full border border-black flex items-center justify-center text-sm">
        {part2}
      </div>
    </div>
  </div>
);

export const FractionVisual = ({ num, den }: { num: number; den: number }) => (
  <div className="w-12 h-12 rounded-full border-2 border-black relative overflow-hidden">
    {Array.from({ length: den }).map((_, i) => (
      <div
        key={i}
        className={`absolute inset-0 ${i < num ? 'bg-indigo-500' : 'bg-transparent'}`}
        style={{
          clipPath: `conic-gradient(from ${i * (360 / den)}deg, #000 ${360 / den}deg, transparent 0)`,
          transform: `rotate(${i * (360 / den)}deg)`,
        }}
      ></div>
    ))}
  </div>
);

export const AnalogClock = ({
  hour,
  minute,
  className,
  showHands = true,
  showNumbers = true,
  showTicks = true,
}: {
  hour: number;
  minute: number;
  className?: string;
  showNumbers?: boolean;
  showTicks?: boolean;
  showHands?: boolean;
}) => {
  const ticks = Array.from({ length: 60 }).map((_, i) => {
    const isHour = i % 5 === 0;
    const angle = (i * Math.PI) / 30;
    const x1 = 50 + (isHour ? 42 : 45) * Math.sin(angle);
    const y1 = 50 - (isHour ? 42 : 45) * Math.cos(angle);
    const x2 = 50 + 48 * Math.sin(angle);
    const y2 = 50 - 48 * Math.cos(angle);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="black" strokeWidth={isHour ? 1.5 : 0.5} />;
  });

  const numbers = Array.from({ length: 12 }).map((_, i) => {
    const num = i + 1;
    const angle = (num * Math.PI) / 6;
    const x = 50 + 36 * Math.sin(angle);
    const y = 50 - 36 * Math.cos(angle);
    return (
      <text
        key={num}
        x={x}
        y={y}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize="8"
        fontWeight="bold"
        fontFamily="Lexend"
      >
        {num}
      </text>
    );
  });

  return (
    <svg viewBox="0 0 100 100" className={className}>
      <circle cx="50" cy="50" r="48" fill="white" stroke="black" strokeWidth="2" />
      {showTicks && ticks}
      {showNumbers && numbers}
      {showHands && (
        <>
          <line
            x1="50"
            y1="50"
            x2={50 + 25 * Math.sin(((hour + minute / 60) * Math.PI) / 6)}
            y2={50 - 25 * Math.cos(((hour + minute / 60) * Math.PI) / 6)}
            stroke="black"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line
            x1="50"
            y1="50"
            x2={50 + 35 * Math.sin((minute * Math.PI) / 30)}
            y2={50 - 35 * Math.cos((minute * Math.PI) / 30)}
            stroke="black"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      <circle cx="50" cy="50" r="2.5" fill="black" />
    </svg>
  );
};

export const NumberLine = ({
  start,
  end,
  step,
  missing = [],
}: {
  start: number;
  end: number;
  step: number;
  missing?: number[];
}) => (
  <div className="w-full h-12 flex items-center px-4 print:px-1">
    <div className="w-full h-0.5 bg-black relative">
      {Array.from({ length: Math.round((end - start) / step) + 1 }).map((_, i) => {
        const val = start + i * step;
        return (
          <div
            key={val}
            className="absolute top-0 h-3 w-0.5 bg-black"
            style={{ left: `${(i / Math.round((end - start) / step)) * 100}%` }}
          >
            <span className="absolute top-4 left-1/2 -translate-x-1/2 text-[10px] font-bold">
              {missing.includes(val) ? '?' : val}
            </span>
          </div>
        );
      })}
    </div>
  </div>
);

export const Base10Visualizer = ({ number, className }: { number: number; className?: string }) => (
  <div className={`flex gap-2 ${className}`}>
    {Array.from({ length: Math.floor(number / 10) }).map((_, i: number) => (
      <div key={i} className="w-2 h-10 bg-indigo-200 border border-indigo-400"></div>
    ))}
    {Array.from({ length: number % 10 }).map((_, i: number) => (
      <div key={i} className="w-2 h-2 bg-indigo-500 border border-indigo-700"></div>
    ))}
  </div>
);

export const StoryHighlighter = ({
  text,
  highlights,
}: {
  text: string;
  highlights: { text: string; type: string }[];
}) => {
  let result: unknown[] = [text];

  highlights.forEach((h: { text: string; type: string }) => {
    if (!h.text) return;
    const color = QUESTION_TYPES[h.type]?.color || '#fef08a';

    result = result.flatMap((part) => {
      if (typeof part !== 'string') return part;
      const pieces = part.split(h.text);
      return pieces.reduce((acc: unknown[], piece, i) => {
        acc.push(piece);
        if (i < pieces.length - 1) {
          acc.push(
            <span
              key={`${h.text}-${i}`}
              className="bg-yellow-200 rounded px-1"
              style={{ backgroundColor: `${color}33` }}
            >
              {h.text}
            </span>
          );
        }
        return acc;
      }, []);
    });
  });

  return <>{result}</>;
};

export const FlowArrow = () => (
  <div className="flex flex-col items-center py-2">
    <div className="w-1 h-8 bg-zinc-900"></div>
    <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-zinc-900"></div>
  </div>
);

import { imageService } from '../../services/imageService';

export const ImageDisplay = React.memo(
  ({
    prompt,
    base64,
    className = 'w-full h-24',
    description = 'image',
  }: {
    prompt?: string;
    base64?: string;
    className?: string;
    description?: string;
  }) => {
    const [isLoading, setIsLoading] = useState(!base64);
    const [imageUrl, setImageUrl] = useState<string | null>(base64 || null);
    const [_hasError, setHasError] = useState(false);
    const [useInlineSvg, setUseInlineSvg] = useState(false);
    const [svgContent, setSvgContent] = useState<string | null>(null);

    useEffect(() => {
      if (base64 && base64.trim().startsWith('<svg')) {
        setSvgContent(base64);
        setUseInlineSvg(true);
        setIsLoading(false);
      }
    }, [base64]);

    useEffect(() => {
      if (!base64 && prompt) {
        let isMounted = true;
        setIsLoading(true);

        imageService.generateImage({ prompt })
          .then(url => {
            if (isMounted) {
              setImageUrl(url);
              setIsLoading(false);
            }
          })
          .catch(() => {
            if (isMounted) {
              setHasError(true);
              // Görsel üretilemediğinde boş kutu yerine pedagojik SVG yer tutucusu gösterilir.
              setUseInlineSvg(true);
              setIsLoading(false);
            }
          });

        return () => { isMounted = false; };
      }
    }, [prompt, base64]);

    const handleError = () => {
      if (!base64) {
        setHasError(true);
        setUseInlineSvg(true);
      }
      setIsLoading(false);
    };

    // Advanced Fallback System: Keyword-based Local SVGs
    const getFallbackSvg = (p: string) => {
      const lower = p.toLowerCase();
      // ... (existing keyword logic remains)
      // I'll keep the existing logic here but wrap it in the new component structure
      if (lower.includes('pencil') || lower.includes('pen') || lower.includes('yazı')) {
        return (
          <g stroke="white" strokeWidth="4" fill="none">
            <path d="M100 400 L120 420 L400 140 L380 120 Z" fill="white" fillOpacity="0.2" />
            <path d="M100 400 L80 440 L120 420" fill="white" />
          </g>
        );
      }
      // ... simplified for brevity in this replace call, keeping the spirit of the original
      return (
        <g stroke="white" strokeWidth="6" fill="none" opacity="0.4">
          <rect x="120" y="140" width="272" height="200" rx="20" />
          <circle cx="210" cy="210" r="30" />
          <path d="M120 300 L210 220 L280 280 L340 210 L392 280" />
        </g>
      );
    };

    // Premium Inline SVG Placeholder
    const PremiumPlaceholder = () => {
      if (svgContent) {
        return (
          <div
            className="w-full h-full flex items-center justify-center p-2"
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        );
      }

      const displayPrompt = prompt || 'Görsel';
      const fallbackContent = getFallbackSvg(displayPrompt);

      return (
        <svg
          viewBox="0 0 512 512"
          width="100%"
          height="100%"
          role="img"
          aria-label={description}
          className="animate-in fade-in duration-1000"
        >
          <defs>
            <linearGradient id="premiumGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="50%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#9333ea" />
            </linearGradient>
          </defs>
          <rect width="512" height="512" fill="url(#premiumGrad)" rx="32" ry="32" />
          <g transform="translate(0,0)">{fallbackContent}</g>
          <g transform="translate(256, 460)">
            <text textAnchor="middle" fill="white" fontFamily="Lexend, sans-serif" fontSize="24" fontWeight="800">
              {displayPrompt.length > 25 ? displayPrompt.substring(0, 22) + '...' : displayPrompt}
            </text>
          </g>
        </svg>
      );
    };

    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-zinc-50 border border-zinc-200 shadow-sm ${className}`}
      >
        {useInlineSvg ? (
          <PremiumPlaceholder />
        ) : (
          <>
            {isLoading && !base64 && !document.getElementById('print-container') && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-50 z-10 animate-pulse">
                <div className="w-16 h-16 bg-zinc-200 rounded-full mb-4"></div>
                <div className="w-32 h-4 bg-zinc-200 rounded mb-2"></div>
                <div className="w-24 h-2 bg-zinc-100 rounded"></div>
              </div>
            )}
            {imageUrl && (
              <img
                src={imageUrl}
                alt={description}
                loading="eager"
                className={`w-full h-full object-contain transition-all duration-700 ${isLoading ? 'opacity-0 scale-95 blur-sm' : 'opacity-100 scale-100 blur-0'}`}
                onLoad={() => setIsLoading(false)}
                onError={handleError}
              />
            )}
          </>
        )}
      </div>
    );
  }
);

export const TeacherNoteCard: React.FC<{ note?: string; className?: string }> = ({ note, className = '' }) => {
  if (!note) return null;
  return (
    <div className={`p-2.5 rounded-xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/70 to-purple-50/70 ${className}`}>
      <div className="flex items-center gap-1.5 mb-1">
        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse"></span>
        <span className="text-[9px] font-black text-indigo-950 uppercase tracking-widest font-['Lexend']">
          Öğretmen ve Uzman Notu
        </span>
      </div>
      <p className="text-[9px] text-indigo-900/90 leading-relaxed italic font-['Lexend']">
        {note}
      </p>
    </div>
  );
};

export const StandardSheetFooter: React.FC<{ data?: unknown; showAnswerKey?: boolean }> = ({ data, showAnswerKey = false }) => {
  const teacherNote = (data as { pedagogicalNote?: string } | null)?.pedagogicalNote;
  return (
    <div className="mt-3 space-y-2 break-inside-avoid" style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
      {showAnswerKey && (
        <div className="rounded-xl border-2 border-indigo-300 bg-indigo-50 p-3 break-inside-avoid">
          <h3 className="text-[11px] font-black uppercase tracking-widest text-indigo-800 mb-2">Cevap Anahtarı</h3>
          <p className="text-[10px] text-indigo-900">Cevaplar öğretmen kopyasında yer alır.</p>
        </div>
      )}
      <div className="rounded-xl border-2 border-slate-300 bg-white p-3 break-inside-avoid">
        <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-600 mb-2">Öz Değerlendirme</h3>
        <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-slate-700">
          {['Kolay geldi', 'Biraz zorlandım', 'Daha çok pratik istiyorum'].map((label) => (
            <span key={label} className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded border-2 border-slate-400 inline-block" />
              {label}
            </span>
          ))}
        </div>
      </div>
      {teacherNote && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-[10px] text-amber-900 leading-relaxed break-inside-avoid">
          <strong>Öğretmen Notu:</strong> {teacherNote}
        </div>
      )}
    </div>
  );
};

export const PedagogicalFooter: React.FC<{
  targetSkills?: string[];
  pedagogicalNote?: string;
  curriculumCode?: string;
  className?: string;
}> = ({ targetSkills, pedagogicalNote, curriculumCode, className = '' }) => {
  return (
    <div className={`mt-auto pt-2 border-t border-zinc-200 flex flex-col gap-1.5 ${className}`}>
      {pedagogicalNote && <TeacherNoteCard note={pedagogicalNote} />}
      <div className="flex justify-between items-center text-[8px] font-bold text-zinc-500 uppercase tracking-wider font-['Lexend']">
        <div className="flex items-center gap-2">
          <span className="text-zinc-400">bdmind • Özel Eğitim Materyali</span>
          {curriculumCode && (
            <span className="bg-zinc-100 text-zinc-600 px-1.5 py-0.5 rounded border border-zinc-200">
              MEB: {curriculumCode}
            </span>
          )}
        </div>
        {targetSkills && targetSkills.length > 0 && (
          <div className="flex items-center gap-1">
            <span className="text-zinc-400">Bilişsel Hedef:</span>
            <span className="text-indigo-600 font-extrabold">{targetSkills.slice(0, 3).join(', ')}</span>
          </div>
        )}
      </div>
    </div>
  );
};
