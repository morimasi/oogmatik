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

export const InfographicNumberLineConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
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
  const numberType = String(read('numberType', 'integer'));

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-ruler-horizontal" label="Sayı Doğrusu İçeriği" accent>
        <CompactToggleGroup
          label="Sayı Türü"
          selected={numberType}
          onChange={(v) => setParam('numberType', v)}
          options={[
            { value: 'integer', label: 'Tam Sayı' },
            { value: 'fraction', label: 'Kesir' },
            { value: 'decimal', label: 'Ondalık' },
          ]}
        />
        {numberType === 'integer' && (
          <CompactToggleGroup
            label="Aralık"
            selected={String(read('range', '0-20'))}
            onChange={(v) => setParam('range', v)}
            options={[
              { value: '0-20', label: '0–20' },
              { value: '0-100', label: '0–100' },
              { value: 'negatif', label: '−20 / +20' },
            ]}
          />
        )}
        <CompactCounter
          label="Sayı Doğrusu Sayısı"
          value={Number(read('itemCount', 4))}
          onChange={(v) => setParam('itemCount', v)}
          min={2}
          max={6}
          icon="fa-bars-staggered"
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
          checked={Boolean(read('showAnswerKey', false))}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default InfographicNumberLineConfig;
