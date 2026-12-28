import React from 'react';
import { GeneratorOptions } from '../../types';
import {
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

export const InfographicCharacterAnalysisConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetCharacter = String(cp.presetCharacter || 'kaptan-tarik');
  const customName = String(cp.customName || '');
  const workMode = String(cp.workMode || 'guided');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const includeBioBox = cp.includeBioBox !== undefined ? Boolean(cp.includeBioBox) : true;
  const includeEvidence = cp.includeEvidence !== undefined ? Boolean(cp.includeEvidence) : true;
  const includeChangeBox = cp.includeChangeBox !== undefined ? Boolean(cp.includeChangeBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-user-check" label="Karakter & Kaynak Metin">
        <ConfigSelect
          label="Hazır Karakter Profili"
          icon="fa-book-open"
          value={presetCharacter}
          onChange={(v) => setParam('presetCharacter', v)}
          options={[
            { value: 'kaptan-tarik', label: 'Bekçi Tarık (Deniz Feneri)' },
            { value: 'mucit-ece', label: 'Mucit Ece (Okul Atölyesi)' },
            { value: 'cesur-can', label: 'Can (Uçurtma Yarışı)' },
            { value: 'bilge-baykus', label: 'Bilge Baykuş (Orman Hikayesi)' },
            { value: 'yardimsever-selin', label: 'Selin (Mahalle Gönüllüsü)' },
          ]}
        />

        <ConfigInput
          label="Özel Karakter Adı (Opsiyonel)"
          icon="fa-pen-nib"
          value={customName}
          onChange={(v) => setParam('customName', v)}
          placeholder="Örn: Kendi kitabınızdaki kahraman..."
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Analiz Kartları & Baskı Stili" accent>
        <CompactToggleGroup
          label="Çalışma Modu"
          selected={workMode}
          onChange={(v) => setParam('workMode', v)}
          options={[
            { value: 'guided', label: 'İpuçlu (Karma)' },
            { value: 'blank', label: 'Boş Pano' },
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
          icon="📖"
          label="Kısa Karakter Tanıtımı"
          description="Üst bölümde kahramanı tanıtan kısa paragraf gösterir"
          checked={includeBioBox}
          onChange={(v) => setParam('includeBioBox', v)}
        />
        <ConfigToggleRow
          icon="🔎"
          label="Metinden Kanıt Satırları"
          description="Her özelliğin yanına 'Bunu nereden anladın?' kanıt kutusu"
          checked={includeEvidence}
          onChange={(v) => setParam('includeEvidence', v)}
        />
        <ConfigToggleRow
          icon="🔄"
          label="Dönüşüm Kutusu (Başlangıç → Son)"
          description="Karakterin hikaye boyunca değişimini karşılaştırır"
          checked={includeChangeBox}
          onChange={(v) => setParam('includeChangeBox', v)}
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
