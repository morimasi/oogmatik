import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigInput,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const MorphologicalLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const focusSuffixType = String(cp.focusSuffixType || 'karma');
  const itemCount = Number(options.itemCount || 6);
  const showSyllableColoring =
    cp.showSyllableColoring !== undefined ? Boolean(cp.showSyllableColoring) : true;
  const includeSentenceContext =
    cp.includeSentenceContext !== undefined ? Boolean(cp.includeSentenceContext) : true;
  const includeWordBank = cp.includeWordBank !== undefined ? Boolean(cp.includeWordBank) : true;
  const showAnswerKey = Boolean(cp.showAnswerKey);
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;
  const customTitle = String(cp.customTitle || '');

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-puzzle-piece" label="Morfolojik Odak & Madde Sayısı">
        <CompactToggleGroup
          label="Ek Türü"
          selected={focusSuffixType}
          onChange={(v) => setParam('focusSuffixType', v)}
          options={[
            { value: 'karma', label: 'Karma' },
            { value: 'yapim', label: 'Yapım Eki' },
            { value: 'cekim', label: 'Çekim Eki' },
          ]}
        />
        <CompactCounter
          label="Kelime Sayısı"
          value={itemCount}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={10}
          icon="fa-list-ol"
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Pedagojik Destekler & Baskı" accent>
        <ConfigToggleRow
          icon="🎨"
          label="Kök-Ek Görsel Ayrımı"
          description="Kök ve ekleri nokta/renk ile belirginleştirir"
          checked={showSyllableColoring}
          onChange={(v) => setParam('showSyllableColoring', v)}
        />
        <ConfigToggleRow
          icon="📝"
          label="Bağlam İçi Cümle Testi"
          description="Alt bölümde boşluk doldurma cümleleri ekler"
          checked={includeSentenceContext}
          onChange={(v) => setParam('includeSentenceContext', v)}
        />
        <ConfigToggleRow
          icon="🗂️"
          label="Kelime Bankası"
          description="Cümle doldurma için üstü çizilebilir kelime şeridi"
          checked={includeWordBank}
          onChange={(v) => setParam('includeWordBank', v)}
        />
        <ConfigToggleRow
          icon="🔑"
          label="Öğretmen Cevap Anahtarı"
          description="Sayfa altına kök + ek çözümlerini ekler"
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
          placeholder="Örn: Kök ve Ek Atölyesi"
        />
      </ConfigSection>
    </div>
  );
};
