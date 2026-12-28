import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactCounter, CompactToggleGroup, ConfigSection, ConfigToggleRow } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const InferenceDetectiveConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-magnifying-glass" label="Vaka & Format Ayarları" accent>
        <CompactCounter label="Vaka Sayısı" value={Number(options.itemCount || 3)} onChange={(v) => onChange('itemCount', v)} min={2} max={4} icon="fa-folder-open" />
        <CompactToggleGroup
          label="Yanıt Formatı"
          selected={String(cp.responseFormat || 'table')}
          onChange={(v) => setParam('responseFormat', v)}
          options={[
            { value: 'table', label: 'Dedektif Tablosu' },
            { value: 'hybrid', label: 'Tablo + Doğrulama' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="İpucu Desteği">
        <ConfigToggleRow icon="fa-lightbulb" label="Metindeki İpucunu Göster" description="Kapalıyken öğrenci ipucunu kendisi yazar" checked={cp.clueHighlight !== false} onChange={(v) => setParam('clueHighlight', v)} />
      </ConfigSection>
    </div>
  );
};
