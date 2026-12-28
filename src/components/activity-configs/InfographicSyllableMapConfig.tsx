import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const InfographicSyllableMapConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetTheme = String(cp.presetTheme || 'okul');
  const itemCount = Number(options.itemCount || 6);
  const workMode = String(cp.workMode || 'guided');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const showColorBlocks = cp.showColorBlocks !== undefined ? Boolean(cp.showColorBlocks) : true;
  const includeClapCount = cp.includeClapCount !== undefined ? Boolean(cp.includeClapCount) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-spell-check" label="Hece Haritası Teması">
        <ConfigSelect
          label="Kelime Grubu"
          icon="fa-layer-group"
          value={presetTheme}
          onChange={(v) => setParam('presetTheme', v)}
          options={[
            { value: 'okul', label: 'Okul Eşyaları & Kavramları' },
            { value: 'doga', label: 'Doğa & Hayvanlar' },
            { value: 'ev', label: 'Ev & Günlük Yaşam' },
            { value: 'karma', label: 'Karma Kelimeler (2–4 Hece)' },
          ]}
        />

        <CompactCounter
          label="Kelime Sayısı"
          value={itemCount}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={8}
          icon="fa-list-ol"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Görsel Destek & Mod" accent>
        <CompactToggleGroup
          label="Çalışma Modu"
          selected={workMode}
          onChange={(v) => setParam('workMode', v)}
          options={[
            { value: 'guided', label: 'İpuçlu' },
            { value: 'blank', label: 'Boş Kutu' },
            { value: 'filled', label: 'Örnekli' },
          ]}
        />
        <CompactToggleGroup
          label="Görsel Stil"
          selected={layoutStyle}
          onChange={(v) => setParam('layoutStyle', v)}
          options={[
            { value: 'dyslexic-high-contrast', label: 'Kontrast' },
            { value: 'modern', label: 'Modern' },
            { value: 'minimal', label: 'Siyah-Beyaz' },
          ]}
        />
        <ConfigToggleRow
          icon="🎨"
          label="Renkli Hece Blokları"
          description="Her heceyi farklı pastel kutuyla görselleştirir"
          checked={showColorBlocks}
          onChange={(v) => setParam('showColorBlocks', v)}
        />
        <ConfigToggleRow
          icon="👏"
          label="Alkış / Hece Sayısı Kutusu"
          description="Her kelimenin yanına alkışla sayma kutucuğu ekler"
          checked={includeClapCount}
          onChange={(v) => setParam('includeClapCount', v)}
        />
        <ConfigToggleRow
          icon="😊"
          label="Öz Değerlendirme Şeridi"
          description="Sayfa altına öğrenci öz değerlendirmesi ekler"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
      </ConfigSection>
    </div>
  );
};
