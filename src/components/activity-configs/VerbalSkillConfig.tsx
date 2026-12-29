import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactToggleGroup,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

export const VerbalSkillConfig: React.FC<{
  options: GeneratorOptions;
  onChange: (k: keyof GeneratorOptions, v: unknown) => void;
}> = ({ options, onChange }) => (
  <div className="space-y-4 animate-in fade-in duration-300">
    <ConfigSection icon="fa-language" label="Kelime Çalışması" accent>
      <CompactToggleGroup
        label="Çalışma Türü"
        selected={String(options.variant || 'mixed')}
        onChange={(v) => onChange('variant', v)}
        options={[
          { value: 'synonym', label: 'Eş Anlam' },
          { value: 'antonym', label: 'Zıt Anlam' },
          { value: 'mixed', label: 'Karışık' },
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
      <CompactToggleGroup
        label="Öğe Sayısı"
        selected={String(options.itemCount || 12)}
        onChange={(v) => onChange('itemCount', parseInt(v, 10))}
        options={[
          { value: '6', label: '6' },
          { value: '12', label: '12' },
          { value: '18', label: '18' },
        ]}
      />
    </ConfigSection>

    <ConfigSection icon="fa-list-check" label="Sayfa Düzeni">
      <ConfigToggleRow
        icon="📝"
        label="Bağlam Cümleleri"
        description="Kelime çiftlerinin yanına boşluk doldurma cümleleri ekler."
        checked={options.includeSentences !== false}
        onChange={(v) => onChange('includeSentences', v)}
      />
      <ConfigToggleRow
        icon="🔑"
        label="Cevap Anahtarı"
        description="Eşleştirme cevaplarını öğretmen kopyası için ekler."
        checked={Boolean(options.showAnswerKey)}
        onChange={(v) => onChange('showAnswerKey', v)}
      />
    </ConfigSection>
  </div>
);
