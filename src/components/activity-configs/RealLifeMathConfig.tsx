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

export const RealLifeMathConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.realLifeMath && typeof opts.realLifeMath === 'object' ? opts.realLifeMath : {}) as Record<string, unknown>;
  // Üretici önceliğiyle uyumlu: customParams > customSettings > options > nested
  const read = (key: string, fallback: unknown) => {
    for (const source of [cp, legacy, opts, nested]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value;
    }
    return fallback;
  };
  const setParam = (k: string, v: unknown) => {
    onChange('customParams', { ...cp, [k]: v });
    onChange(k as keyof GeneratorOptions, v);
  };
  const difficulty = String(read('difficulty', 'Orta'));

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-briefcase" label="Senaryo Alanı" accent>
        <CompactToggleGroup
          label="Konu"
          selected={String(read('topic', 'gunluk_hayat'))}
          onChange={(v) => setParam('topic', v)}
          options={[
            { value: 'gunluk_hayat', label: 'Günlük Hayat' },
            { value: 'alisveris', label: 'Alışveriş' },
            { value: 'zaman', label: 'Zaman' },
            { value: 'geometri', label: 'Ölçü' },
            { value: 'karisik', label: 'Karışık' },
          ]}
        />
        <CompactToggleGroup
          label="Zorluk"
          selected={difficulty}
          onChange={(v) => setParam('difficulty', v)}
          options={[
            { value: 'Kolay', label: 'Kolay' },
            { value: 'Orta', label: 'Orta' },
            { value: 'Zor', label: 'Zor' },
          ]}
        />
        <CompactCounter
          label="Problem Sayısı"
          value={Number(read('itemCount', 5))}
          onChange={(v) => setParam('itemCount', v)}
          min={2}
          max={8}
          icon="fa-list-ol"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Sayfa Düzeni ve Değerlendirme">
        <ConfigToggleRow
          icon="fa-pen-ruler"
          label="İşlem Alanı"
          description="Her sorunun altında işlem yazma kutusu açar"
          checked={read('showSteps', true) !== false}
          onChange={(v) => setParam('showSteps', v)}
        />
        <ConfigToggleRow
          icon="fa-lightbulb"
          label="Strateji İpucu"
          description="Her soruya kısa bir çözüm ipucu ekler"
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
          description="Sayfa sonunda cevapları listeler"
          checked={Boolean(read('showAnswerKey', false))}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default RealLifeMathConfig;
