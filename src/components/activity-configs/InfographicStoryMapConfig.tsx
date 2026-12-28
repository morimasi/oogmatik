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

export const InfographicStoryMapConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetStory = String(cp.presetStory || 'deniz-feneri');
  const customTitle = String(cp.customTitle || '');
  const workMode = String(cp.workMode || 'guided');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const includeStoryBox = cp.includeStoryBox !== undefined ? Boolean(cp.includeStoryBox) : true;
  const includeConflictResolution =
    cp.includeConflictResolution !== undefined ? Boolean(cp.includeConflictResolution) : true;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-map" label="Hikaye Seçimi & Başlık">
        <ConfigSelect
          label="Hazır Hikaye"
          icon="fa-book-open"
          value={presetStory}
          onChange={(v) => setParam('presetStory', v)}
          options={[
            { value: 'deniz-feneri', label: 'Deniz Feneri Bekçisi (Macera)' },
            { value: 'ucurtma-yarisi', label: 'Uçurtma Yarışı (Arkadaşlık)' },
            { value: 'sinif-bahcesi', label: 'Sınıf Bahçesi (İş Birliği)' },
            { value: 'saat-kulesi', label: 'Eski Saat Kulesi (Gizem)' },
            { value: 'orman-tilkisi', label: 'Kırmızı Atkılı Tilki (Doğa)' },
          ]}
        />

        <ConfigInput
          label="Özel Hikaye Başlığı (Opsiyonel)"
          icon="fa-pen-nib"
          value={customTitle}
          onChange={(v) => setParam('customTitle', v)}
          placeholder="Örn: Kendi okuduğunuz kitabın adı..."
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Harita Düzeni & Destekler" accent>
        <CompactToggleGroup
          label="Çalışma Modu"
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
          icon="📖"
          label="Hikaye Metni Kutusu"
          description="Haritanın üstünde kısa hikayeyi gösterir"
          checked={includeStoryBox}
          onChange={(v) => setParam('includeStoryBox', v)}
        />
        <ConfigToggleRow
          icon="⚡"
          label="Problem ↔ Çözüm Bandı"
          description="Çatışma ve çözüm bölümlerini yan yana vurgular"
          checked={includeConflictResolution}
          onChange={(v) => setParam('includeConflictResolution', v)}
        />
        <ConfigToggleRow
          icon="💡"
          label="Ana Fikir / Ders Kutusu"
          description="Hikayeden çıkarılan mesajı yazma alanı"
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
