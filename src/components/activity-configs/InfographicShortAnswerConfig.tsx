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

export const InfographicShortAnswerConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const opts = options as Record<string, unknown>;
  const setParam = (k: string, v: unknown) => onChange('customParams', { ...cp, [k]: v });

  const topic = String(options.topic || cp.topic || 'Genel Kültür');
  const itemCount = Number(options.itemCount || cp.itemCount || 8);
  const fontSize = String(options.fontSize || cp.fontSize || 'medium');
  const lineStyle = String(opts.lineStyle || cp.lineStyle || 'single');
  const answerLineCount = Number(opts.answerLineCount || cp.answerLineCount || 3);
  const columns = String(cp.columns || '2');
  const includeHints = opts.includeHints !== undefined ? Boolean(opts.includeHints) : cp.includeHints !== false;
  const includePoints = opts.includePoints !== undefined ? Boolean(opts.includePoints) : cp.includePoints !== false;
  const includeSelfEval = cp.includeSelfEval !== undefined ? Boolean(cp.includeSelfEval) : true;

  return (
    <div className="space-y-4 font-lexend text-sm">
      <ConfigSection icon="fa-list-check" label="Soru Yapısı & Konu">
        <ConfigSelect
          label="Konu Havuzu"
          icon="fa-book"
          value={
            ['Genel Kültür', 'Bilim & Teknoloji', 'Türk Tarihi', 'Doğa & Çevre'].includes(topic)
              ? topic
              : 'Genel Kültür'
          }
          onChange={(v) => {
            onChange('topic', v);
            setParam('topic', v);
          }}
          options={[
            { value: 'Genel Kültür', label: 'Genel Kültür' },
            { value: 'Bilim & Teknoloji', label: 'Bilim & Teknoloji' },
            { value: 'Türk Tarihi', label: 'Türk Tarihi' },
            { value: 'Doğa & Çevre', label: 'Doğa & Çevre' },
          ]}
        />

        <ConfigInput
          label="Özel Konu Başlığı (Opsiyonel)"
          icon="fa-pen-nib"
          value={topic}
          onChange={(v) => {
            onChange('topic', v);
            setParam('topic', v);
          }}
          placeholder="Örn: Su Döngüsü, Çevre Bilinci..."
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
          <CompactCounter
            label="Yanıt Satır Sayısı"
            value={answerLineCount}
            onChange={(v) => {
              onChange('answerLineCount' as keyof GeneratorOptions, v);
              setParam('answerLineCount', v);
            }}
            min={1}
            max={5}
            icon="fa-align-left"
          />
        </div>
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="A4 Düzen & Yazı Ergonomisi" accent>
        <CompactToggleGroup
          label="Sütun Yerleşimi"
          selected={columns}
          onChange={(v) => setParam('columns', v)}
          options={[
            { value: '1', label: '1 Sütun (Geniş)' },
            { value: '2', label: '2 Sütun (Kompakt)' },
          ]}
        />

        <CompactToggleGroup
          label="Yazım Alanı Tipi"
          selected={lineStyle}
          onChange={(v) => {
            onChange('lineStyle' as keyof GeneratorOptions, v);
            setParam('lineStyle', v);
          }}
          options={[
            { value: 'single', label: 'Çizgili' },
            { value: 'square', label: 'Kareli' },
            { value: 'blank', label: 'Boş Kutu' },
          ]}
        />

        <CompactToggleGroup
          label="Yazı Boyutu (Disleksi Dostu)"
          selected={fontSize}
          onChange={(v) => {
            onChange('fontSize', v);
            setParam('fontSize', v);
          }}
          options={[
            { value: 'small', label: 'Standart' },
            { value: 'medium', label: 'Orta' },
            { value: 'large', label: 'Büyük' },
          ]}
        />

        <ConfigToggleRow
          icon="💡"
          label="Yazdırılabilir İpucu Metni"
          description="Her sorunun altında küçük yönlendirici ipucu basılır"
          checked={includeHints}
          onChange={(v) => {
            onChange('includeHints' as keyof GeneratorOptions, v);
            setParam('includeHints', v);
          }}
        />
        <ConfigToggleRow
          icon="🏆"
          label="Puan Kutuları & Toplam Puan"
          description="Her soruya puan rozeti ve üstte toplam skor alanı ekler"
          checked={includePoints}
          onChange={(v) => {
            onChange('includePoints' as keyof GeneratorOptions, v);
            setParam('includePoints', v);
          }}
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
