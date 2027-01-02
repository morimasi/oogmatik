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

export const VisualEquationScaleConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.visualEquationScale && typeof opts.visualEquationScale === 'object' ? opts.visualEquationScale : {}) as Record<string, unknown>;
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
      <ConfigSection icon="fa-scale-balanced" label="Terazi & Denklem Ayarları" accent>
        <CompactToggleGroup
          label="Maksimum Ağırlık Ölçeği"
          selected={String(read('maxWeight', 20))}
          onChange={(v) => setParam('maxWeight', Number(v))}
          options={[
            { value: '10', label: '10' },
            { value: '20', label: '20' },
            { value: '50', label: '50' },
          ]}
        />
        <CompactCounter
          label="Terazi Sorusu"
          value={Number(read('itemCount', 6))}
          onChange={(v) => setParam('itemCount', v)}
          min={4}
          max={8}
          icon="fa-equals"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Görsel & Düşünme Desteği">
        <ConfigToggleRow
          icon="fa-scale-balanced"
          label="Terazi Görselleri"
          description="Her sorunun yanında çift kefeli SVG terazi gösterir"
          checked={read('includeBalanceVisuals', true) !== false}
          onChange={(v) => setParam('includeBalanceVisuals', v)}
        />
        <ConfigToggleRow
          icon="fa-lightbulb"
          label="Adım İpucu"
          description="Eşit paylaştırma yönergesini ekler"
          checked={read('showStepHints', true) !== false}
          onChange={(v) => setParam('showStepHints', v)}
        />
        <ConfigToggleRow
          icon="fa-greater-than"
          label="Eşitsizlik (<, >) Sorusu Ekle"
          description="Son soruyu eşitsizlik muhakemesine çevirir"
          checked={Boolean(read('includeInequality', false))}
          onChange={(v) => setParam('includeInequality', v)}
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

export default VisualEquationScaleConfig;
