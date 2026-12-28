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

export const InferenceDetectiveConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const theme = String(cp.theme || 'karma');
  const itemCount = Number(options.itemCount || 4);
  const responseFormat = String(cp.responseFormat || 'hybrid');
  const clueHighlight = cp.clueHighlight !== undefined ? Boolean(cp.clueHighlight) : true;
  const includePriorKnowledge =
    cp.includePriorKnowledge !== undefined ? Boolean(cp.includePriorKnowledge) : true;
  const showConfidenceMeter =
    cp.showConfidenceMeter !== undefined ? Boolean(cp.showConfidenceMeter) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-magnifying-glass" label="Vaka Dosyası & Konu">
        <ConfigSelect
          label="Vaka Teması"
          icon="fa-folder-open"
          value={theme}
          onChange={(v) => setParam('theme', v)}
          options={[
            { value: 'karma', label: 'Karma Vakalar (Tüm Temalar)' },
            { value: 'gunluk', label: 'Günlük Yaşam Gizemleri' },
            { value: 'okul', label: 'Okul & Arkadaşlık' },
            { value: 'doga', label: 'Doğa & Mevsimler' },
          ]}
        />

        <CompactCounter
          label="Vaka Sayısı (A4 Sayfası)"
          value={itemCount}
          onChange={(v) => onChange('itemCount', v)}
          min={2}
          max={5}
          icon="fa-hashtag"
        />

        <CompactToggleGroup
          label="Yanıt Formatı"
          selected={responseFormat}
          onChange={(v) => setParam('responseFormat', v)}
          options={[
            { value: 'table', label: 'Dedektif Kartları' },
            { value: 'hybrid', label: 'Kart + Doğrulama' },
          ]}
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="İpucu & Bilişsel Destek" accent>
        <ConfigToggleRow
          icon="💡"
          label="Metindeki İpucunu Vurgula"
          description="Kapalıyken öğrenci ipucunu metinden kendisi bulup yazar"
          checked={clueHighlight}
          onChange={(v) => setParam('clueHighlight', v)}
        />
        <ConfigToggleRow
          icon="🧠"
          label="Ön Bilgi Sütunu"
          description="'Ben bu konuda ne biliyorum?' kutusunu ekler"
          checked={includePriorKnowledge}
          onChange={(v) => setParam('includePriorKnowledge', v)}
        />
        <ConfigToggleRow
          icon="⭐"
          label="Güven Ölçer (1–3 Yıldız)"
          description="Öğrencinin çıkarımından ne kadar emin olduğunu işaretletir"
          checked={showConfidenceMeter}
          onChange={(v) => setParam('showConfidenceMeter', v)}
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
          placeholder="Örn: Haftalık Çıkarım Dosyası"
        />
      </ConfigSection>
    </div>
  );
};
