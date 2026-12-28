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

export const ExecutivePlannerLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const scenario = String(cp.scenario || 'morning_routine');
  const errorCount = Number(cp.errorCount || 2);
  const stepCount = Number(cp.stepCount || 6);
  const taskCount = Number(cp.taskCount || 2);
  const includeCorrectionBox = cp.includeCorrectionBox !== undefined ? Boolean(cp.includeCorrectionBox) : true;
  const includeFlowDiagram = cp.includeFlowDiagram !== undefined ? Boolean(cp.includeFlowDiagram) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-list-check" label="Senaryo & Planlama Yapısı">
        <ConfigSelect
          label="Ana Senaryo"
          icon="fa-compass"
          value={scenario}
          onChange={(v) => setParam('scenario', v)}
          options={[
            { value: 'morning_routine', label: 'Sabah Rutini' },
            { value: 'school_bag', label: 'Çanta Hazırlama' },
            { value: 'science_experiment', label: 'Fen Deneyi (Tohum Ekimi)' },
            { value: 'kitchen_recipe', label: 'Sandviç Hazırlama' },
            { value: 'coding_robot', label: 'Robot Kodlama Görevi' },
            { value: 'library_visit', label: 'Kütüphane Ziyareti' },
          ]}
        />

        <CompactToggleGroup
          label="Hata Sayısı (Her Senaryoda)"
          selected={String(errorCount)}
          onChange={(v) => setParam('errorCount', Number(v))}
          options={[
            { value: '1', label: '1 Hata' },
            { value: '2', label: '2 Hata' },
            { value: '3', label: '3 Hata' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3 pt-1">
          <CompactCounter
            label="Adım Sayısı"
            value={stepCount}
            onChange={(v) => setParam('stepCount', v)}
            min={4}
            max={7}
            icon="fa-list-ol"
          />
          <CompactCounter
            label="A4 Senaryo Sayısı"
            value={taskCount}
            onChange={(v) => setParam('taskCount', v)}
            min={1}
            max={2}
            icon="fa-layer-group"
          />
        </div>
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Yürütücü İşlev Destekleri" accent>
        <ConfigToggleRow
          icon="🔄"
          label="Dur-Planla-Yap-Kontrol Et Şeridi"
          description="Sıralı akış zinciri kutularını ekler"
          checked={includeFlowDiagram}
          onChange={(v) => setParam('includeFlowDiagram', v)}
        />
        <ConfigToggleRow
          icon="✏️"
          label="Hata Düzeltme Tablosu"
          description="Hatalı adımın nedenini ve doğrusunu yazma alanı"
          checked={includeCorrectionBox}
          onChange={(v) => setParam('includeCorrectionBox', v)}
        />
        <ConfigToggleRow
          icon="😊"
          label="Öz Değerlendirme Şeridi"
          description="Öğrencinin planlama becerisini puanlayacağı alt şerit"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigInput
          label="Özel Başlık (Opsiyonel)"
          icon="fa-heading"
          value={customTitle}
          onChange={(v) => setParam('customTitle', v)}
          placeholder="Örn: Haftalık Planlama & Mantık Atölyesi"
        />
      </ConfigSection>
    </div>
  );
};
