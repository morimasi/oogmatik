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

export const InfographicVocabTreeConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetRoot = String(cp.presetRoot || 'goz');
  const customRoot = String(cp.customRoot || '');
  const leafCount = Number(options.itemCount || 6);
  const workMode = String(cp.workMode || 'guided');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const includeSentenceBox = cp.includeSentenceBox !== undefined ? Boolean(cp.includeSentenceBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-tree" label="Kök Kelime & Yaprak Sayısı">
        <ConfigSelect
          label="Hazır Kök Kelime"
          icon="fa-seedling"
          value={presetRoot}
          onChange={(v) => setParam('presetRoot', v)}
          options={[
            { value: 'goz', label: 'GÖZ (gözlük, gözlem, gözde...)' },
            { value: 'su', label: 'SU (suluk, susuz, sulama...)' },
            { value: 'kitap', label: 'KİTAP (kitaplık, kitapçı, kitapçık...)' },
            { value: 'yol', label: 'YOL (yolcu, yolculuk, yolluk...)' },
            { value: 'ev', label: 'EV (evcil, evli, evsiz...)' },
          ]}
        />

        <ConfigInput
          label="Özel Kök Kelime (Opsiyonel)"
          icon="fa-pen-nib"
          value={customRoot}
          onChange={(v) => setParam('customRoot', v)}
          placeholder="Örn: çiçek, deniz, bilgi..."
        />

        <CompactCounter
          label="Türemiş Kelime (Yaprak) Sayısı"
          value={leafCount}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={6}
          icon="fa-leaf"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Ağaç Modu & Destekler" accent>
        <CompactToggleGroup
          label="Çalışma Modu"
          selected={workMode}
          onChange={(v) => setParam('workMode', v)}
          options={[
            { value: 'guided', label: 'İpuçlu' },
            { value: 'blank', label: 'Boş Ağaç' },
            { value: 'filled', label: 'Örnekli' },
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
          icon="📝"
          label="Cümle Kurma Kutusu"
          description="Seçtiği 2 türemiş kelimeyle cümle yazma alanı"
          checked={includeSentenceBox}
          onChange={(v) => setParam('includeSentenceBox', v)}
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
