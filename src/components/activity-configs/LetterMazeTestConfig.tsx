import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  ConfigInput,
  ConfigSection,
  ConfigSelect,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface LetterMazeTestConfigProps {
  options: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

/**
 * Harf Labirenti Testi ayar paneli.
 * Tüm değerler `customParams` altına yazılır ve `generateOfflineLetterMazeTest`
 * tarafından okunur.
 */
export const LetterMazeTestConfig: React.FC<LetterMazeTestConfigProps> = ({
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

  const gridSize = String(read('gridSize', '5x5'));
  const letterSet = String(read('letterSet', 'turkish'));
  const targetLetter = String(read('targetLetter', ''));
  const showAnswerKey = Boolean(read('showAnswerKey', false));
  const includeSelfEval = read('includeSelfEval', true) !== false;

  return (
    <div className="space-y-4 font-lexend">
      <ConfigSection icon="fa-route" label="Labirent Yapısı" accent>
        <ConfigSelect
          label="Izgara Boyutu"
          icon="fa-table-cells"
          value={gridSize}
          onChange={(v) => setParam('gridSize', v)}
          options={[
            { value: '4x4', label: 'Küçük (4 × 4)' },
            { value: '5x5', label: 'Standart (5 × 5)' },
            { value: '7x7', label: 'Büyük (7 × 7)' },
          ]}
        />
        <ConfigSelect
          label="Harf Havuzu"
          icon="fa-font"
          value={letterSet}
          onChange={(v) => setParam('letterSet', v)}
          options={[
            { value: 'turkish', label: 'Türk Alfabesi' },
            { value: 'confusable', label: 'Karışabilen Harfler (b–d, p–q, m–n...)' },
          ]}
        />
        <ConfigInput
          label="Hedef Harf (boş bırakılırsa otomatik seçilir)"
          value={targetLetter}
          onChange={(v) => setParam('targetLetter', v.slice(0, 1).toLocaleUpperCase('tr-TR'))}
          placeholder="Örn: A"
          icon="fa-bullseye"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Sayfa İçeriği">
        <ConfigToggleRow
          icon="fa-key"
          label="Çözüm Yolu İpucu (Cevap Anahtarı)"
          description="Açık olduğunda sayfada hedef yolu vurgular"
          checked={showAnswerKey}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          description="Sayfa altına öz değerlendirme şeridi ekler"
          checked={includeSelfEval}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default LetterMazeTestConfig;
