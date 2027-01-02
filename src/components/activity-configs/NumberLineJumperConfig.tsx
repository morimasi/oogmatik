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

export const NumberLineJumperConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.numberLineJumper && typeof opts.numberLineJumper === 'object' ? opts.numberLineJumper : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested
  const read = (key: string, fallback: unknown) => {
    for (const source of [cp, opts, legacy, nested]) {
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
      <ConfigSection icon="fa-ruler-horizontal" label="Sayı Doğrusu Aralığı" accent>
        <CompactToggleGroup
          label="Sayı Aralığı"
          selected={String(read('range', '0-100'))}
          onChange={(v) => setParam('range', v)}
          options={[
            { value: '0-20', label: '0–20' },
            { value: '0-100', label: '0–100' },
            { value: '0-1000', label: '0–1000' },
          ]}
        />
        <CompactCounter
          label="Zıplama Sorusu"
          value={Number(read('itemCount', 5))}
          onChange={(v) => setParam('itemCount', v)}
          min={3}
          max={8}
          icon="fa-arrows-left-right"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Destek ve Değerlendirme">
        <ConfigToggleRow
          icon="fa-ruler"
          label="Kılavuz Çentikler"
          description="Sayı doğrusunda ara çentikleri gösterir"
          checked={read('showGuideTicks', true) !== false}
          onChange={(v) => setParam('showGuideTicks', v)}
        />
        <ConfigToggleRow
          icon="fa-lightbulb"
          label="Strateji İpucu"
          description="Onluk geçiş ipucunu sayfaya ekler"
          checked={read('includeHints', true) !== false}
          onChange={(v) => setParam('includeHints', v)}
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
          description="Sayfa altında doğru hedefleri listeler"
          checked={Boolean(read('showAnswerKey', false))}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default NumberLineJumperConfig;
