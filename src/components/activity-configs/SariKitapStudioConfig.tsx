import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface SariKitapStudioConfigProps {
  options: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

const MODULE_OPTIONS = [
  { value: 'pencere', label: 'Pencere (Johari Maskeleme)' },
  { value: 'nokta', label: 'Nokta (Göz Takibi)' },
  { value: 'kopru', label: 'Köprü Kurma (Hece Yayları)' },
  { value: 'cift_metin', label: 'Çift Metin Analizi' },
  { value: 'bellek', label: 'Bellek Çalışması' },
  { value: 'hizli_okuma', label: 'Hızlı Okuma Blokları' },
];

const THEME_OPTIONS = [
  { value: 'okul', label: 'Okul & Arkadaşlık' },
  { value: 'doga', label: 'Doğa & Hayvanlar' },
  { value: 'uzay', label: 'Uzay & Gezegenler' },
  { value: 'masal', label: 'Masal & Hayal Gücü' },
  { value: 'gunluk', label: 'Günlük Hayat' },
];

/**
 * Sarı Kitap Stüdyosu ayar paneli.
 * `moduleType`, `textTheme`, `wordCount`, `showGuides` ve `includeSelfEval`
 * değerleri jeneratör + renderer zincirine doğrudan yansır.
 */
export const SariKitapStudioConfig: React.FC<SariKitapStudioConfigProps> = ({
  options,
  settings,
  onChange,
}) => {
  const opts = options || settings || ({} as GeneratorOptions);
  const cp = (opts.customParams || {}) as Record<string, unknown>;
  const legacy = (opts.customSettings || {}) as Record<string, unknown>;
  const read = (key: string, fallback: unknown) =>
    cp[key] !== undefined ? cp[key] : legacy[key] !== undefined ? legacy[key] : fallback;

  const setParam = (key: string, value: unknown) =>
    onChange('customParams', { ...cp, [key]: value });

  const rawModule = String(read('moduleType', 'pencere'));
  const moduleType = rawModule === 'ciftmetin' ? 'cift_metin' : rawModule;
  const textTheme = String(read('textTheme', 'okul'));
  const wordCount = Number(read('wordCount', 10));
  const showGuides = read('showGuides', true) !== false;
  const includeSelfEval = read('includeSelfEval', true) !== false;

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-book-medical" label="Modül Seçimi" accent>
        <ConfigSelect
          label="Sarı Kitap Modülü"
          icon="fa-layer-group"
          value={moduleType}
          onChange={(v) => setParam('moduleType', v)}
          options={MODULE_OPTIONS}
        />
        <ConfigSelect
          label="Metin Teması"
          icon="fa-feather"
          value={textTheme}
          onChange={(v) => setParam('textTheme', v)}
          options={THEME_OPTIONS}
        />
        <CompactCounter
          label="Kelime / Blok Sayısı"
          value={wordCount}
          onChange={(v) => setParam('wordCount', v)}
          min={4}
          max={20}
          icon="fa-text-width"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Okuma Desteği">
        <ConfigToggleRow
          icon="fa-ruler"
          label="Okuma Kılavuz İşaretleri"
          description="Nokta / köprü modüllerinde hece takip çizgilerini gösterir"
          checked={showGuides}
          onChange={(v) => setParam('showGuides', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          description="Akıcılık ve okuma kolaylığı öz değerlendirmesini ekler"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default SariKitapStudioConfig;
