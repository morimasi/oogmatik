import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const InfographicMultiplicationMapConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings
  const read = (key: string, fallback: unknown) => {
    for (const source of [cp, opts, legacy]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value;
    }
    return fallback;
  };
  const setParam = (k: string, v: unknown) => {
    onChange('customParams', { ...cp, [k]: v });
    onChange(k as keyof GeneratorOptions, v);
  };

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-table-cells-large" label="Çarpım Tablosu Haritası" accent>
        <CompactToggleGroup
          label="Tablo Büyüklüğü"
          selected={String(read('tableSize', '10x10'))}
          onChange={(v) => setParam('tableSize', v)}
          options={[
            { value: '5x5', label: '5 × 5' },
            { value: '10x10', label: '10 × 10' },
            { value: '12x12', label: '12 × 12' },
          ]}
        />
        <CompactToggleGroup
          label="Tablo Modu"
          selected={String(read('tableMode', 'filled'))}
          onChange={(v) => setParam('tableMode', v)}
          options={[
            { value: 'filled', label: 'Dolu Tablo' },
            { value: 'practice', label: 'Boşluk Doldurma' },
          ]}
        />
        <CompactToggleGroup
          label="Renk Vurgusu"
          selected={String(read('highlightMode', 'row'))}
          onChange={(v) => setParam('highlightMode', v)}
          options={[
            { value: 'row', label: 'Satır' },
            { value: 'diagonal', label: 'Köşegen' },
            { value: 'none', label: 'Sade' },
          ]}
        />
        <CompactCounter
          label="Ritmik Sayma Şeridi"
          value={Number(read('itemCount', 3))}
          onChange={(v) => setParam('itemCount', v)}
          min={2}
          max={4}
          icon="fa-forward-fast"
        />
        <CompactToggleGroup
          label="Görsel Stil"
          selected={String(read('layoutStyle', 'dyslexic-high-contrast'))}
          onChange={(v) => setParam('layoutStyle', v)}
          options={[
            { value: 'dyslexic-high-contrast', label: 'Kontrast' },
            { value: 'modern', label: 'Modern' },
            { value: 'minimal', label: 'Sade' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Pedagojik Ekler">
        <ConfigToggleRow
          icon="fa-forward-fast"
          label="Ritmik Sayma Örüntüsü"
          description="2'şer, 3'er ... sayma şeritlerini ekler"
          checked={read('includeRhythmPattern', true) !== false}
          onChange={(v) => setParam('includeRhythmPattern', v)}
        />
        <ConfigToggleRow
          icon="fa-align-left"
          label="Ana Fikir / Özet Kutusu"
          checked={read('includeSummaryBox', true) !== false}
          onChange={(v) => setParam('includeSummaryBox', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          checked={read('includeSelfEval', true) !== false}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigToggleRow
          icon="fa-key"
          label="Cevap Anahtarı"
          description="Boş hücrelerin ve ritmik saymanın cevabını gösterir"
          checked={Boolean(read('showAnswerKey', false))}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default InfographicMultiplicationMapConfig;
