import React from 'react';
import { GeneratorOptions } from '../../types';

interface BrainTeasersConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

const CATEGORIES = ['Dil', 'Mantık', 'Sayı', 'Görsel', 'Kibrit', 'Şifre'] as const;
type CategoryName = (typeof CATEGORIES)[number];

export const BrainTeasersConfig: React.FC<BrainTeasersConfigProps> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const o = (opts.brainTeasers && typeof opts.brainTeasers === 'object' ? opts.brainTeasers : {}) as Record<string, unknown>;

  // Öncelik: customParams > options (üst düzey) > customSettings > nested (brainTeasers)
  const pick = <T,>(key: string, fallback: T): T => {
    for (const source of [cp, opts, legacy, o]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value as T;
    }
    return fallback;
  };

  const update = (updates: Record<string, unknown>) => {
    onChange('customParams', { ...cp, ...updates });
    onChange('brainTeasers', { ...o, ...updates });
    Object.entries(updates).forEach(([key, value]) => onChange(key as keyof GeneratorOptions, value));
  };

  const rawCategories = pick<unknown>('selectedCategories', undefined);
  const selectedCategories: CategoryName[] = Array.isArray(rawCategories) && rawCategories.length > 0
    ? (rawCategories as CategoryName[])
    : [...CATEGORIES];

  const toggleCategory = (cat: CategoryName) => {
    const next = selectedCategories.includes(cat)
      ? selectedCategories.filter((c) => c !== cat)
      : [...selectedCategories, cat];
    if (next.length > 0) update({ selectedCategories: next });
  };

  const puzzleCount = Number(pick('puzzleCount', pick('itemCount', 8))) || 8;
  const difficulty = String(pick('difficulty', 'Orta'));
  const layoutCols = Number(pick('layoutCols', 2)) === 3 ? 3 : 2;
  const cardStyle = String(pick('cardStyle', 'modern'));
  const hintLevel = String(pick('hintLevel', 'medium'));
  const showHints = pick<boolean>('showHints', true) !== false;

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <div className="p-4 bg-[var(--accent-muted)] dark:bg-[var(--accent-muted)] rounded-[2rem] border border-[var(--border-color)] dark:border-[var(--accent-color)]">
        <h4 className="text-xs font-black text-[var(--accent-color)] dark:text-[var(--accent-color)] uppercase tracking-widest mb-3">
          <i className="fa-solid fa-brain mr-1 text-[var(--accent-color)]"></i> Zeka Atölyesi Ayarları
        </h4>

        <div className="grid grid-cols-2 gap-3">
          {/* Kolon Düzeni */}
          <div>
            <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
              A4 Kart Düzeni
            </label>
            <select
              value={layoutCols}
              onChange={(e) => update({ layoutCols: parseInt(e.target.value) })}
              className="w-full bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-[var(--accent-color)] border-[var(--border-color)] rounded-xl p-2 text-xs font-bold focus:ring-2 focus:ring-[var(--accent-color)]"
            >
              <option value={2}>2 Kolon (Büyük Okunaklı Kartlar)</option>
              <option value={3}>3 Kolon (Kompakt Zengin Dolgu)</option>
            </select>
          </div>

          {/* Zorluk */}
          <div>
            <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
              Zorluk Derecesi
            </label>
            <select
              value={difficulty}
              onChange={(e) => update({ difficulty: e.target.value })}
              className="w-full bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-[var(--accent-color)] border-[var(--border-color)] rounded-xl p-2 text-xs font-bold focus:ring-2 focus:ring-[var(--accent-color)]"
            >
              <option value="Başlangıç">Başlangıç (Kolay)</option>
              <option value="Orta">Orta (Düşündürücü)</option>
              <option value="Zor">Zor (Zihin Zorlayıcı)</option>
            </select>
          </div>
        </div>

        {/* Bulmaca Sayısı — slider */}
        <div className="mt-4">
          <div className="flex justify-between items-center text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">
            <span>A4 Bulmaca Miktarı</span>
            <span className="text-[var(--accent-color)] font-black">{puzzleCount} Soru</span>
          </div>
          <input
            type="range"
            min={4}
            max={12}
            step={2}
            value={puzzleCount}
            onChange={(e) => {
              const val = parseInt(e.target.value);
              update({ puzzleCount: val, itemCount: val });
            }}
            className="w-full accent-[var(--accent-color)] h-1.5 bg-[var(--surface-elevated)] rounded-lg cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div>
            <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
              Kart Stili
            </label>
            <select
              value={cardStyle}
              onChange={(e) => update({ cardStyle: e.target.value })}
              className="w-full bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-2 text-xs font-bold focus:ring-2 focus:ring-[var(--accent-color)]"
            >
              <option value="modern">Modern</option>
              <option value="compact">Kompakt</option>
              <option value="playful">Eğlenceli</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
              İpucu Düzeyi
            </label>
            <select
              value={hintLevel}
              onChange={(e) => update({ hintLevel: e.target.value })}
              className="w-full bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-2 text-xs font-bold focus:ring-2 focus:ring-[var(--accent-color)]"
            >
              <option value="low">Az İpucu</option>
              <option value="medium">Dengeli</option>
              <option value="high">Belirgin İpucu</option>
            </select>
          </div>
        </div>
      </div>

      {/* Kategoriler */}
      <div>
        <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-2">
          Zeka Oyun Kategori Seçimi
        </label>
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((cat) => (
            <label
              key={cat}
              className={`flex items-center justify-center gap-1.5 p-2 rounded-xl border transition-all cursor-pointer text-xs font-bold ${selectedCategories.includes(cat)
                  ? 'bg-[var(--accent-color)] text-[var(--text-primary)] border-[var(--accent-color)] shadow-xs'
                  : 'bg-[var(--bg-secondary)] bg-[var(--bg-secondary)] text-[var(--text-muted)] border-[var(--border-color)]'
                }`}
            >
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat)}
                onChange={() => toggleCategory(cat)}
                className="hidden"
              />
              <span>{cat}</span>
            </label>
          ))}
        </div>
      </div>

      {/* İpucu Göster */}
      <div className="flex items-center justify-between p-3 bg-[var(--bg-secondary)] bg-[var(--bg-secondary)] rounded-2xl border border-[var(--border-color)]">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-[var(--text-primary)]">İpuçlarını Karta Ekle</span>
          <span className="text-[9px] text-[var(--text-muted)]">Çözüme rehberlik eden ipucu satırı</span>
        </div>
        <button
          onClick={() => update({ showHints: !showHints })}
          className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${showHints ? 'bg-[var(--accent-color)]' : 'bg-[var(--surface-elevated)]'}`}>
          <div className={`w-4 h-4 rounded-full bg-[var(--bg-paper)] absolute top-1 transition-transform ${showHints ? 'left-7' : 'left-1'}`} />
        </button>
      </div>
    </div>
  );
};
