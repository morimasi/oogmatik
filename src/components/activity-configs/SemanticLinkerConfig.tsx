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

interface SemanticLinkerConfigProps {
  options?: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const SemanticLinkerConfig: React.FC<SemanticLinkerConfigProps> = ({
  options,
  settings,
  onChange,
}) => {
  const active = options || settings || ({} as GeneratorOptions);
  const cp = (active.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const questionMode = String(cp.questionMode || 'mixed');
  const category = String(cp.category || 'karma');
  const itemCount = Number(active.itemCount || cp.itemCount || 8);
  const columns = String(cp.columns || '2');
  const showRelationBadge =
    cp.showRelationBadge !== undefined ? Boolean(cp.showRelationBadge) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-link" label="Anlamsal Bağ & Soru Yapısı">
        <ConfigSelect
          label="Kavram Kategorisi"
          icon="fa-layer-group"
          value={category}
          onChange={(v) => setParam('category', v)}
          options={[
            { value: 'karma', label: 'Karma (Tüm İlişkiler)' },
            { value: 'ozellik', label: 'Özellik & Nitelik' },
            { value: 'islev', label: 'İşlev & Kullanım' },
            { value: 'ortam', label: 'Yaşam Alanı & Mekân' },
            { value: 'kategori', label: 'Kategori & Sınıf' },
          ]}
        />

        <CompactToggleGroup
          label="Soru Yönerge Tipi"
          selected={questionMode}
          onChange={(v) => setParam('questionMode', v)}
          options={[
            { value: 'mixed', label: 'Karma' },
            { value: 'positive', label: 'İlişkili' },
            { value: 'negative', label: 'İlişkisiz' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3 pt-1">
          <CompactCounter
            label="Soru Sayısı"
            value={itemCount}
            onChange={(v) => onChange('itemCount', v)}
            min={4}
            max={12}
            icon="fa-hashtag"
          />
          <CompactToggleGroup
            label="Sütun Düzeni"
            selected={columns}
            onChange={(v) => setParam('columns', v)}
            options={[
              { value: '1', label: '1 Sütun' },
              { value: '2', label: '2 Sütun' },
            ]}
          />
        </div>
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="A4 Baskı & Bilişsel Destek" accent>
        <ConfigToggleRow
          icon="🏷️"
          label="İlişki Türü Rozeti"
          description="Her kartta 'İlişkili / İlişkisiz' ve bağ türünü gösterir"
          checked={showRelationBadge}
          onChange={(v) => setParam('showRelationBadge', v)}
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
          description="Sayfa altına öğrenci öz değerlendirmesi ekler"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
        <ConfigInput
          label="Özel Başlık (Opsiyonel)"
          icon="fa-heading"
          value={customTitle}
          onChange={(v) => setParam('customTitle', v)}
          placeholder="Örn: Haftalık Anlam Bağı Çalışması"
        />
      </ConfigSection>
    </div>
  );
};
