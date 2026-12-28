import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactCounter, CompactToggleGroup, ConfigSection, ConfigToggleRow } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const MorphologicalLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-puzzle-piece" label="Morfolojik Odak & Madde Sayısı" accent>
        <CompactToggleGroup
          label="Ek Türü"
          selected={String(cp.focusSuffixType || 'karma')}
          onChange={(v) => setParam('focusSuffixType', v)}
          options={[
            { value: 'karma', label: 'Karma' },
            { value: 'yapim', label: 'Yapım Eki' },
            { value: 'cekim', label: 'Çekim Eki' },
          ]}
        />
        <CompactCounter label="Kelime Sayısı" value={Number(options.itemCount || 6)} onChange={(v) => onChange('itemCount', v)} min={4} max={10} icon="fa-list-ol" />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Pedagojik Destekler">
        <ConfigToggleRow icon="fa-highlighter" label="Kök-Ek Görsel Ayrımı" description="Kök ve ekleri nokta ile belirginleştirir" checked={cp.showSyllableColoring !== false} onChange={(v) => setParam('showSyllableColoring', v)} />
        <ConfigToggleRow icon="fa-align-left" label="Bağlam İçi Cümle Testi" description="Alt bölümde boşluk doldurma ekler" checked={cp.includeSentenceContext !== false} onChange={(v) => setParam('includeSentenceContext', v)} />
      </ConfigSection>
    </div>
  );
};
