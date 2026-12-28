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

export const BudgetPlannerLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  return (
    <div className="space-y-4 font-lexend">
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
        <CompactCounter
          label="Ürün Çeşidi"
          value={Number(cp.itemCount || options.itemCount || 4)}
          onChange={(v) => {
            setParam('itemCount', v);
            onChange('itemCount', v);
          }}
          min={3}
          max={5}
          icon="fa-basket-shopping"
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
      <ConfigSection icon="fa-sliders" label="Fatura & Değerlendirme">
        <ConfigToggleRow
          icon="fa-receipt"
          label="Para Üstü Kutusu"
          description="Kalan para / para üstü hesap alanı ekler"
          checked={cp.includeChangeBox !== false}
          onChange={(v) => setParam('includeChangeBox', v)}
        />
        <ConfigToggleRow
          icon="fa-file-invoice"
          label="Fiş / Fatura Kartı"
          description="Ürün, adet ve tutar satırlarından oluşan fiş kartı ekler"
          checked={cp.includeReceipt !== false}
          onChange={(v) => setParam('includeReceipt', v)}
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
          description="Tüm ürünlerin toplam ve indirimli tutarını gösterir"
          checked={Boolean(cp.showAnswerKey)}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default BudgetPlannerLabConfig;
