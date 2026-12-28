import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactCounter, CompactToggleGroup, ConfigSection, ConfigToggleRow } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const MentalRotationBlocksConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-cubes" label="Döndürme Açısı & Soru Sayısı" accent>
        <CompactToggleGroup
          label="Döndürme Açısı"
          selected={String(cp.rotationAngle || 'mixed')}
          onChange={(v) => setParam('rotationAngle', v)}
          options={[
            { value: 'mixed', label: 'Karma' },
            { value: '90', label: '90°' },
            { value: '180', label: '180°' },
            { value: '270', label: '270°' },
          ]}
        />
        <CompactCounter label="Blok Sorusu" value={Number(options.itemCount || 6)} onChange={(v) => onChange('itemCount', v)} min={4} max={8} icon="fa-rotate" />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Görsel Çeldirici">
        <ConfigToggleRow icon="fa-clone" label="Ayna Yansıması Tuzağı" description="Seçeneklere ayna yansıması çeldiricisi ekler" checked={cp.includeMirrorTrap !== false} onChange={(v) => setParam('includeMirrorTrap', v)} />
      </ConfigSection>
    </div>
  );
};
