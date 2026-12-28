import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
  ConfigInput,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const CoordinatePathfinderConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const mode = String(cp.mode || 'follow-code');
  const gridSize = Number(cp.gridSize || 6);
  const theme = String(cp.theme || 'hazine');
  const itemCount = Number(options.itemCount || 5);
  const includeObstacles = cp.includeObstacles !== undefined ? Boolean(cp.includeObstacles) : true;
  const includeCollectibles = cp.includeCollectibles !== undefined ? Boolean(cp.includeCollectibles) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-compass" label="Koordinat Izgarası & Mod">
        <CompactToggleGroup
          label="Çalışma Modu"
          selected={mode}
          onChange={(v) => setParam('mode', v)}
          options={[
            { value: 'follow-code', label: 'Rota İzle' },
            { value: 'write-code', label: 'Rota Yaz' },
          ]}
        />

        <CompactToggleGroup
          label="Izgara Boyutu"
          selected={String(gridSize)}
          onChange={(v) => setParam('gridSize', Number(v))}
          options={[
            { value: '5', label: '5 × 5' },
            { value: '6', label: '6 × 6' },
            { value: '8', label: '8 × 8' },
          ]}
        />

        <ConfigSelect
          label="Harita Teması"
          icon="fa-map"
          value={theme}
          onChange={(v) => setParam('theme', v)}
          options={[
            { value: 'hazine', label: 'Hazine Adası (💎 🗝 🧭)' },
            { value: 'uzay', label: 'Uzay Üssü (🚀 🪐 🛰)' },
            { value: 'orman', label: 'Orman Kampı (⛺ 🌲 🦊)' },
            { value: 'klasik', label: 'Klasik Geometrik (★ ◆ ●)' },
          ]}
        />

        <CompactCounter
          label="Görev Sayısı"
          value={itemCount}
          onChange={(v) => onChange('itemCount', v)}
          min={3}
          max={6}
          icon="fa-route"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Harita Özellikleri & Destek" accent>
        <ConfigToggleRow
          icon="🚧"
          label="Engeller Ekle"
          description="Izgaraya geçilmez engel kareleri yerleştirir"
          checked={includeObstacles}
          onChange={(v) => setParam('includeObstacles', v)}
        />
        <ConfigToggleRow
          icon="⭐"
          label="İpucu Simgeleri"
          description="Önemli koordinatlara tema simgeleri yerleştirir"
          checked={includeCollectibles}
          onChange={(v) => setParam('includeCollectibles', v)}
        />
        <ConfigToggleRow
          icon="🔑"
          label="Öğretmen Cevap Anahtarı"
          description="Sayfa altına hedef/rota özet şeridi ekler"
          checked={showAnswerKey}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
        <ConfigToggleRow
          icon="😊"
          label="Öz Değerlendirme Şeridi"
          description="Öğrencinin yön takibi değerlendirmesi"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigInput
          label="Özel Başlık (Opsiyonel)"
          icon="fa-heading"
          value={customTitle}
          onChange={(v) => setParam('customTitle', v)}
          placeholder="Örn: Haftalık Koordinat Görevi"
        />
      </ConfigSection>
    </div>
  );
};
