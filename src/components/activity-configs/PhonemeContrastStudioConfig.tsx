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

export const PhonemeContrastStudioConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const targetPair = String(cp.targetPair || 'b-d');
  const itemCount = Number(options.itemCount || 6);
  const highlightTargetLetters =
    cp.highlightTargetLetters !== undefined ? Boolean(cp.highlightTargetLetters) : true;
  const includePracticeLine =
    cp.includePracticeLine !== undefined ? Boolean(cp.includePracticeLine) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-ear-listen" label="Ses Çifti & Yoğunluk">
        <ConfigSelect
          label="Hedef Harf / Ses Çifti"
          icon="fa-spell-check"
          value={targetPair}
          onChange={(v) => setParam('targetPair', v)}
          options={[
            { value: 'b-d', label: 'b / d (Ayna Harf Çifti)' },
            { value: 'm-n', label: 'm / n (Görsel & İşitsel)' },
            { value: 'f-v', label: 'f / v (Sert-Yumuşak)' },
            { value: 's-z', label: 's / z (İşitsel Benzer)' },
            { value: 'p-b', label: 'p / b (Patlamalı Çift)' },
            { value: 't-d', label: 't / d (Diş Ünsüzleri)' },
          ]}
        />

        <CompactCounter
          label="Minimal Çift Sayısı"
          value={itemCount}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={8}
          icon="fa-list-ol"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Disleksi Destek Ayarları" accent>
        <ConfigToggleRow
          icon="🎯"
          label="Hedef Harfi Renkli Vurgula"
          description="Seçeneklerdeki karıştırılan harfleri belirginleştirir"
          checked={highlightTargetLetters}
          onChange={(v) => setParam('highlightTargetLetters', v)}
        />
        <ConfigToggleRow
          icon="✏️"
          label="Alt Satır Yazma & Ayırt Etme"
          description="Seçtiği 3 doğru kelimeyi yeniden yazma alanı"
          checked={includePracticeLine}
          onChange={(v) => setParam('includePracticeLine', v)}
        />
        <ConfigToggleRow
          icon="😊"
          label="Öz Değerlendirme Şeridi"
          description="Sayfa altına öğrenci öz değerlendirmesi ekler"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigInput
          label="Özel Başlık (Opsiyonel)"
          icon="fa-heading"
          value={customTitle}
          onChange={(v) => setParam('customTitle', v)}
          placeholder="Örn: b-d Ayırt Etme Çalışması"
        />
      </ConfigSection>
    </div>
  );
};
