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

export const VisualEquationScaleConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-scale-balanced" label="Terazi & Denklem Ayarları" accent>
        <CompactToggleGroup
          label="Maksimum Ağırlık Ölçeği"
          selected={String(cp.maxWeight || '20')}
          onChange={(v) => setParam('maxWeight', Number(v))}
          options={[
            { value: '10', label: '10' },
            { value: '20', label: '20' },
            { value: '50', label: '50' },
          ]}
        />
        <CompactCounter
          label="Terazi Sorusu"
          value={Number(options.itemCount || 6)}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={8}
          icon="fa-equals"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Görsel & Düşünme Desteği">
        <ConfigToggleRow
          icon="fa-scale-balanced"
          label="Terazi Görselleri"
          description="Her sorunun yanında çift kefeli SVG terazi gösterir"
          checked={cp.includeBalanceVisuals !== false}
          onChange={(v) => setParam('includeBalanceVisuals', v)}
        />
        <ConfigToggleRow
          icon="fa-lightbulb"
          label="Adım İpucu"
          description="Eşit paylaştırma yönergesini ekler"
          checked={cp.showStepHints !== false}
          onChange={(v) => setParam('showStepHints', v)}
        />
        <ConfigToggleRow
          icon="fa-greater-than"
          label="Eşitsizlik (<, >) Sorusu Ekle"
          description="Son soruyu eşitsizlik muhakemesine çevirir"
          checked={Boolean(cp.includeInequality)}
          onChange={(v) => setParam('includeInequality', v)}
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
          checked={Boolean(cp.showAnswerKey)}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default VisualEquationScaleConfig;
