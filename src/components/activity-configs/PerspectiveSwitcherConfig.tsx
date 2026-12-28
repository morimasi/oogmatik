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

export const PerspectiveSwitcherConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const scenarioKey = String(cp.scenarioKey || 'kirilan-saksi');
  const characterCount = Number(cp.characterCount || 3);
  const showWordBank = cp.showWordBank !== undefined ? Boolean(cp.showWordBank) : true;
  const includeEmotionTag = cp.includeEmotionTag !== undefined ? Boolean(cp.includeEmotionTag) : true;
  const includeStarterSentence =
    cp.includeStarterSentence !== undefined ? Boolean(cp.includeStarterSentence) : true;
  const includeBridgeQuestion =
    cp.includeBridgeQuestion !== undefined ? Boolean(cp.includeBridgeQuestion) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-people-arrows" label="Senaryo & Karakter Ayarları">
        <ConfigSelect
          label="Ortak Olay Senaryosu"
          icon="fa-book-open"
          value={scenarioKey}
          onChange={(v) => setParam('scenarioKey', v)}
          options={[
            { value: 'kirilan-saksi', label: 'Bahçedeki Top ve Kırılan Saksı' },
            { value: 'kayip-kalemlik', label: 'Sınıfta Kaybolan Kalemlik' },
            { value: 'parkta-yagmur', label: 'Parkta Aniden Başlayan Yağmur' },
            { value: 'kantin-sirasi', label: 'Kantin Sırasındaki Anlaşmazlık' },
            { value: 'yeni-ogrenci', label: 'Sınıfa Gelen Yeni Öğrenci' },
          ]}
        />

        <CompactToggleGroup
          label="Karakter Sayısı"
          selected={String(characterCount)}
          onChange={(v) => setParam('characterCount', Number(v))}
          options={[
            { value: '2', label: '2 Karakter' },
            { value: '3', label: '3 Karakter' },
          ]}
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Empati & Yazma Destekleri" accent>
        <ConfigToggleRow
          icon="🎭"
          label="Duygu Durumu Etiketleri"
          description="Her karakter kartına işaretlenebilir duygular ekler"
          checked={includeEmotionTag}
          onChange={(v) => setParam('includeEmotionTag', v)}
        />
        <ConfigToggleRow
          icon="💬"
          label="Cümle Başlangıç İpucu"
          description="Yazmayı kolaylaştırmak için örnek giriş cümlesi verir"
          checked={includeStarterSentence}
          onChange={(v) => setParam('includeStarterSentence', v)}
        />
        <ConfigToggleRow
          icon="📚"
          label="Kelime Bankası"
          description="Yardımcı eylem ve duygu kelimeleri ekler"
          checked={showWordBank}
          onChange={(v) => setParam('showWordBank', v)}
        />
        <ConfigToggleRow
          icon="🤝"
          label="Ortak Çözüm Köprüsü"
          description="Alt bölümde 'Bu sorunu nasıl çözerdin?' kutusu ekler"
          checked={includeBridgeQuestion}
          onChange={(v) => setParam('includeBridgeQuestion', v)}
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
          placeholder="Örn: Empati & Bakış Açısı Atölyesi"
        />
      </ConfigSection>
    </div>
  );
};
