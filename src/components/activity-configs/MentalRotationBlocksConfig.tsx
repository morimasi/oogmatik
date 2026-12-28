import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigToggleRow,
  ConfigInput,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const MentalRotationBlocksConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const rotationAngle = String(cp.rotationAngle || 'mixed');
  const itemCount = Number(options.itemCount || 6);
  const blockComplexity = String(cp.blockComplexity || 'mixed');
  const colorMode = String(cp.colorMode || 'accent');
  const includeMirrorTrap = cp.includeMirrorTrap !== undefined ? Boolean(cp.includeMirrorTrap) : true;
  const showRotationArrow = cp.showRotationArrow !== undefined ? Boolean(cp.showRotationArrow) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-cubes" label="Döndürme Açısı & Soru Sayısı">
        <CompactToggleGroup
          label="Döndürme Açısı"
          selected={rotationAngle}
          onChange={(v) => setParam('rotationAngle', v)}
          options={[
            { value: 'mixed', label: 'Karma' },
            { value: '90', label: '90°' },
            { value: '180', label: '180°' },
            { value: '270', label: '270°' },
          ]}
        />

        <CompactToggleGroup
          label="Blok Karmaşıklığı"
          selected={blockComplexity}
          onChange={(v) => setParam('blockComplexity', v)}
          options={[
            { value: 'simple', label: '4 Blok' },
            { value: 'mixed', label: 'Karma' },
            { value: 'medium', label: '5 Blok' },
          ]}
        />

        <CompactCounter
          label="Blok Sorusu (A4 Sayfası)"
          value={itemCount}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={8}
          icon="fa-rotate"
        />

        <CompactToggleGroup
          label="Baskı Renk Modu"
          selected={colorMode}
          onChange={(v) => setParam('colorMode', v)}
          options={[
            { value: 'accent', label: 'Renkli Kontrast' },
            { value: 'mono', label: 'Siyah-Beyaz' },
          ]}
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Görsel Çeldirici & Destek" accent>
        <ConfigToggleRow
          icon="🪞"
          label="Ayna Yansıması Tuzağı"
          description="Seçeneklere gerçek ayna yansıması çeldiricisi ekler"
          checked={includeMirrorTrap}
          onChange={(v) => setParam('includeMirrorTrap', v)}
        />
        <ConfigToggleRow
          icon="↻"
          label="Döndürme Yönü Oku"
          description="Her soruda saat yönü dönüş oku ipucu gösterir"
          checked={showRotationArrow}
          onChange={(v) => setParam('showRotationArrow', v)}
        />
        <ConfigToggleRow
          icon="🔑"
          label="Öğretmen Cevap Anahtarı"
          description="Sayfa altına kompakt cevap şeridi ekler"
          checked={showAnswerKey}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
        <ConfigToggleRow
          icon="😊"
          label="Öz Değerlendirme Şeridi"
          description="Öğrencinin zorluk algısını işaretleyeceği alt şerit"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigInput
          label="Özel Başlık (Opsiyonel)"
          icon="fa-heading"
          value={customTitle}
          onChange={(v) => setParam('customTitle', v)}
          placeholder="Örn: Uzamsal Algı Blok Çalışması"
        />
      </ConfigSection>
    </div>
  );
};
