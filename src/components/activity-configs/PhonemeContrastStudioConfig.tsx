import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactCounter, CompactToggleGroup, ConfigSection } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const PhonemeContrastStudioConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <ConfigSection icon="fa-ear-listen" label="Ses Çifti & Yoğunluk" accent>
      <CompactToggleGroup
        label="Hedef Harf Çifti"
        selected={String(cp.targetPair || 'b-d')}
        onChange={(v) => setParam('targetPair', v)}
        options={[
          { value: 'b-d', label: 'b / d' },
          { value: 'm-n', label: 'm / n' },
          { value: 'f-v', label: 'f / v' },
          { value: 's-z', label: 's / z' },
        ]}
      />
      <CompactCounter label="Minimal Çift Sayısı" value={Number(options.itemCount || 6)} onChange={(v) => onChange('itemCount', v)} min={4} max={8} icon="fa-list-ol" />
    </ConfigSection>
  );
};
