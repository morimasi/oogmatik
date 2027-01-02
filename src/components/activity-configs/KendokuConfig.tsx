import React from 'react';
import { GeneratorOptions } from '../../types';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const KendokuConfig = ({ options, onChange }: ConfigProps) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const o = (opts.kendoku && typeof opts.kendoku === 'object' ? opts.kendoku : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested (kendoku)
  const pick = <T,>(key: string, fallback: T): T => {
    for (const source of [cp, opts, legacy, o]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value as T;
    }
    return fallback;
  };

  const update = (key: string, val: unknown) => {
    onChange('kendoku', { ...o, [key]: val });
    onChange('customParams', { ...cp, [key]: val });
    onChange(key as keyof GeneratorOptions, val);
  };

  const gridSize = Number(pick('gridSize', 4));
  const puzzleCount = Number(pick('puzzleCount', gridSize >= 5 ? 2 : 4));
  const operationSet = String(pick('operationSet', 'add_sub')); // 'add_only' | 'add_sub' | 'all_ops'
  const cageComplexity = String(pick('cageComplexity', 'medium')); // 'simple' | 'medium' | 'complex'
  const hintRatio = Number(pick('hintRatio', 15)); // 0, 15, 30 percentage of pre-filled cells
  const showOperators = pick<boolean>('showOperators', true) !== false;

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      <div className="p-4 bg-[var(--accent-muted)]/50 dark:bg-purple-900/10 rounded-[2rem] border border-[var(--border-color)] dark:border-purple-800/30 space-y-4">
        <h4 className="text-xs font-black text-purple-900 dark:text-purple-300 uppercase tracking-widest flex items-center justify-between">
          <span><i className="fa-solid fa-puzzle-piece mr-1 text-[var(--accent-color)]"></i> Kendoku Ultra Yapılandırma</span>
          <span className="text-[9px] bg-purple-200 dark:bg-purple-800/50 text-purple-800 dark:text-purple-200 px-2 py-0.5 rounded-full font-bold">
            v2.5 Premium
          </span>
        </h4>

        {/* 1. ROW: GRID SIZE & OPERATION SET */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
              Izgara Matris Boyutu
            </label>
            <select
              value={gridSize}
              onChange={(e) => update('gridSize', parseInt(e.target.value))}
              className="w-full bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-purple-200 border-[var(--border-color)] rounded-xl p-2 text-xs font-bold text-[var(--text-muted)] text-[var(--text-primary)] focus:ring-2 focus:ring-purple-500"
            >
              <option value={3}>3×3 (Kolay - 1..3)</option>
              <option value={4}>4×4 (Standart - 1..4)</option>
              <option value={5}>5×5 (Zorlu - 1..5)</option>
              <option value={6}>6×6 (Uzman - 1..6)</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
              Matematiksel İşlem Kümesi
            </label>
            <select
              value={operationSet}
              onChange={(e) => update('operationSet', e.target.value)}
              className="w-full bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-purple-200 border-[var(--border-color)] rounded-xl p-2 text-xs font-bold text-[var(--text-muted)] text-[var(--text-primary)] focus:ring-2 focus:ring-purple-500"
            >
              <option value="add_only">Sadece Toplama (+)</option>
              <option value="add_sub">Toplama & Çıkarma (+, -)</option>
              <option value="all_ops">Tüm Dört İşlem (+, -, ×, ÷)</option>
            </select>
          </div>
        </div>

        {/* 2. ROW: CAGE COMPLEXITY & HINT CELL RATIO */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
              Kafes (Cage) Yapısı
            </label>
            <select
              value={cageComplexity}
              onChange={(e) => update('cageComplexity', e.target.value)}
              className="w-full bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-purple-200 border-[var(--border-color)] rounded-xl p-2 text-xs font-bold text-[var(--text-muted)] text-[var(--text-primary)] focus:ring-2 focus:ring-purple-500"
            >
              <option value="simple">Basit 2'li Bloklar</option>
              <option value="medium">Karma (2'li & 3'lü Bloklar)</option>
              <option value="complex">Karmaşık L-Şekilli Bloklar</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
              Hazır İpucu Rakam Oranı
            </label>
            <select
              value={hintRatio}
              onChange={(e) => update('hintRatio', parseInt(e.target.value))}
              className="w-full bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-purple-200 border-[var(--border-color)] rounded-xl p-2 text-xs font-bold text-[var(--text-muted)] text-[var(--text-primary)] focus:ring-2 focus:ring-purple-500"
            >
              <option value={0}>%0 (Hiç İpucu Rakam Yok)</option>
              <option value={15}>%15 İpucu Rakam Açık</option>
              <option value={30}>%30 İpucu Rakam Açık (Kolaylaştırılmış)</option>
            </select>
          </div>
        </div>

        {/* 3. ROW: TOGGLES */}
        <div className="flex items-center justify-between p-2.5 bg-[var(--bg-paper)] bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-color)]">
          <span className="text-[11px] font-bold text-[var(--text-primary)]">
            Kafes Operatör Sembolünü Göster (+, -, ×, ÷)
          </span>
          <input
            type="checkbox"
            checked={showOperators}
            onChange={(e) => update('showOperators', e.target.checked)}
            className="w-4 h-4 accent-purple-600 cursor-pointer"
          />
        </div>

        {/* 4. ROW: PUZZLE COUNT SLIDER */}
        <div className="pt-2">
          <div className="flex justify-between items-center text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">
            <span>A4 Sayfa Bulmaca Sayısı</span>
            <span className="text-[var(--accent-color)] font-black">{puzzleCount} Bulmaca</span>
          </div>
          <input
            type="range"
            min={1}
            max={6}
            step={1}
            value={puzzleCount}
            onChange={(e) => update('puzzleCount', parseInt(e.target.value))}
            className="w-full accent-purple-600 h-1.5 bg-[var(--surface-elevated)] rounded-lg cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
