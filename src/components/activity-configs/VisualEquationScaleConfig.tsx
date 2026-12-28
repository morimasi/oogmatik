import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactCounter, CompactToggleGroup, ConfigSection, ConfigToggleRow } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const VisualEquationScaleConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-scale-balanced" label="Terazi & Denklem Ayarları" accent>
        <CompactToggleGroup
          label="Maksimum Ağırlık"
          selected={String(cp.maxWeight || '20')}
          onChange={(v) => setParam('maxWeight', Number(v))}
          options={[
            { value: '10', label: '10' },
            { value: '20', label: '20' },
            { value: '50', label: '50' },
          ]}
        />
        <CompactCounter label="Terazi Sorusu" value={Number(options.itemCount || 6)} onChange={(v) => onChange('itemCount', v)} min={4} max={8} icon="fa-equals" />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Ek Düşünme">
        <ConfigToggleRow icon="fa-greater-than" label="Eşitsizlik (<, >) Sorusu Ekle" description="Son soruyu eşitsizlik muhakemesine çevirir" checked={Boolean(cp.includeInequality)} onChange={(v) => setParam('includeInequality', v)} />
      </ConfigSection>
    </div>
  );
};
