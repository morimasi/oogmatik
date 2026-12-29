import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactSlider,
  CompactToggleGroup,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

export const ReadingStroopConfig: React.FC<{
  options: GeneratorOptions;
  onChange: (k: keyof GeneratorOptions, v: unknown) => void;
}> = ({ options, onChange }) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <ConfigSection icon="fa-palette" label="Stroop Ayarları" accent>
      <CompactToggleGroup
        label="Kelime Havuzu"
        selected={String(options.variant || 'colors')}
        onChange={(v) => onChange('variant', v)}
        options={[
          { value: 'colors', label: 'Renk' },
          { value: 'semantic', label: 'Doğa' },
          { value: 'mirror_chars', label: 'Ayna' },
          { value: 'verbs', label: 'Fiil' },
        ]}
      />
      <CompactToggleGroup
        label="Zorluk"
        selected={String(options.difficulty || 'Orta')}
        onChange={(v) => onChange('difficulty', v)}
        options={[
          { value: 'Başlangıç', label: 'Kolay' },
          { value: 'Orta', label: 'Orta' },
          { value: 'Zor', label: 'Zor' },
        ]}
      />
    </ConfigSection>

    <ConfigSection icon="fa-sliders" label="Sayfa Düzeni">
      <CompactSlider
        label="Sütun Sayısı"
        value={options.gridSize || 4}
        min={3}
        max={6}
        onChange={(v) => onChange('gridSize', v)}
      />
      <CompactToggleGroup
        label="Sayfa Yoğunluğu"
        selected={options.itemCount === 48 ? '48' : '24'}
        onChange={(v) => onChange('itemCount', parseInt(v, 10))}
        options={[
          { value: '24', label: 'Seyrek' },
          { value: '48', label: 'Yoğun (A4)' },
        ]}
      />
      <ConfigToggleRow
        icon="🔑"
        label="Cevap Anahtarı"
        description="Doğru renkleri öğretmen kopyası için ekler."
        checked={Boolean(options.showAnswerKey)}
        onChange={(v) => onChange('showAnswerKey', v)}
      />
    </ConfigSection>
  </div>
);
