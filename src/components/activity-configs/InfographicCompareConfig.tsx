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

export const InfographicCompareConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetPair = String(cp.presetPair || 'kedi-kopek');
  const conceptA = String(cp.conceptA || '');
  const conceptB = String(cp.conceptB || '');
  const workMode = String(cp.workMode || 'guided');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const criteriaCount = Number(options.itemCount || 5);
  const includeSimDiff = cp.includeSimDiff !== undefined ? Boolean(cp.includeSimDiff) : true;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-columns" label="Karşılaştırma Konusu & Kavramlar">
        <ConfigSelect
          label="Hazır Karşılaştırma Çifti"
          icon="fa-layer-group"
          value={presetPair}
          onChange={(v) => setParam('presetPair', v)}
          options={[
            { value: 'kedi-kopek', label: 'Kedi & Köpek (Doğa / Canlılar)' },
            { value: 'kare-dikdortgen', label: 'Kare & Dikdörtgen (Matematik)' },
            { value: 'siir-hikaye', label: 'Şiir & Hikaye (Türkçe)' },
            { value: 'gunes-ay', label: 'Güneş & Ay (Fen Bilimleri)' },
            { value: 'yaz-kis', label: 'Yaz & Kış Mevsimleri' },
            { value: 'koy-sehir', label: 'Köy & Şehir Yaşamı' },
          ]}
        />

        <div className="grid grid-cols-2 gap-2">
          <ConfigInput
            label="1. Kavram (Özel)"
            value={conceptA}
            onChange={(v) => setParam('conceptA', v)}
            placeholder="Opsiyonel"
          />
          <ConfigInput
            label="2. Kavram (Özel)"
            value={conceptB}
            onChange={(v) => setParam('conceptB', v)}
            placeholder="Opsiyonel"
          />
        </div>

        <CompactCounter
          label="Karşılaştırma Ölçütü Sayısı"
          value={criteriaCount}
          onChange={(v) => onChange('itemCount', v)}
          min={3}
          max={7}
          icon="fa-list-check"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Çalışma Modu & Görsel Stil" accent>
        <CompactToggleGroup
          label="İçerik Doluluk Modu"
          selected={workMode}
          onChange={(v) => setParam('workMode', v)}
          options={[
            { value: 'guided', label: 'İpuçlu (Karma)' },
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
          icon="⚖️"
          label="Ortak & Farklı Özellikler Kutusu"
          description="Tablo altına benzerlik ve farklılık özet alanı ekler"
          checked={includeSimDiff}
          onChange={(v) => setParam('includeSimDiff', v)}
        />
        <ConfigToggleRow
          icon="📝"
          label="Ana Fikir / Özet Kutusu"
          description="Öğrencinin kendi cümleleriyle karar yazdığı alan"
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
