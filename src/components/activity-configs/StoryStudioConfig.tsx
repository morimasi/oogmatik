import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactToggleGroup,
  ConfigInput,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

const INCLUDE_ITEMS: { key: keyof GeneratorOptions; label: string }[] = [
  { key: 'include5N1K', label: '5N 1K Analizi' },
  { key: 'focusVocabulary', label: 'Sözlükçe (Kritik Kelimeler)' },
  { key: 'includeCreativeTask', label: 'Yaratıcı Çizim/Yazma Görevi' },
];

export const StoryStudioConfig: React.FC<{
  options: GeneratorOptions;
  onChange: (k: keyof GeneratorOptions, v: unknown) => void;
}> = ({ options, onChange }) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <ConfigSection icon="fa-feather" label="Hikaye Ayarları" accent>
      <ConfigInput
        label="Hikaye Teması"
        value={String(options.topic || '')}
        onChange={(v) => onChange('topic', v)}
        placeholder="Örn: Uzay Maceraları, Çiftlik..."
      />
      <div className="grid grid-cols-2 gap-2">
        <ConfigSelect
          label="Tür"
          value={String(options.genre || 'Macera')}
          onChange={(v) => onChange('genre', v)}
          options={[
            { value: 'Macera', label: 'Macera' },
            { value: 'Masal', label: 'Masal' },
            { value: 'Fabl', label: 'Fabl' },
            { value: 'Bilim Kurgu', label: 'Bilim Kurgu' },
          ]}
        />
        <ConfigSelect
          label="Ton"
          value={String(options.tone || 'Eğlenceli')}
          onChange={(v) => onChange('tone', v)}
          options={[
            { value: 'Eğlenceli', label: 'Eğlenceli' },
            { value: 'Öğretici', label: 'Öğretici' },
            { value: 'Gizemli', label: 'Gizemli' },
          ]}
        />
      </div>
      <CompactToggleGroup
        label="Zorluk"
        selected={String(options.difficulty || 'Orta')}
        onChange={(v) => onChange('difficulty', v)}
        options={[
          { value: 'Başlangıç', label: 'Başlangıç' },
          { value: 'Orta', label: 'Orta' },
          { value: 'Zor', label: 'Zor' },
        ]}
      />
    </ConfigSection>

    <ConfigSection icon="fa-list-check" label="Dahil Edilecekler">
      {INCLUDE_ITEMS.map((item) => (
        <ConfigToggleRow
          key={item.key}
          label={item.label}
          checked={options[item.key] !== false}
          onChange={(v) => onChange(item.key, v)}
        />
      ))}
      <ConfigToggleRow
        icon="🔑"
        label="Cevap Anahtarı"
        description="Doğru cevapları öğretmen kopyası için ekler."
        checked={Boolean(options.showAnswerKey)}
        onChange={(v) => onChange('showAnswerKey', v)}
      />
    </ConfigSection>
  </div>
);
