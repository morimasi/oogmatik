import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactToggleGroup, ConfigSection } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const LogicalDeductionMatrixConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <ConfigSection icon="fa-table-cells" label="Mantık Matrisi Boyutu" accent>
      <CompactToggleGroup
        label="Matris"
        selected={String(cp.matrixSize || '3x3')}
        onChange={(v) => setParam('matrixSize', v)}
        options={[
          { value: '3x3', label: '3 × 3' },
          { value: '4x4', label: '4 × 4' },
        ]}
      />
    </ConfigSection>
  );
};
