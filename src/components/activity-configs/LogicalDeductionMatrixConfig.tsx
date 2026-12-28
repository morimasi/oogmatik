import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactToggleGroup,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const LogicalDeductionMatrixConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-table-cells" label="Mantık Matrisi Boyutu" accent>
        <CompactToggleGroup
          label="Matris"
          selected={String(cp.matrixSize || '3x3')}
          onChange={(v) => setParam('matrixSize', v)}
          options={[
            { value: '3x3', label: '3 × 3 (3 Kişi)' },
            { value: '4x4', label: '4 × 4 (4 Kişi)' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Eleme & Değerlendirme">
        <ConfigToggleRow
          icon="fa-table-list"
          label="Eleme Tablosu (Matrix)"
          description="Ders ve renk ölçütleri için işaretlenebilir eleme tablosu ekler"
          checked={cp.includeEliminationGrid !== false}
          onChange={(v) => setParam('includeEliminationGrid', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          checked={cp.includeSelfEval !== false}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigToggleRow
          icon="fa-key"
          label="Cevap Anahtarı"
          description="Eşleştirme çözümünü sayfa altında gösterir"
          checked={Boolean(cp.showAnswerKey)}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default LogicalDeductionMatrixConfig;
