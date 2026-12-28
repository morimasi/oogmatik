import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactToggleGroup, ConfigSection } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const CoordinatePathfinderConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <ConfigSection icon="fa-compass" label="Koordinat Izgarası & Mod" accent>
      <CompactToggleGroup
        label="Çalışma Modu"
        selected={String(cp.mode || 'follow-code')}
        onChange={(v) => setParam('mode', v)}
        options={[
          { value: 'follow-code', label: 'Rota İzle' },
          { value: 'write-code', label: 'Rota Yaz' },
        ]}
      />
      <CompactToggleGroup
        label="Izgara Boyutu"
        selected={String(cp.gridSize || '6')}
        onChange={(v) => setParam('gridSize', Number(v))}
        options={[
          { value: '6', label: '6 × 6' },
          { value: '8', label: '8 × 8' },
        ]}
      />
    </ConfigSection>
  );
};
