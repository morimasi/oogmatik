import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactCounter, CompactToggleGroup, ConfigSection } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const NumberLineJumperConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <ConfigSection icon="fa-ruler-horizontal" label="Sayı Doğrusu Aralığı" accent>
      <CompactToggleGroup
        label="Sayı Aralığı"
        selected={String(cp.range || '0-100')}
        onChange={(v) => setParam('range', v)}
        options={[
          { value: '0-20', label: '0–20' },
          { value: '0-100', label: '0–100' },
          { value: '0-1000', label: '0–1000' },
        ]}
      />
      <CompactCounter label="Zıplama Sorusu" value={Number(options.itemCount || 5)} onChange={(v) => onChange('itemCount', v)} min={3} max={8} icon="fa-arrows-left-right" />
    </ConfigSection>
  );
};
