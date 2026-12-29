import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactToggleGroup,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

export const ReadingSudokuConfig: React.FC<{
  options: GeneratorOptions;
  onChange: (k: keyof GeneratorOptions, v: unknown) => void;
}> = ({ options, onChange }) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <ConfigSection icon="fa-table-cells" label="Sudoku Ayarları" accent>
      <CompactToggleGroup
        label="İçerik Türü"
        selected={String(options.variant || 'letters')}
        onChange={(v) => onChange('variant', v)}
        options={[
          { value: 'letters', label: 'Harf' },
          { value: 'words', label: 'Kelime' },
          { value: 'visuals', label: 'Görsel' },
        ]}
      />
      <CompactToggleGroup
        label="Izgara Boyutu"
        selected={String(options.gridSize || 4)}
        onChange={(v) => onChange('gridSize', parseInt(v, 10))}
        options={[
          { value: '4', label: '4x4 Kolay' },
          { value: '6', label: '6x6 Orta' },
          { value: '9', label: '9x9 Zor' },
        ]}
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
      <ConfigSelect
        label="Yazı Tipi"
        value={String(options.fontFamily || 'OpenDyslexic')}
        onChange={(v) => onChange('fontFamily', v)}
        options={[
          { value: 'OpenDyslexic', label: 'OpenDyslexic' },
          { value: 'Lexend', label: 'Lexend' },
        ]}
      />
    </ConfigSection>

    <ConfigSection icon="fa-key" label="Sayfa Düzeni">
      <ConfigToggleRow
        icon="🔑"
        label="Cevap Anahtarı"
        description="Çözümü öğretmen kopyası için ekler."
        checked={Boolean(options.showAnswerKey)}
        onChange={(v) => onChange('showAnswerKey', v)}
      />
    </ConfigSection>
  </div>
);
