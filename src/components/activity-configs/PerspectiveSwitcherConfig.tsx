import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactToggleGroup, ConfigSection, ConfigToggleRow } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const PerspectiveSwitcherConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-people-arrows" label="Karakter & Empati Ayarları" accent>
        <CompactToggleGroup
          label="Karakter Sayısı"
          selected={String(cp.characterCount || '3')}
          onChange={(v) => setParam('characterCount', Number(v))}
          options={[
            { value: '2', label: '2 Karakter' },
            { value: '3', label: '3 Karakter' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Yazma Destekleri">
        <ConfigToggleRow icon="fa-book-open" label="Kelime Bankası" description="Alt bölümde yardımcı eylem/duygu kelimeleri" checked={cp.showWordBank !== false} onChange={(v) => setParam('showWordBank', v)} />
        <ConfigToggleRow icon="fa-face-smile" label="Duygu Durumu Sütunu" description="Karakter başına duygu seçimi ekler" checked={Boolean(cp.includeEmotionTag)} onChange={(v) => setParam('includeEmotionTag', v)} />
      </ConfigSection>
    </div>
  );
};
