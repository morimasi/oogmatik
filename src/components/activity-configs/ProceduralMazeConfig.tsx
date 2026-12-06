import React from 'react';
import { GeneratorOptions } from '../../types/core';

interface ProceduralMazeConfigProps {
  options: GeneratorOptions;
  onChange: (newOptions: GeneratorOptions) => void;
}

export const ProceduralMazeConfig: React.FC<ProceduralMazeConfigProps> = ({ options, onChange }) => {
  const update = (patch: Partial<GeneratorOptions>) => onChange({ ...options, ...patch });

  return (
    <div className="space-y-4 font-lexend text-sm">
      <div>
        <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
          Labirent Sayısı (A4 Sayfa Başına)
        </label>
        <select
          value={Number(options.itemCount) || 2}
          onChange={(e) => update({ itemCount: Number(e.target.value) })}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
        >
          <option value={1}>1 Büyük Labirent</option>
          <option value={2}>2 Labirent (Dengeli)</option>
          <option value={4}>4 Mini Labirent</option>
        </select>
      </div>

      <div>
        <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
          Tema & Görsel İpucu
        </label>
        <select
          value={(options.mazeTheme as string) || 'hazine'}
          onChange={(e) => update({ mazeTheme: e.target.value })}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
        >
          <option value="hazine">Hazine Avı (🧭 → 💎)</option>
          <option value="uzay">Uzay Görevi (🚀 → 🪐)</option>
          <option value="orman">Orman Yolu (🦊 → 🌲)</option>
          <option value="klasik">Klasik (▶ → ★)</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
            Genişlik (5–24)
          </label>
          <input
            type="number"
            min={5}
            max={24}
            value={Number(options.mazeWidth) || 12}
            onChange={(e) => update({ mazeWidth: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
            Yükseklik (5–24)
          </label>
          <input
            type="number"
            min={5}
            max={24}
            value={Number(options.mazeHeight) || 12}
            onChange={(e) => update({ mazeHeight: Number(e.target.value) })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          />
        </div>
      </div>

      <div>
        <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
          Duvar Kalınlığı (Grafomotor Ergonomi)
        </label>
        <select
          value={(options.wallThickness as string) || 'normal'}
          onChange={(e) => update({ wallThickness: e.target.value })}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
        >
          <option value="ince">İnce (1.5px)</option>
          <option value="normal">Normal (2.2px — Standart)</option>
          <option value="kalin">Kalın (3.2px — Disgrafi Dostu)</option>
        </select>
      </div>

      <div className="flex items-center justify-between pt-1">
        <label className="font-medium text-slate-700 dark:text-slate-200">
          Çözüm Yolunu Göster (Öğretmen / İpucu)
        </label>
        <input
          type="checkbox"
          checked={Boolean(options.showSolutionHint)}
          onChange={(e) => update({ showSolutionHint: e.target.checked })}
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
      </div>

      <div>
        <label className="block font-medium text-slate-700 dark:text-slate-200 mb-1">
          Deterministik Seed (Opsiyonel)
        </label>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Otomatik"
            value={options.seed ? Number(options.seed) : ''}
            onChange={(e) => update({ seed: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
          />
          <button
            type="button"
            onClick={() => update({ seed: Math.floor(Math.random() * 100000) })}
            className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 dark:hover:bg-slate-600 whitespace-nowrap"
          >
            Yeni Seed
          </button>
        </div>
      </div>
    </div>
  );
};
