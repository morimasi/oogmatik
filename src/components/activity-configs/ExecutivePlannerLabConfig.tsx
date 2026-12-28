import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactToggleGroup, ConfigSection } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const ExecutivePlannerLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <ConfigSection icon="fa-list-check" label="Rutin & Hata Senaryosu" accent>
      <CompactToggleGroup
        label="Senaryo"
        selected={String(cp.scenario || 'morning_routine')}
        onChange={(v) => setParam('scenario', v)}
        options={[
          { value: 'morning_routine', label: 'Sabah Rutini' },
          { value: 'school_bag', label: 'Çanta Hazırlama' },
          { value: 'science_experiment', label: 'Deney' },
        ]}
      />
      <CompactToggleGroup
        label="Hata Sayısı"
        selected={String(cp.errorCount || '1')}
        onChange={(v) => setParam('errorCount', Number(v))}
        options={[
          { value: '1', label: '1 Hata' },
          { value: '2', label: '2 Hata' },
        ]}
      />
    </ConfigSection>
  );
};
