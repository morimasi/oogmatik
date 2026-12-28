import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const InfographicMultiplicationMapConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-table-cells-large" label="Çarpım Tablosu Haritası" accent>
        <CompactToggleGroup
          label="Tablo Büyüklüğü"
          selected={String(cp.tableSize || '10x10')}
          onChange={(v) => setParam('tableSize', v)}
          options={[
            { value: '5x5', label: '5 × 5' },
            { value: '10x10', label: '10 × 10' },
            { value: '12x12', label: '12 × 12' },
          ]}
        />
        <CompactToggleGroup
          label="Tablo Modu"
          selected={String(cp.tableMode || 'filled')}
          onChange={(v) => setParam('tableMode', v)}
          options={[
            { value: 'filled', label: 'Dolu Tablo' },
            { value: 'practice', label: 'Boşluk Doldurma' },
          ]}
        />
        <CompactToggleGroup
          label="Renk Vurgusu"
          selected={String(cp.highlightMode || 'row')}
          onChange={(v) => setParam('highlightMode', v)}
          options={[
            { value: 'row', label: 'Satır' },
            { value: 'diagonal', label: 'Köşegen' },
            { value: 'none', label: 'Sade' },
          ]}
        />
        <CompactCounter
          label="Ritmik Sayma Şeridi"
          value={Number(options.itemCount || 3)}
          onChange={(v) => onChange('itemCount', v)}
          min={2}
          max={4}
          icon="fa-forward-fast"
        />
        <CompactToggleGroup
          label="Görsel Stil"
          selected={String(cp.layoutStyle || 'dyslexic-high-contrast')}
          onChange={(v) => setParam('layoutStyle', v)}
          options={[
            { value: 'dyslexic-high-contrast', label: 'Kontrast' },
            { value: 'modern', label: 'Modern' },
            { value: 'minimal', label: 'Sade' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Pedagojik Ekler">
        <ConfigToggleRow
          icon="fa-forward-fast"
          label="Ritmik Sayma Örüntüsü"
          description="2'şer, 3'er ... sayma şeritlerini ekler"
          checked={cp.includeRhythmPattern !== false}
          onChange={(v) => setParam('includeRhythmPattern', v)}
        />
        <ConfigToggleRow
          icon="fa-align-left"
          label="Ana Fikir / Özet Kutusu"
          checked={cp.includeSummaryBox !== false}
          onChange={(v) => setParam('includeSummaryBox', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          checked={cp.includeSelfEval !== false}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigToggleRow
          icon="fa-key"
          label="Cevap Anahtarı"
          description="Boş hücrelerin ve ritmik saymanın cevabını gösterir"
          checked={Boolean(cp.showAnswerKey)}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default InfographicMultiplicationMapConfig;
