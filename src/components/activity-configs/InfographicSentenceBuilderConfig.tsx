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

export const InfographicSentenceBuilderConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetTheme = String(cp.presetTheme || 'gunluk');
  const sentenceCount = Number(options.itemCount || 5);
  const blockMode = String(cp.blockMode || 'ozne-nesne-yuklem');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const includeWordTiles = cp.includeWordTiles !== undefined ? Boolean(cp.includeWordTiles) : true;
  const includePunctuationHint =
    cp.includePunctuationHint !== undefined ? Boolean(cp.includePunctuationHint) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-cubes" label="Cümle Yapısı & Tema">
        <ConfigSelect
          label="Cümle Teması"
          icon="fa-layer-group"
          value={presetTheme}
          onChange={(v) => setParam('presetTheme', v)}
          options={[
            { value: 'gunluk', label: 'Günlük Yaşam Cümleleri' },
            { value: 'okul', label: 'Okul & Arkadaşlık' },
            { value: 'doga', label: 'Doğa & Hayvanlar' },
          ]}
        />

        <CompactToggleGroup
          label="Öge Yapısı"
          selected={blockMode}
          onChange={(v) => setParam('blockMode', v)}
          options={[
            { value: 'ozne-nesne-yuklem', label: 'Kim-Neyi-Ne Yaptı' },
            { value: 'ozne-yer-yuklem', label: 'Kim-Nerede-Ne Yaptı' },
          ]}
        />

        <CompactCounter
          label="Cümle Sayısı"
          value={sentenceCount}
          onChange={(v) => onChange('itemCount', v)}
          min={3}
          max={6}
          icon="fa-list-ol"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Bilişsel Destek & Baskı" accent>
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
          icon="🧱"
          label="Renkli Öge Taşları"
          description="Her cümle ögesini ayrı renkli blokta gösterir"
          checked={includeWordTiles}
          onChange={(v) => setParam('includeWordTiles', v)}
        />
        <ConfigToggleRow
          icon="📌"
          label="Büyük Harf & Nokta Kontrolü"
          description="Yazım sonrası [ ] Büyük Harf [ ] Nokta kutucukları"
          checked={includePunctuationHint}
          onChange={(v) => setParam('includePunctuationHint', v)}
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
