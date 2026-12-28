import React from 'react';
import { GeneratorOptions } from '../../types/core';
import {
  ConfigSection,
  CompactToggleGroup,
  CompactCounter,
  ConfigToggleRow,
  ConfigSelect,
  ConfigInput,
} from './SharedConfigComponents';

interface ProceduralMazeConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const ProceduralMazeConfig: React.FC<ProceduralMazeConfigProps> = ({ options, onChange }) => {
  const customParams = (options.customParams || {}) as Record<string, unknown>;

  const update = (patch: Partial<GeneratorOptions>, customPatch?: Record<string, unknown>) => {
    Object.entries(patch).forEach(([k, v]) => {
      onChange(k as keyof GeneratorOptions, v);
    });
    if (customPatch) {
      onChange('customParams', { ...customParams, ...customPatch });
    }
  };

  const itemCount = Number(options.itemCount) || 2;
  const mazeTheme = (options.mazeTheme as string) || (customParams.mazeTheme as string) || 'hazine';
  const mazeWidth = Number(options.mazeWidth) || Number(customParams.mazeWidth) || 12;
  const mazeHeight = Number(options.mazeHeight) || Number(customParams.mazeHeight) || 12;
  const wallThickness = (options.wallThickness as string) || (customParams.wallThickness as string) || 'normal';
  const mazePattern = (customParams.mazePattern as string) || 'standart';
  const includeCheckpoints = customParams.includeCheckpoints !== undefined ? Boolean(customParams.includeCheckpoints) : true;
  const includeTimerBox = customParams.includeTimerBox !== undefined ? Boolean(customParams.includeTimerBox) : true;
  const showCoordinates = Boolean(customParams.showCoordinates);
  const showSolutionHint = Boolean(options.showSolutionHint ?? customParams.showSolutionHint);
  const includeSelfEval = customParams.includeSelfEval !== undefined ? Boolean(customParams.includeSelfEval) : true;
  const customTitle = (customParams.customTitle as string) || '';

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-compass" label="Labirent Yapısı & Yerleşim">
        <CompactToggleGroup
          label="Labirent Sayısı (A4 Sayfası)"
          selected={String(itemCount)}
          onChange={(val) => update({ itemCount: Number(val) })}
          options={[
            { value: '1', label: '1 Büyük' },
            { value: '2', label: '2 Dengeli' },
            { value: '4', label: '4 Mini' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3 pt-1">
          <CompactCounter
            label="Genişlik (5–24)"
            icon="fa-arrows-left-right"
            value={mazeWidth}
            min={5}
            max={24}
            onChange={(val) => update({ mazeWidth: val }, { mazeWidth: val })}
          />
          <CompactCounter
            label="Yükseklik (5–24)"
            icon="fa-arrows-up-down"
            value={mazeHeight}
            min={5}
            max={24}
            onChange={(val) => update({ mazeHeight: val }, { mazeHeight: val })}
          />
        </div>

        <CompactToggleGroup
          label="Yol Biçimi (Algoritma)"
          selected={mazePattern}
          onChange={(val) => update({}, { mazePattern: val })}
          options={[
            { value: 'standart', label: 'Tek Yol' },
            { value: 'kisa_yol', label: 'Döngülü' },
            { value: 'uzun_rota', label: 'Labirent+' },
          ]}
        />
      </ConfigSection>

      <ConfigSection icon="fa-palette" label="Tema & Grafomotor Ergonomi">
        <ConfigSelect
          label="Tema & Görsel Hikaye"
          icon="fa-sparkles"
          value={mazeTheme}
          onChange={(val) => update({ mazeTheme: val }, { mazeTheme: val })}
          options={[
            { value: 'hazine', label: 'Hazine Avı (🧭 → 💎)' },
            { value: 'uzay', label: 'Uzay Görevi (🚀 → 🪐)' },
            { value: 'orman', label: 'Orman Yolu (🦊 → 🌲)' },
            { value: 'deniz', label: 'Deniz Altı (🐢 → 🏝️)' },
            { value: 'sehir', label: 'Şehir Rotası (🚌 → 🏫)' },
            { value: 'klasik', label: 'Klasik (▶ → ★)' },
          ]}
        />

        <CompactToggleGroup
          label="Duvar Kalınlığı"
          selected={wallThickness}
          onChange={(val) => update({ wallThickness: val }, { wallThickness: val })}
          options={[
            { value: 'ince', label: 'İnce (1.5px)' },
            { value: 'normal', label: 'Normal' },
            { value: 'kalin', label: 'Kalın (Disgrafi)' },
          ]}
        />

        <ConfigInput
          label="Özel Başlık (Opsiyonel)"
          icon="fa-heading"
          value={customTitle}
          onChange={(val) => update({}, { customTitle: val })}
          placeholder="Örn: Haftalık Dikkat Labirenti"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Bilişsel Destek & A4 Ekleri" accent>
        <ConfigToggleRow
          icon="⭐"
          label="Rota Kontrol Noktaları"
          description="Yol üzerine toplanacak ara hedefler (1, 2, 3) ekler"
          checked={includeCheckpoints}
          onChange={(val) => update({}, { includeCheckpoints: val })}
        />
        <ConfigToggleRow
          icon="🧭"
          label="Kenar Koordinatları (A-B / 1-2)"
          description="Izgara kenarlarına sütun ve satır etiketleri ekler"
          checked={showCoordinates}
          onChange={(val) => update({}, { showCoordinates: val })}
        />
        <ConfigToggleRow
          icon="⏱️"
          label="Süre & Hata Takip Kutusu"
          description="Başlangıç, bitiş ve duvar teması kayıt şeridi"
          checked={includeTimerBox}
          onChange={(val) => update({}, { includeTimerBox: val })}
        />
        <ConfigToggleRow
          icon="😊"
          label="Öz Değerlendirme Şeridi"
          description="Öğrencinin zorluk algısını işaretleyeceği alt şerit"
          checked={includeSelfEval}
          onChange={(val) => update({}, { includeSelfEval: val })}
        />
        <ConfigToggleRow
          icon="🔑"
          label="Çözüm Yolunu Göster"
          description="Öğretmen kopyası / görsel ipucu için kesikli rota"
          checked={showSolutionHint}
          onChange={(val) => update({ showSolutionHint: val }, { showSolutionHint: val })}
        />
      </ConfigSection>

      <ConfigSection icon="fa-dice" label="Deterministik Seed (Aynı Labirent)">
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Otomatik"
            value={options.seed ? Number(options.seed) : ''}
            onChange={(e) => update({ seed: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
          />
          <button
            type="button"
            onClick={() => update({ seed: Math.floor(Math.random() * 100000) })}
            className="px-3 py-2 rounded-xl bg-[var(--accent-color)]/15 text-[var(--accent-color)] border border-[var(--accent-color)]/30 text-[10px] font-black uppercase tracking-wider hover:bg-[var(--accent-color)]/25 transition-colors whitespace-nowrap"
          >
            Yeni Seed
          </button>
        </div>
      </ConfigSection>
    </div>
  );
};
