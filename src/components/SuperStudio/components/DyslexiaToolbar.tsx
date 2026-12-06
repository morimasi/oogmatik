import React, { useEffect, useState } from 'react';
import { Eye, Ruler, Volume2, VolumeX, Sparkles } from 'lucide-react';

interface DyslexiaToolbarProps {
  bionicEnabled: boolean;
  onToggleBionic: () => void;
  syllableEnabled: boolean;
  onToggleSyllable: () => void;
  rulerEnabled: boolean;
  onToggleRuler: () => void;
  isSpeaking: boolean;
  onToggleSpeak: () => void;
  atesmanScore?: number;
  levelLabel?: string;
}

export const DyslexiaToolbar: React.FC<DyslexiaToolbarProps> = ({
  bionicEnabled,
  onToggleBionic,
  syllableEnabled,
  onToggleSyllable,
  rulerEnabled,
  onToggleRuler,
  isSpeaking,
  onToggleSpeak,
  atesmanScore,
  levelLabel,
}) => {
  return (
    <div className="print:hidden flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/60 border border-white/10 backdrop-blur-md text-xs text-slate-200">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleBionic}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-all ${
            bionicEnabled
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
          title="Biyonik Okuma Modu"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Biyonik</span>
        </button>

        <button
          type="button"
          onClick={onToggleSyllable}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-all ${
            syllableEnabled
              ? 'bg-teal-600 text-white shadow-sm'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
          title="Hece Renklendirme"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Heceleme</span>
        </button>

        <button
          type="button"
          onClick={onToggleRuler}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-all ${
            rulerEnabled
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
          title="Okuma Cetveli"
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>Cetvel</span>
        </button>

        <button
          type="button"
          onClick={onToggleSpeak}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-all ${
            isSpeaking
              ? 'bg-rose-600 text-white shadow-sm'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
          title="Sesli Dinle (tr-TR)"
        >
          {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{isSpeaking ? 'Durdur' : 'Dinle'}</span>
        </button>
      </div>

      {typeof atesmanScore === 'number' && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px]">
          <span className="text-slate-400">Okunabilirlik:</span>
          <span className="font-semibold text-emerald-400">{atesmanScore}/100</span>
          {levelLabel && <span className="text-slate-300">({levelLabel})</span>}
        </div>
      )}
    </div>
  );
};

interface ReadingRulerOverlayProps {
  active: boolean;
  bandHeight?: number;
}

export const ReadingRulerOverlay: React.FC<ReadingRulerOverlayProps> = ({
  active,
  bandHeight = 76,
}) => {
  const [y, setY] = useState<number>(240);

  useEffect(() => {
    if (!active) return;
    const onMove = (e: MouseEvent) => setY(e.clientY);
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [active]);

  if (!active) return null;

  return (
    <div className="print:hidden pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute left-0 right-0 top-0 bg-slate-950/35 transition-all duration-75"
        style={{ height: Math.max(0, y - bandHeight / 2) }}
      />
      <div
        className="absolute left-0 right-0 border-y-2 border-amber-400/70 bg-transparent"
        style={{ top: Math.max(0, y - bandHeight / 2), height: bandHeight }}
      />
      <div
        className="absolute left-0 right-0 bottom-0 bg-slate-950/35 transition-all duration-75"
        style={{ top: y + bandHeight / 2 }}
      />
    </div>
  );
};
