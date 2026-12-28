import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigInput,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const InfographicVennConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetKey = String(cp.presetKey || 'balik-kus');
  const labelA = String(cp.labelA || '');
  const labelB = String(cp.labelB || '');
  const workMode = String(cp.workMode || 'sort-bank');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const itemCount = Number(options.itemCount || 9);
  const includeWordBank = cp.includeWordBank !== undefined ? Boolean(cp.includeWordBank) : true;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-circle-nodes" label="Venn Kümeleri & Konu">
        <ConfigSelect
          label="Hazır Küme Çifti"
          icon="fa-layer-group"
          value={presetKey}
          onChange={(v) => setParam('presetKey', v)}
          options={[
            { value: 'balik-kus', label: 'Balık & Kuş (Fen / Canlılar)' },
            { value: 'elma-portakal', label: 'Elma & Portakal (Meyveler)' },
            { value: 'cift-ucunkat', label: 'Çift Sayılar & 3’ün Katları (Matematik)' },
            { value: 'gece-gunduz', label: 'Gece & Gündüz (Doğa)' },
            { value: 'kitap-film', label: 'Kitap & Film (Türkçe / Sanat)' },
            { value: 'gitar-piyano', label: 'Gitar & Piyano (Müzik)' },
          ]}
        />

        <div className="grid grid-cols-2 gap-2">
          <ConfigInput
            label="A Kümesi (Özel)"
            value={labelA}
            onChange={(v) => setParam('labelA', v)}
            placeholder="Opsiyonel"
          />
          <ConfigInput
            label="B Kümesi (Özel)"
            value={labelB}
            onChange={(v) => setParam('labelB', v)}
            placeholder="Opsiyonel"
          />
        </div>

        <CompactCounter
          label="Toplam Özellik / Kavram"
          value={itemCount}
          onChange={(v) => onChange('itemCount', v)}
          min={6}
          max={12}
          icon="fa-shapes"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Etkinlik Modu & Destek" accent>
        <CompactToggleGroup
          label="Çalışma Modu"
          selected={workMode}
          onChange={(v) => setParam('workMode', v)}
          options={[
            { value: 'sort-bank', label: 'Kelime Bankalı' },
            { value: 'blank', label: 'Boş Şablon' },
            { value: 'filled', label: 'Örnek Çözümlü' },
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
          icon="🗂️"
          label="Kelime Bankası Kartları"
          description="Sürükle-yaz için üstü çizilebilir özellik kartları"
          checked={includeWordBank}
          onChange={(v) => setParam('includeWordBank', v)}
        />
        <ConfigToggleRow
          icon="📝"
          label="Ortak Özellik Yorum Kutusu"
          description="Kesişim bölgesi hakkında cümle kurma alanı"
          checked={includeSummaryBox}
          onChange={(v) => setParam('includeSummaryBox', v)}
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
