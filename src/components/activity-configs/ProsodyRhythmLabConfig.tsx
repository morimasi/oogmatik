import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactToggleGroup, ConfigSection } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const ProsodyRhythmLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <ConfigSection icon="fa-music" label="Prozodi & Ritim Ayarları" accent>
      <CompactToggleGroup
        label="Vurgu Modu"
        selected={String(cp.stressMode || 'syllable')}
        onChange={(v) => setParam('stressMode', v)}
        options={[
          { value: 'syllable', label: 'Hece Vurgusu' },
          { value: 'word', label: 'Kelime Vurgusu' },
        ]}
      />
      <CompactToggleGroup
        label="Durak Yoğunluğu"
        selected={String(cp.pauseDensity || 'medium')}
        onChange={(v) => setParam('pauseDensity', v)}
        options={[
          { value: 'low', label: 'Az' },
          { value: 'medium', label: 'Orta' },
          { value: 'high', label: 'Yoğun' },
        ]}
      />
    </ConfigSection>
  );
};
