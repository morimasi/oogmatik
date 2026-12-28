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

export const DualTaskMemoryConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const taskType = String(cp.taskType || 'math-symbol');
  const itemCount = Number(options.itemCount || 5);
  const setCount = Number(cp.setCount || 2);
  const recallOrder = String(cp.recallOrder || 'forward');
  const foldLine = cp.foldLine !== undefined ? Boolean(cp.foldLine) : true;
  const includeDistractor = cp.includeDistractor !== undefined ? Boolean(cp.includeDistractor) : true;
  const includeTimerBox = cp.includeTimerBox !== undefined ? Boolean(cp.includeTimerBox) : true;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-brain" label="Çalışma Belleği & Görev Tipi">
        <CompactToggleGroup
          label="Görev Türü"
          selected={taskType}
          onChange={(v) => setParam('taskType', v)}
          options={[
            { value: 'math-symbol', label: 'İşlem+Sembol' },
            { value: 'word-color', label: 'Soru+Renk' },
            { value: 'syllable-digit', label: 'Hece+Rakam' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3 pt-1">
          <CompactCounter
            label="Hatırlanacak Öğe"
            value={itemCount}
            onChange={(v) => onChange('itemCount', v)}
            min={3}
            max={8}
            icon="fa-shapes"
          />
          <CompactCounter
            label="A4 Tur / Set Sayısı"
            value={setCount}
            onChange={(v) => setParam('setCount', v)}
            min={1}
            max={2}
            icon="fa-layer-group"
          />
        </div>

        <CompactToggleGroup
          label="Hatırlama Sırası"
          selected={recallOrder}
          onChange={(v) => setParam('recallOrder', v)}
          options={[
            { value: 'forward', label: 'Düz Sıra (1→N)' },
            { value: 'reverse', label: 'Ters Sıra (N→1)' },
          ]}
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="A4 Baskı & Bilişsel Destek" accent>
        <ConfigToggleRow
          icon="✂️"
          label="Katla-Kapat Çizgisi"
          description="Öğrenci hatırlarken üst bölümü katlayabilsin"
          checked={foldLine}
          onChange={(v) => setParam('foldLine', v)}
        />
        <ConfigToggleRow
          icon="🧩"
          label="Ara Çeldirici Soru"
          description="Hatırlama öncesi kısa dikkat geçiş sorusu ekler"
          checked={includeDistractor}
          onChange={(v) => setParam('includeDistractor', v)}
        />
        <ConfigToggleRow
          icon="⏱️"
          label="Süre & Puan Takip Kutusu"
          description="Her tur için süre, doğru işlem ve doğru sıra skoru"
          checked={includeTimerBox}
          onChange={(v) => setParam('includeTimerBox', v)}
        />
        <ConfigToggleRow
          icon="😊"
          label="Öz Değerlendirme Şeridi"
          description="Sayfa altına öğrenci öz değerlendirme kutusu ekler"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigInput
          label="Özel Başlık (Opsiyonel)"
          icon="fa-heading"
          value={customTitle}
          onChange={(v) => setParam('customTitle', v)}
          placeholder="Örn: Haftalık Çalışma Belleği Turu"
        />
      </ConfigSection>
    </div>
  );
};
