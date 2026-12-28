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

export const ProsodyRhythmLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetPassage = String(cp.presetPassage || 'kar-sabahi');
  const stressMode = String(cp.stressMode || 'syllable');
  const pauseDensity = String(cp.pauseDensity || 'medium');
  const includeRhythmKey = cp.includeRhythmKey !== undefined ? Boolean(cp.includeRhythmKey) : true;
  const includeReadingTracker =
    cp.includeReadingTracker !== undefined ? Boolean(cp.includeReadingTracker) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-music" label="Prozodi Metni & Ritim Ayarları">
        <ConfigSelect
          label="Okuma Metni Seçimi"
          icon="fa-book-open"
          value={presetPassage}
          onChange={(v) => setParam('presetPassage', v)}
          options={[
            { value: 'kar-sabahi', label: 'Karlı Sabah (Duygu & Soru)' },
            { value: 'parkta-oyun', label: 'Parkta Oyun (Diyalog & Heyecan)' },
            { value: 'deniz-kenari', label: 'Deniz Kenarı (Ritmik Doğa)' },
          ]}
        />

        <CompactToggleGroup
          label="Vurgu Modu"
          selected={stressMode}
          onChange={(v) => setParam('stressMode', v)}
          options={[
            { value: 'syllable', label: 'Hece Vurgusu' },
            { value: 'word', label: 'Kelime Vurgusu' },
          ]}
        />

        <CompactToggleGroup
          label="Durak Yoğunluğu"
          selected={pauseDensity}
          onChange={(v) => setParam('pauseDensity', v)}
          options={[
            { value: 'low', label: 'Az' },
            { value: 'medium', label: 'Orta' },
            { value: 'high', label: 'Yoğun' },
          ]}
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Akıcı Okuma Destekleri" accent>
        <ConfigToggleRow
          icon="🎼"
          label="Durak & Vurgu Anahtarı"
          description="/, // ve kalın harf sembollerinin anlam kutusu"
          checked={includeRhythmKey}
          onChange={(v) => setParam('includeRhythmKey', v)}
        />
        <ConfigToggleRow
          icon="⏱️"
          label="3 Tekrar Okuma & Süre Takibi"
          description="1., 2. ve 3. okuma için yıldız + süre tablosu"
          checked={includeReadingTracker}
          onChange={(v) => setParam('includeReadingTracker', v)}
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
          placeholder="Örn: Sesli Okuma & Tonlama"
        />
      </ConfigSection>
    </div>
  );
};
