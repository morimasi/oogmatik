import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface GizemliSayilarConfigProps {
  options: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

/**
 * Gizemli Sayılar (NUMBER_LOGIC_RIDDLES) ayar paneli.
 * Tüm özel ayarlar `customParams` altında tutulur ve jeneratör tarafından
 * doğrudan okunur. Eski `customSettings` kayıtları da okuma tarafında desteklenir.
 */
export const GizemliSayilarConfig: React.FC<GizemliSayilarConfigProps> = ({
  options,
  settings,
  onChange,
}) => {
  const opts = options || settings || ({} as GeneratorOptions);
  const cp = (opts.customParams || {}) as Record<string, unknown>;
  const legacy = (opts.customSettings || {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings
  const read = (key: string, fallback: unknown) => {
    for (const source of [cp, opts as Record<string, unknown>, legacy]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value;
    }
    return fallback;
  };

  const setParam = (key: string, value: unknown) => {
    onChange('customParams', { ...cp, [key]: value });
    onChange(key as keyof GeneratorOptions, value);
  };

  const difficultyValue = String(read('difficulty', 'Orta'));
  const itemCount = Number(read('itemCount', difficultyValue === 'Zor' ? 4 : 6));
  const clueCount = String(read('clueCount', difficultyValue === 'Zor' ? 4 : 3));
  const showIcons = read('showIcons', true) !== false;
  const rangeMode = String(read('numberRangeMode', 'auto'));

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-user-secret" label="Dedektif İpuçları & Sayı Aralığı" accent>
        <ConfigSelect
          label="Zorluk Seviyesi"
          icon="fa-gauge-high"
          value={difficultyValue}
          onChange={(v) => setParam('difficulty', v)}
          options={[
            { value: 'Başlangıç', label: 'Başlangıç (Kolay İpuçları)' },
            { value: 'Orta', label: 'Orta (Dengeli)' },
            { value: 'Zor', label: 'Zor (Uzman Dedektif)' },
          ]}
        />
        <ConfigSelect
          label="Sayı Aralığı"
          icon="fa-arrows-left-right"
          value={rangeMode}
          onChange={(v) => setParam('numberRangeMode', v)}
          options={[
            { value: 'auto', label: 'Otomatik (Zorluk Seviyesine Göre)' },
            { value: '10-40', label: 'Kolay (10 – 40 Arası)' },
            { value: '20-99', label: 'Orta (20 – 99 Arası)' },
            { value: '100-500', label: 'Zor (100 – 500 Arası)' },
          ]}
        />
        <CompactCounter
          label="Soru (Bulmaca) Sayısı"
          value={itemCount}
          onChange={(v) => setParam('itemCount', v)}
          min={2}
          max={8}
          icon="fa-list-ol"
        />
        <CompactToggleGroup
          label="İpucu Karmaşıklığı"
          selected={clueCount}
          onChange={(v) => setParam('clueCount', Number(v))}
          options={[
            { value: '3', label: '3 İpucu' },
            { value: '4', label: '4 İpucu (Uzman)' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Görsel Destek">
        <ConfigToggleRow
          icon="fa-eye"
          label="İpucu İkonları"
          description="Her ipucunun yanına görsel destek ikonu ekler"
          checked={showIcons}
          onChange={(v) => setParam('showIcons', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default GizemliSayilarConfig;
