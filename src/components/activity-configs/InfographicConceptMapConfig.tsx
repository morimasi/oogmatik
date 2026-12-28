import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface InfographicConceptMapConfigProps {
  options: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

/**
 * Kavram Haritası (İnfografik) ayar paneli.
 * `topic`, `layoutStyle`, `workMode`, `itemCount` ve görünürlük anahtarları
 * `generateOfflineKavramHaritasi` tarafından okunur.
 */
export const InfographicConceptMapConfig: React.FC<InfographicConceptMapConfigProps> = ({
  options,
  settings,
  onChange,
}) => {
  const opts = options || settings || ({} as GeneratorOptions);
  const cp = (opts.customParams || {}) as Record<string, unknown>;
  const setParam = (key: string, value: unknown) =>
    onChange('customParams', { ...cp, [key]: value });

  const topic = String(cp.topic || opts.topic || 'Güneş Sistemi');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const workMode = String(cp.workMode || 'guided');
  const nodeCount = Number(opts.itemCount || 6);
  const includeWordBank = cp.includeWordBank !== undefined ? Boolean(cp.includeWordBank) : true;
  const includeSummaryBox =
    cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-sitemap" label="Kavram Haritası Yapısı" accent>
        <ConfigSelect
          label="Konu / Tema"
          icon="fa-lightbulb"
          value={topic}
          onChange={(v) => setParam('topic', v)}
          options={[
            { value: 'Güneş Sistemi', label: 'Güneş Sistemi (Fen)' },
            { value: 'Besin Kaynakları', label: 'Besin Kaynakları (Sağlık)' },
            { value: 'Ekosistem', label: 'Ekosistem (Fen)' },
            { value: 'Su Döngüsü', label: 'Su Döngüsü (Fen)' },
            { value: 'Kesirler', label: 'Kesirler (Matematik)' },
            { value: 'Trafik Kuralları', label: 'Trafik Kuralları (Hayat Bilgisi)' },
          ]}
        />
        <CompactCounter
          label="Düğüm Sayısı"
          value={nodeCount}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={8}
          icon="fa-diagram-project"
        />
        <CompactToggleGroup
          label="Çalışma Modu"
          selected={workMode}
          onChange={(v) => setParam('workMode', v)}
          options={[
            { value: 'guided', label: 'İpuçlu' },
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
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Pedagojik Ekler">
        <ConfigToggleRow
          icon="fa-list"
          label="Kavram Havuzu"
          description="Boş düğümler için kelime bankası ekler"
          checked={includeWordBank}
          onChange={(v) => setParam('includeWordBank', v)}
        />
        <ConfigToggleRow
          icon="fa-align-left"
          label="Ana Fikir / Özet Kutusu"
          checked={includeSummaryBox}
          onChange={(v) => setParam('includeSummaryBox', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigToggleRow
          icon="fa-key"
          label="Cevap Anahtarı"
          description="Sayfa altında boş düğümlerin doğru cevaplarını listeler"
          checked={showAnswerKey}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default InfographicConceptMapConfig;
