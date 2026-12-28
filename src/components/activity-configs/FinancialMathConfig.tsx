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

export const FinancialMathConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = {
    ...((options.customSettings || {}) as Record<string, unknown>),
    ...((options.customParams || {}) as Record<string, unknown>),
  };
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-coins" label="Para Havuzu" accent>
        <CompactToggleGroup
          label="Para Türü"
          selected={String(cp.variant || options.variant || 'Karışık')}
          onChange={(v) => {
            setParam('variant', v);
            onChange('variant', v);
          }}
          options={[
            { value: 'Karışık', label: 'Karışık' },
            { value: 'Sadece Kağıt', label: 'Kağıt' },
            { value: 'Sadece Madeni', label: 'Madeni' },
          ]}
        />
        <CompactToggleGroup
          label="Güncel TL Havuzu"
          selected={String(cp.numberRange || options.numberRange || '1-100')}
          onChange={(v) => {
            setParam('numberRange', v);
            onChange('numberRange', v);
          }}
          options={[
            { value: '1-20', label: '20 TL' },
            { value: '1-100', label: '100 TL' },
            { value: '1-500', label: '500 TL' },
          ]}
        />
        <CompactToggleGroup
          label="Zorluk"
          selected={String(cp.difficulty || options.difficulty || 'Orta')}
          onChange={(v) => {
            setParam('difficulty', v);
            onChange('difficulty', v);
          }}
          options={[
            { value: 'Başlangıç', label: 'Başlangıç' },
            { value: 'Orta', label: 'Orta' },
            { value: 'Zor', label: 'Zor' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-wallet" label="Cüzdan Sayısı">
        <CompactCounter
          label="Sayfa İçi Cüzdan"
          value={Number(cp.itemCount ?? options.itemCount ?? 8)}
          onChange={(v) => {
            setParam('itemCount', v);
            onChange('itemCount', v);
          }}
          min={4}
          max={10}
          icon="fa-money-bill-wave"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Değerlendirme">
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          checked={cp.includeSelfEval !== false}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigToggleRow
          icon="fa-key"
          label="Cevap Anahtarı"
          description="Her cüzdanın doğru toplamını gösterir"
          checked={Boolean(cp.showAnswerKey)}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default FinancialMathConfig;
