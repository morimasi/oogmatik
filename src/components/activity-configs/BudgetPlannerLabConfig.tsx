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
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.budgetPlannerLab && typeof opts.budgetPlannerLab === 'object' ? opts.budgetPlannerLab : {}) as Record<string, unknown>;
  // Öncelik: customParams > options (üst düzey) > customSettings > nested
  const read = (key: string, fallback: unknown) => {
    for (const source of [cp, opts, legacy, nested]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value;
    }
    return fallback;
  };
  const setParam = (k: string, v: unknown) => {
    onChange('customParams', { ...cp, [k]: v });
    onChange(k as keyof GeneratorOptions, v);
  };
  const difficulty = String(read('difficulty', 'Orta'));

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-wallet" label="Bütçe & İndirim" accent>
        <CompactToggleGroup
          label="Hedef Bütçe"
          selected={String(read('budgetLimit', 100))}
          onChange={(v) => setParam('budgetLimit', Number(v))}
          options={[
            { value: '50', label: '50 TL' },
            { value: '100', label: '100 TL' },
            { value: '200', label: '200 TL' },
          ]}
        />
        <CompactToggleGroup
          label="İndirim Oranı"
          selected={String(read('discountRate', 0))}
          onChange={(v) => setParam('discountRate', Number(v))}
          options={[
            { value: '0', label: 'Yok' },
            { value: '10', label: '%10' },
            { value: '25', label: '%25' },
          ]}
        />
        <CompactCounter
          label="Ürün Çeşidi"
          value={Number(read('itemCount', difficulty === 'Kolay' ? 3 : difficulty === 'Zor' ? 5 : 4))}
          onChange={(v) => setParam('itemCount', v)}
          min={3}
          max={5}
          icon="fa-basket-shopping"
        />
      </ConfigSection>
      <ConfigSection icon="fa-store" label="Mağaza Teması">
        <CompactToggleGroup
          label="Katalog"
          selected={String(read('theme', 'stationery'))}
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
          checked={read('includeChangeBox', true) !== false}
          onChange={(v) => setParam('includeChangeBox', v)}
        />
        <ConfigToggleRow
          icon="fa-file-invoice"
          label="Fiş / Fatura Kartı"
          description="Ürün, adet ve tutar satırlarından oluşan fiş kartı ekler"
          checked={read('includeReceipt', true) !== false}
          onChange={(v) => setParam('includeReceipt', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          checked={read('includeSelfEval', true) !== false}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigToggleRow
          icon="fa-key"
          label="Cevap Anahtarı"
          description="Tüm ürünlerin toplam ve indirimli tutarını gösterir"
          checked={Boolean(read('showAnswerKey', false))}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default BudgetPlannerLabConfig;
