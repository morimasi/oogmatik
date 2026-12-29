import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

export const FamilyLogicConfig = ({
  options,
  onChange,
}: {
  options: GeneratorOptions;
  onChange: (k: keyof GeneratorOptions, v: unknown) => void;
}) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <ConfigSection icon="fa-sitemap" label="İlişki Derinliği" accent>
      <CompactToggleGroup
        label="Kapsam"
        selected={String(options.variant || 'extended')}
        onChange={(v) => onChange('variant', v)}
        options={[
          { value: 'basic', label: '1. Derece' },
          { value: 'extended', label: '2. Derece' },
          { value: 'complex', label: 'Tam Soy Ağacı' },
        ]}
      />
    </ConfigSection>

    <ConfigSection icon="fa-sliders" label="Çalışma Ayarları">
      <CompactCounter
        label="Soru Sayısı"
        value={options.itemCount || 8}
        min={4}
        max={12}
        onChange={(v) => onChange('itemCount', v)}
      />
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
      <ConfigToggleRow
        icon="🎲"
        label="Soruları Karıştır"
        description="Kapalıyken cümleler sabit sırayla gelir."
        checked={options.shuffleStatements !== false}
        onChange={(v) => onChange('shuffleStatements', v)}
      />
      <ConfigToggleRow
        icon="🔑"
        label="Cevap Anahtarı"
        description="Doğru/yanlış cevaplarını öğretmen kopyası için ekler."
        checked={Boolean(options.showAnswerKey)}
        onChange={(v) => onChange('showAnswerKey', v)}
      />
    </ConfigSection>
  </div>
);
