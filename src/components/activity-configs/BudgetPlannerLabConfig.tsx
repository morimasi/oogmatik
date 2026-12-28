import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactToggleGroup, ConfigSection } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const BudgetPlannerLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-wallet" label="Bütçe & İndirim" accent>
        <CompactToggleGroup
          label="Hedef Bütçe"
          selected={String(cp.budgetLimit || '100')}
          onChange={(v) => setParam('budgetLimit', Number(v))}
          options={[
            { value: '50', label: '50 TL' },
            { value: '100', label: '100 TL' },
            { value: '200', label: '200 TL' },
          ]}
        />
        <CompactToggleGroup
          label="İndirim Oranı"
          selected={String(cp.discountRate || '0')}
          onChange={(v) => setParam('discountRate', Number(v))}
          options={[
            { value: '0', label: 'Yok' },
            { value: '10', label: '%10' },
            { value: '25', label: '%25' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-store" label="Mağaza Teması">
        <CompactToggleGroup
          label="Katalog"
          selected={String(cp.theme || 'stationery')}
          onChange={(v) => setParam('theme', v)}
          options={[
            { value: 'stationery', label: 'Kırtasiye' },
            { value: 'grocery', label: 'Market' },
            { value: 'bookfair', label: 'Kitap Fuarı' },
          ]}
        />
      </ConfigSection>
    </div>
  );
};
