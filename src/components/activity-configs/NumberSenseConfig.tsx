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

/**
 * Sayı Dedektifi / Sayı Hissi (NUMBER_SENSE) ayar paneli.
 * Tüm alanlar customParams + üst düzey olarak birlikte yazılır.
 */
export const NumberSenseConfig: React.FC<ConfigProps> = ({ options, settings, onChange }) => {
  const opts = (options || settings || {}) as Record<string, unknown>;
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

  const setParam = (key: string, value: unknown) => {
    onChange('customParams', { ...cp, [key]: value });
    onChange(key as keyof GeneratorOptions, value);
  };

  const difficulty = String(read('difficulty', 'Orta'));
  const itemCount = Number(read('itemCount', 8));
  const exerciseType = String(read('exerciseType', 'mixed'));
  const numberRange = String(read('numberRange', 'auto'));
  const visualStyle = String(read('visualStyle', 'ten-frame'));
  const step = Number(read('step', 1));
  const worksheetCount = Number(read('worksheetCount', 1));

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-magnifying-glass-chart" label="Sayı Dedektifi Ayarları" accent>
        <CompactToggleGroup
          label="Zorluk"
          selected={difficulty}
          onChange={(v) => setParam('difficulty', v)}
          options={[
            { value: 'Başlangıç', label: 'Başlangıç' },
            { value: 'Orta', label: 'Orta' },
            { value: 'Zor', label: 'Zor' },
          ]}
        />
        <CompactToggleGroup
          label="Alıştırma Türü"
          selected={exerciseType}
          onChange={(v) => setParam('exerciseType', v)}
          options={[
            { value: 'mixed', label: 'Karma' },
            { value: 'missing', label: 'Eksik Sayı' },
            { value: 'comparison', label: 'Karşılaştırma' },
            { value: 'ordering', label: 'Sıralama' },
          ]}
        />
        <CompactToggleGroup
          label="Sayı Aralığı"
          selected={numberRange}
          onChange={(v) => setParam('numberRange', v)}
          options={[
            { value: 'auto', label: 'Otomatik' },
            { value: '1-20', label: '1–20' },
            { value: '1-50', label: '1–50' },
            { value: '1-100', label: '1–100' },
          ]}
        />
        <CompactCounter
          label="Soru Sayısı"
          value={itemCount}
          onChange={(v) => setParam('itemCount', v)}
          min={4}
          max={12}
          icon="fa-list-ol"
        />
        <CompactToggleGroup
          label="Sayfa Sayısı"
          selected={String(worksheetCount)}
          onChange={(v) => setParam('worksheetCount', Number(v))}
          options={[
            { value: '1', label: '1 Sayfa' },
            { value: '2', label: '2 Sayfa' },
            { value: '3', label: '3 Sayfa' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Görsel Destek ve Değerlendirme">
        <CompactToggleGroup
          label="Görsel Stil"
          selected={visualStyle}
          onChange={(v) => setParam('visualStyle', v)}
          options={[
            { value: 'ten-frame', label: 'Onluk Çerçeve' },
            { value: 'blocks', label: 'Onluk Blok' },
          ]}
        />
        <CompactToggleGroup
          label="Örüntü Adımı"
          selected={String(step)}
          onChange={(v) => setParam('step', Number(v))}
          options={[
            { value: '1', label: '+1' },
            { value: '2', label: '+2' },
            { value: '5', label: '+5' },
          ]}
        />
        <ConfigToggleRow
          icon="fa-key"
          label="Cevap Anahtarı"
          description="Doğru cevapları sayfa sonunda gösterir"
          checked={Boolean(read('showAnswerKey', false))}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          checked={read('includeSelfEval', true) !== false}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default NumberSenseConfig;
