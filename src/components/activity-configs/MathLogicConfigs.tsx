import React from 'react';
import { GeneratorOptions } from '../../types';

interface Props {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const OddEvenSudokuConfig: React.FC<Props> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const o = (opts.oddEvenSudoku && typeof opts.oddEvenSudoku === 'object' ? opts.oddEvenSudoku : {}) as Record<string, unknown>;
  const pick = <T,>(key: string, fallback: T): T => {
    for (const source of [cp, opts, legacy, o]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value as T;
    }
    return fallback;
  };
  const gridSize = Number(pick('gridSize', 4));
  const puzzleCount = Number(pick('puzzleCount', gridSize === 9 ? 1 : gridSize === 6 ? 4 : 6));

  const update = (updates: Record<string, unknown>) => {
    onChange('oddEvenSudoku', { ...o, ...updates });
    onChange('customParams', { ...cp, ...updates });
    Object.entries(updates).forEach(([key, val]) => onChange(key as keyof GeneratorOptions, val));
  };

  return (
    <div className="space-y-6 p-4">
      <div className="pb-3 border-b border-[var(--border-color)]">
        <h4 className="font-black text-[var(--accent-color)] uppercase tracking-tight text-lg">Tek / Çift Sudoku</h4>
        <p className="text-[10px] text-[var(--text-muted)] font-medium">Mantık ve sayı kısıtlamalı ultra premium sudoku</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Izgara Boyutu</label>
          <select
            value={Number(pick('gridSize', 4))}
            onChange={(e) => update({ gridSize: Number(e.target.value) })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-[var(--accent-color)] transition-colors"
          >
            <option value={4}>4x4 (Standart)</option>
            <option value={6}>6x6 (Düşündürücü)</option>
            <option value={9}>9x9 (Uzman)</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Görsel Stil</label>
          <select
            value={String(pick('aestheticMode', 'premium'))}
            onChange={(e) => update({ aestheticMode: e.target.value })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-[var(--accent-color)] transition-colors"
          >
            <option value="standard">Standart</option>
            <option value="premium">Premium Glass</option>
            <option value="high-contrast">Yüksek Kontrast</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Boşluk Yoğunluğu</label>
          <select
            value={String(pick('density', 'medium'))}
            onChange={(e) => update({ density: e.target.value })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-[var(--accent-color)] transition-colors"
          >
            <option value="low">Az Boşluk (Kolay)</option>
            <option value="medium">Dengeli (Standart)</option>
            <option value="high">Çok Boşluk (Zor)</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">A4 Bulmaca Sayısı</label>
          <select
            value={puzzleCount}
            onChange={(e) => update({ puzzleCount: Number(e.target.value) })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-[var(--accent-color)] transition-colors"
          >
            <option value={1}>1 Bulmaca (Tek Büyük)</option>
            <option value={2}>2 Bulmaca</option>
            <option value={4}>4 Bulmaca</option>
            <option value={6}>6 Bulmaca</option>
          </select>
        </div>
      </div>

      <div className="space-y-3 pt-2">
        <label className="flex items-center gap-3 p-3 bg-[var(--accent-muted)] rounded-xl cursor-pointer border border-[var(--border-color)]/50 hover:bg-[var(--accent-muted)] transition-colors">
          <input
            type="checkbox"
            checked={pick<boolean>('showPositionNumbers', true)}
            onChange={(e) => update({ showPositionNumbers: e.target.checked })}
            className="w-5 h-5 rounded text-[var(--accent-color)] focus:ring-[var(--accent-color)] border-[var(--border-color)]"
          />
          <span className="text-sm font-bold text-[var(--accent-color)]">
            Klavuz Numaraları Göster
            <span className="block text-[10px] text-[var(--accent-color)] font-normal">Zorluğu azaltmak için koordinat ekler.</span>
          </span>
        </label>
      </div>
    </div>
  );
};

export const CapsuleGameConfig: React.FC<Props> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const o = (opts.capsuleGame && typeof opts.capsuleGame === 'object' ? opts.capsuleGame : {}) as Record<string, unknown>;
  const pick = <T,>(key: string, fallback: T): T => {
    for (const source of [cp, opts, legacy, o]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value as T;
    }
    return fallback;
  };
  const aestheticMode = String(pick('aestheticMode', 'crystal'));

  const update = (updates: Record<string, unknown>) => {
    onChange('capsuleGame', { ...o, ...updates });
    onChange('customParams', { ...cp, ...updates });
    Object.entries(updates).forEach(([key, val]) => onChange(key as keyof GeneratorOptions, val));
  };

  return (
    <div className="space-y-6 p-4">
      <div className="pb-3 border-b border-[var(--border-color)]">
        <h4 className="font-black text-emerald-900 uppercase tracking-tight text-lg flex items-center gap-2">
          <i className="fa-solid fa-capsules text-[var(--accent-color)]"></i> Kapsül Oyunu Pro
        </h4>
        <p className="text-[10px] text-[var(--text-muted)] font-medium">Bölge matrisleri, 4 temel işlem ve A4 tam dolgu bulmacaları</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Matris Boyutu</label>
          <select
            value={Number(pick('gridSize', 4))}
            onChange={(e) => update({ gridSize: Number(e.target.value) })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-emerald-500 transition-colors"
          >
            <option value={3}>3x3 (Mini - Kolay)</option>
            <option value={4}>4x4 (Standart - Orta)</option>
            <option value={5}>5x5 (Zorlu - İleri)</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">A4 Bulmaca Sayısı</label>
          <select
            value={Number(pick('puzzleCount', 2))}
            onChange={(e) => update({ puzzleCount: Number(e.target.value) })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-emerald-500 transition-colors"
          >
            <option value={1}>1 Büyük Bulmaca (Tek)</option>
            <option value={2}>2 Bulmaca (Standart Dolgu)</option>
            <option value={4}>4 Bulmaca (Tam Kompakt A4)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Sayı Seti</label>
          <select
            value={String(pick('numberSet', 'mixed'))}
            onChange={(e) => update({ numberSet: e.target.value })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-emerald-500 transition-colors"
          >
            <option value="mixed">Karışık (1-10)</option>
            <option value="even">Sadece Çiftler</option>
            <option value="odd">Sadece Tekler</option>
            <option value="prime">Asal Sayılar</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">İşlem Türü</label>
          <select
            value={String(pick('operation', 'addition'))}
            onChange={(e) => update({ operation: e.target.value })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-emerald-500 transition-colors"
          >
            <option value="addition">Toplama (+)</option>
            <option value="subtraction">Çıkarma (-)</option>
            <option value="multiplication">Çarpma (×)</option>
            <option value="division">Bölme (÷)</option>
          </select>
        </div>
      </div>

      <div className="p-4 bg-[var(--accent-muted)] rounded-2xl border border-[var(--border-color)]/50">
        <h5 className="text-[10px] font-black text-emerald-800 uppercase mb-3 tracking-widest flex items-center gap-1.5">
          <i className="fa-solid fa-palette"></i> Ultra Premium Tema Modları
        </h5>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'crystal', label: 'Kristal', color: 'bg-[var(--accent-color)]' },
            { id: 'galaxy', label: 'Galaksi', color: 'bg-purple-600' },
            { id: 'antique', label: 'Antik', color: 'bg-amber-700' },
            { id: 'neon', label: 'Neon', color: 'bg-emerald-500' },
            { id: 'cyber', label: 'Siber', color: 'bg-cyan-500' },
            { id: 'forest', label: 'Orman', color: 'bg-emerald-700' },
          ].map(theme => (
            <button
              key={theme.id}
              onClick={() => update({ aestheticMode: theme.id })}
              className={`py-2 px-2 rounded-xl text-[10px] font-black uppercase border-2 flex items-center justify-center gap-1.5 transition-all ${aestheticMode === theme.id
                ? `${theme.color} border-transparent text-[var(--text-primary)] shadow-md scale-105`
                : 'bg-[var(--bg-paper)] border-[var(--border-color)] text-[var(--text-muted)] hover:border-emerald-300'
                }`}
            >
              <span className={`w-2 h-2 rounded-full ${theme.color}`}></span>
              <span>{theme.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const MagicPyramidConfig: React.FC<Props> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const o = (opts.magicPyramid && typeof opts.magicPyramid === 'object' ? opts.magicPyramid : {}) as Record<string, unknown>;
  const pick = <T,>(key: string, fallback: T): T => {
    for (const source of [cp, opts, legacy, o]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value as T;
    }
    return fallback;
  };
  const activeMode = String(pick('mode', 'rhythmic'));
  const theme = String(pick('theme', 'classic'));

  const update = (updates: Record<string, unknown>) => {
    onChange('magicPyramid', { ...o, ...updates });
    onChange('customParams', { ...cp, ...updates });
    Object.entries(updates).forEach(([key, val]) => onChange(key as keyof GeneratorOptions, val));
  };

  return (
    <div className="space-y-6 p-4">
      <div className="pb-3 border-b border-[var(--border-color)]">
        <h4 className="font-black text-amber-900 uppercase tracking-tight text-lg flex items-center gap-2">
          <i className="fa-solid fa-pyramid text-amber-500"></i> Sihirli Piramit Pro
        </h4>
        <p className="text-[10px] text-[var(--text-muted)] font-medium">Ultra premium ritmik sayma, toplama, çarpma ve mantık piramidi</p>
      </div>

      {/* Etkinlik Modu */}
      <div>
        <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Piramit Mantık Modu</label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'rhythmic', label: 'Ritmik Sayma', icon: 'arrow-down-1-9' },
            { id: 'addition', label: 'Toplama Piramidi', icon: 'plus' },
            { id: 'multiplication', label: 'Çarpma / Kat', icon: 'xmark' },
            { id: 'prime', label: 'Asal Sayı Yolu', icon: 'shield-halved' },
            { id: 'even_odd', label: 'Çift Sayı Yolu', icon: 'hashtag' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => update({ mode: item.id })}
              className={`p-2.5 rounded-xl border-2 font-bold text-xs flex items-center gap-2 transition-all ${activeMode === item.id
                ? 'bg-amber-500 border-amber-500 text-[var(--text-primary)] shadow-md shadow-amber-200'
                : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-muted)] hover:border-amber-200'
                }`}
            >
              <i className={`fa-solid fa-${item.icon} text-sm`}></i>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Katman Sayısı</label>
          <select
            value={Number(pick('layers', 5))}
            onChange={(e) => update({ layers: Number(e.target.value) })}
            className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-amber-500 transition-colors"
          >
            <option value={4}>4 Katman (Mini)</option>
            <option value={5}>5 Katman (Standart)</option>
            <option value={6}>6 Katman (Mega)</option>
            <option value={7}>7 Katman (Giga)</option>
          </select>
        </div>

        {activeMode === 'rhythmic' && (
          <div>
            <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Sayma Adımı</label>
            <select
              value={Number(pick('step', 2))}
              onChange={(e) => update({ step: Number(e.target.value) })}
              className="w-full bg-[var(--bg-secondary)] border-2 border-[var(--border-color)] rounded-xl p-2.5 text-sm font-bold focus:border-amber-500 transition-colors"
            >
              <option value={1}>1'er sayma</option>
              <option value={2}>2'şer sayma</option>
              <option value={3}>3'er sayma</option>
              <option value={4}>4'er sayma</option>
              <option value={5}>5'er sayma</option>
              <option value={6}>6'şar sayma</option>
              <option value={7}>7'şer sayma</option>
              <option value={8}>8'er sayma</option>
              <option value={9}>9'ar sayma</option>
              <option value={10}>10'ar sayma</option>
            </select>
          </div>
        )}
      </div>

      {/* Toggles */}
      <div className="space-y-3 pt-2">
        <label className="flex items-center gap-3 p-3 bg-amber-50/50 rounded-xl cursor-pointer border border-amber-100/50 hover:bg-amber-50 transition-colors">
          <input
            type="checkbox"
            checked={pick<boolean>('showHints', true)}
            onChange={(e) => update({ showHints: e.target.checked })}
            className="w-5 h-5 rounded text-amber-600 focus:ring-amber-500 border-[var(--border-color)]"
          />
          <span className="text-sm font-bold text-amber-950">
            İpucu İpuçlarını Göster
            <span className="block text-[10px] text-amber-600 font-normal">Başlangıç ve kilit sayı noktalarını vurgular.</span>
          </span>
        </label>

        <label className="flex items-center gap-3 p-3 bg-amber-50/50 rounded-xl cursor-pointer border border-amber-100/50 hover:bg-amber-50 transition-colors">
          <input
            type="checkbox"
            checked={pick<boolean>('compactLayout', true)}
            onChange={(e) => update({ compactLayout: e.target.checked })}
            className="w-5 h-5 rounded text-amber-600 focus:ring-amber-500 border-[var(--border-color)]"
          />
          <span className="text-sm font-bold text-amber-950">
            A4 Tam Dolgu (Kompakt Ultra Yerleşim)
            <span className="block text-[10px] text-amber-600 font-normal">Kâğıdı 4-6 piramitle boşluksuz ve sıfır taşmayla doldurur.</span>
          </span>
        </label>
      </div>

      <div>
        <label className="block text-[10px] font-black text-[var(--text-muted)] uppercase mb-2">Arka Plan Teması</label>
        <div className="flex gap-2">
          {['classic', 'forest', 'desert', 'ocean'].map(t => (
            <button
              key={t}
              onClick={() => update({ theme: t })}
              className={`flex-1 py-3 rounded-xl border-2 font-black text-[10px] uppercase transition-all ${theme === t
                ? 'bg-amber-500 border-amber-500 text-[var(--text-primary)] shadow-lg'
                : 'bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-muted)]'
                }`}
            >
              {t === 'classic' ? 'Kum' : t === 'forest' ? 'Orman' : t === 'desert' ? 'Güneş' : 'Buz'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
