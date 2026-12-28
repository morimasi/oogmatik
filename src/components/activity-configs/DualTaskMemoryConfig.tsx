import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactCounter, CompactToggleGroup, ConfigSection } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const DualTaskMemoryConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <ConfigSection icon="fa-brain" label="Çalışma Belleği & Görev Tipi" accent>
      <CompactToggleGroup
        label="Görev Türü"
        selected={String(cp.taskType || 'math-symbol')}
        onChange={(v) => setParam('taskType', v)}
        options={[
          { value: 'math-symbol', label: 'İşlem + Sembol' },
          { value: 'word-color', label: 'Soru + Renk' },
        ]}
      />
      <CompactCounter label="Hatırlanacak Öğe" value={Number(options.itemCount || 4)} onChange={(v) => onChange('itemCount', v)} min={3} max={8} icon="fa-shapes" />
    </ConfigSection>
  );
};
