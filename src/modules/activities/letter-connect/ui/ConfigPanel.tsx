import React from 'react';
import { GeneratorOptions } from '../../../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from '../../../../components/activity-configs/SharedConfigComponents';

interface LetterConnectConfigProps {
  options: Record<string, unknown>;
  onChange: (key: string, val: unknown) => void;
}

export const LetterConnectConfig: React.FC<LetterConnectConfigProps> = ({ options, onChange }) => {
  const cp = (options?.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const matchType = String(cp.matchType || 'upper-lower');
  const letterPool = String(cp.letterPool || 'turkish');
  const itemCount = Number(options?.itemCount) || 10;
  const activityMode = String(options?.activityMode || cp.activityMode || 'standard');
  const includeTraceBox = cp.includeTraceBox !== undefined ? Boolean(cp.includeTraceBox) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-link" label="Eşleştirme Türü & Harf Havuzu">
        <ConfigSelect
          label="Eşleştirme Modu"
          icon="fa-arrows-left-right"
          value={matchType}
          onChange={(v) => setParam('matchType', v)}
          options={[
            { value: 'upper-lower', label: 'Büyük ↔ Küçük Harf (A ↔ a)' },
            { value: 'same-letter', label: 'Aynı Harf Görsel Eşleme (b ↔ b)' },
            { value: 'syllable', label: 'Hece Eşleştirme (BA ↔ ba)' },
          ]}
        />

        <ConfigSelect
          label="Harf Grubu (Türkçe Uyumlu)"
          icon="fa-font"
          value={letterPool}
          onChange={(v) => setParam('letterPool', v)}
          options={[
            { value: 'turkish', label: 'Tüm Türkçe Alfabe (29 Harf)' },
            { value: 'confusable', label: 'Karıştırılan Harfler (b-d-p, m-n, s-ş)' },
            { value: 'vowels', label: 'Ünlü & Temel Harfler (a-e-ı-i-o-ö-u-ü)' },
            { value: 'diacritics', label: 'Noktalı/Çengelli Harfler (Ç-Ğ-İ-Ö-Ş-Ü)' },
          ]}
        />

        <CompactCounter
          label="Eşleştirme Sayısı"
          value={itemCount}
          onChange={(v) => onChange('itemCount', v)}
          min={6}
          max={12}
          icon="fa-list-ol"
        />

        <CompactToggleGroup
          label="Görsel Tema"
          selected={activityMode}
          onChange={(v) => {
            onChange('activityMode', v);
            setParam('activityMode', v);
          }}
          options={[
            { value: 'standard', label: 'Klasik' },
            { value: 'pastel', label: 'Pastel' },
            { value: 'mono', label: 'Siyah-Beyaz' },
          ]}
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Bilişsel Destek & Baskı" accent>
        <ConfigToggleRow
          icon="✏️"
          label="Alt Satır Kopyalama / Yazma Kutusu"
          description="Eşleştirdiği harfleri yazarak pekiştirme alanı"
          checked={includeTraceBox}
          onChange={(v) => setParam('includeTraceBox', v)}
        />
        <ConfigToggleRow
          icon="🔑"
          label="Öğretmen Cevap Anahtarı"
          description="Sayfa altına doğru eşleşme kodlarını ekler"
          checked={showAnswerKey}
          onChange={(v) => setParam('showAnswerKey', v)}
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
