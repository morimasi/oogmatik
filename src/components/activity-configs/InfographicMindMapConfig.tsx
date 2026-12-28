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

export const InfographicMindMapConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const presetKey = String(cp.presetKey || 'su-dongusu');
  const centralTopic = String(cp.centralTopic || '');
  const branchCount = Number(options.itemCount || 6);
  const subBranchCount = Number(cp.subBranchCount || 3);
  const workMode = String(cp.workMode || 'guided');
  const layoutStyle = String(cp.layoutStyle || 'dyslexic-high-contrast');
  const includeSummaryBox = cp.includeSummaryBox !== undefined ? Boolean(cp.includeSummaryBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-diagram-project" label="Zihin Haritası Konusu & Dallar">
        <ConfigSelect
          label="Hazır Merkez Konu"
          icon="fa-layer-group"
          value={presetKey}
          onChange={(v) => setParam('presetKey', v)}
          options={[
            { value: 'su-dongusu', label: 'Su Döngüsü (Fen Bilimleri)' },
            { value: 'saglikli-yasam', label: 'Sağlıklı Yaşam (Hayat Bilgisi)' },
            { value: 'gunes-sistemi', label: 'Güneş Sistemi (Uzay)' },
            { value: 'kitap-okumak', label: 'Kitap Okumanın Faydaları (Türkçe)' },
            { value: 'geri-donusum', label: 'Geri Dönüşüm & Doğa' },
            { value: 'mevsimler', label: 'Mevsimler & İklim' },
          ]}
        />

        <ConfigInput
          label="Özel Merkez Konu (Opsiyonel)"
          icon="fa-pen-nib"
          value={centralTopic}
          onChange={(v) => setParam('centralTopic', v)}
          placeholder="Örn: Kesirler, Orman Ekosistemi..."
        />

        <div className="grid grid-cols-2 gap-3 pt-1">
          <CompactCounter
            label="Ana Dal Sayısı"
            value={branchCount}
            onChange={(v) => onChange('itemCount', v)}
            min={4}
            max={6}
            icon="fa-code-branch"
          />
          <CompactCounter
            label="Alt Fikir / Dal"
            value={subBranchCount}
            onChange={(v) => setParam('subBranchCount', v)}
            min={2}
            max={3}
            icon="fa-list"
          />
        </div>
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Çalışma Modu & Görsel Stil" accent>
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
          icon="📝"
          label="Ana Fikir / Özet Kutusu"
          description="Tüm dalları birleştiren kısa özet yazma alanı"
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
