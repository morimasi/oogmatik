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
  options?: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const Infographic5W1HBoardConfig: React.FC<ConfigProps> = ({
  options,
  settings,
  onChange,
}) => {
  const active = options || settings || ({} as GeneratorOptions);
  const cp = (active.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetTopic = String(cp.presetTopic || 'kayip-pusula');
  const customTopic = String(cp.customTopic || '');
  const workMode = String(cp.workMode || 'guided');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const includeStoryBox = cp.includeStoryBox !== undefined ? Boolean(cp.includeStoryBox) : true;
  const includeHintQuestions = cp.includeHintQuestions !== undefined ? Boolean(cp.includeHintQuestions) : true;
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-clipboard-question" label="5N1K Hikaye & Konu Seçimi">
        <ConfigSelect
          label="Hazır Metin / Senaryo"
          icon="fa-book-open"
          value={presetTopic}
          onChange={(v) => setParam('presetTopic', v)}
          options={[
            { value: 'kayip-pusula', label: 'Kayıp Pusula (Macera)' },
            { value: 'orman-senligi', label: 'Orman Şenliği (Doğa)' },
            { value: 'uzay-gozlemevi', label: 'Uzay Gözlemevi (Bilim)' },
            { value: 'mahalle-firini', label: 'Mahalle Fırını (Günlük Yaşam)' },
            { value: 'kutuphane-gizemi', label: 'Kütüphane Gizemi (Okul)' },
            { value: 'geri-donusum', label: 'Geri Dönüşüm Günü (Çevre)' },
          ]}
        />

        <ConfigInput
          label="Özel Konu / Başlık (Opsiyonel)"
          icon="fa-pen-nib"
          value={customTopic}
          onChange={(v) => setParam('customTopic', v)}
          placeholder="Örn: Kendi hikaye başlığınız..."
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Pano Modu & Baskı Destekleri" accent>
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
          label="Okuma Metni Kutusu"
          description="Sayfanın üstünde disleksi dostu kısa hikayeyi gösterir"
          checked={includeStoryBox}
          onChange={(v) => setParam('includeStoryBox', v)}
        />
        <ConfigToggleRow
          icon="💡"
          label="Rehber İpucu Soruları"
          description="Her kartta öğrenciye yön gösteren mini soru yazar"
          checked={includeHintQuestions}
          onChange={(v) => setParam('includeHintQuestions', v)}
        />
        <ConfigToggleRow
          icon="📝"
          label="Ana Fikir / Özet Kutusu"
          description="6 kartı tek cümlede birleştirme alanı ekler"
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
