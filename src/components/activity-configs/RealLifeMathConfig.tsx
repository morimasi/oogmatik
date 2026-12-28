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

export const RealLifeMathConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = {
    ...((options.customSettings || {}) as Record<string, unknown>),
    ...((options.customParams || {}) as Record<string, unknown>),
  };
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-briefcase" label="Senaryo Alanı" accent>
        <CompactToggleGroup
          label="Konu"
          selected={String(cp.topic || options.topic || 'gunluk_hayat')}
          onChange={(v) => setParam('topic', v)}
          options={[
            { value: 'gunluk_hayat', label: 'Günlük Hayat' },
            { value: 'alisveris', label: 'Alışveriş' },
            { value: 'zaman', label: 'Zaman' },
            { value: 'geometri', label: 'Ölçü' },
            { value: 'karisik', label: 'Karışık' },
          ]}
        />
        <CompactToggleGroup
          label="Zorluk"
          selected={String(options.difficulty || 'Orta')}
          onChange={(v) => onChange('difficulty', v)}
          options={[
            { value: 'Kolay', label: 'Kolay' },
            { value: 'Orta', label: 'Orta' },
            { value: 'Zor', label: 'Zor' },
          ]}
        />
        <CompactCounter
          label="Problem Sayısı"
          value={Number(options.itemCount || 5)}
          onChange={(v) => onChange('itemCount', v)}
          min={2}
          max={8}
          icon="fa-list-ol"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Sayfa Düzeni ve Değerlendirme">
        <ConfigToggleRow
          icon="fa-pen-ruler"
          label="İşlem Alanı"
          description="Her sorunun altında işlem yazma kutusu açar"
          checked={cp.showSteps !== false}
          onChange={(v) => setParam('showSteps', v)}
        />
        <ConfigToggleRow
          icon="fa-lightbulb"
          label="Strateji İpucu"
          description="Her soruya kısa bir çözüm ipucu ekler"
          checked={cp.includeHints !== false}
          onChange={(v) => setParam('includeHints', v)}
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
          description="Sayfa sonunda cevapları listeler"
          checked={Boolean(cp.showAnswerKey)}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default RealLifeMathConfig;
