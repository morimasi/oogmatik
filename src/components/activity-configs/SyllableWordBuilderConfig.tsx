import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

const DIFFICULTY_OPTIONS = [
  { value: 'Başlangıç', label: 'Başlangıç' },
  { value: 'Orta', label: 'Orta' },
  { value: 'Zor', label: 'Zor' },
];

export const SyllableWordBuilderConfig = ({
  options,
  onChange,
}: {
  options: GeneratorOptions;
  onChange: (k: keyof GeneratorOptions, v: unknown) => void;
}) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <ConfigSection icon="fa-layer-group" label="Kelime Havuzu" accent>
      <ConfigSelect
        label="Konu"
        value={String(options.topic || 'animals')}
        onChange={(v) => onChange('topic', v)}
        options={[
          { value: 'animals', label: 'Hayvanlar' },
          { value: 'fruits', label: 'Meyveler' },
          { value: 'school', label: 'Okul' },
          { value: 'nature', label: 'Doğa' },
        ]}
      />
      <CompactToggleGroup
        label="Hece Aralığı"
        selected={String(options.syllableRange || '2-3')}
        onChange={(v) => onChange('syllableRange', v)}
        options={[
          { value: '1-2', label: '1-2 Hece' },
          { value: '2-3', label: '2-3 Hece' },
          { value: '1-3', label: '1-3 Hece' },
        ]}
      />
    </ConfigSection>

    <ConfigSection icon="fa-list-ol" label="Soru Miktarı">
      <CompactCounter
        label="Kelime Sayısı"
        value={options.itemCount || 8}
        min={4}
        max={20}
        onChange={(v) => onChange('itemCount', v)}
      />
      <CompactToggleGroup
        label="Zorluk"
        selected={String(options.difficulty || 'Orta')}
        onChange={(v) => onChange('difficulty', v)}
        options={DIFFICULTY_OPTIONS}
      />
    </ConfigSection>

    <ConfigSection icon="fa-key" label="Sayfa Düzeni">
      <ConfigToggleRow
        icon="🔑"
        label="Cevap Anahtarı"
        description="Doğru kelimeleri öğretmen kopyası için ekler."
        checked={Boolean(options.showAnswerKey)}
        onChange={(v) => onChange('showAnswerKey', v)}
      />
    </ConfigSection>
  </div>
);
