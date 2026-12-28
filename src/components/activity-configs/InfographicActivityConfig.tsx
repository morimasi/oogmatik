import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigInput,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const InfographicActivityConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-diagram-project" label="İnfografik Konusu & Yapısı" accent>
        <ConfigInput
          label="Konu / Başlık"
          value={String(cp.topic || options.topic || '')}
          onChange={(v) => setParam('topic', v)}
          placeholder="Örn: Su Döngüsü, Kesirler, Hikaye Analizi..."
          icon="fa-pen-nib"
        />
        <CompactToggleGroup
          label="Görsel Stil"
          selected={String(cp.layoutStyle || 'dyslexic-high-contrast')}
          onChange={(v) => setParam('layoutStyle', v)}
          options={[
            { value: 'dyslexic-high-contrast', label: 'Yüksek Kontrast' },
            { value: 'modern', label: 'Modern' },
            { value: 'minimal', label: 'Minimal' },
          ]}
        />
        <CompactCounter
          label="Bileşen / Düğüm Sayısı"
          value={Number(options.itemCount || 5)}
          onChange={(v) => onChange('itemCount', v)}
          min={3}
          max={8}
          icon="fa-sitemap"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Pedagojik Ekler">
        <ConfigToggleRow
          icon="fa-align-left"
          label="Ana Fikir / Özet Kutusu"
          description="Sayfa altına öğrenci özet alanı ekler"
          checked={cp.includeSummaryBox !== false}
          onChange={(v) => setParam('includeSummaryBox', v)}
        />
      </ConfigSection>
    </div>
  );
};
