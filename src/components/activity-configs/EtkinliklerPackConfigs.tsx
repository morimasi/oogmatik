import React from 'react';
import { GeneratorOptions } from '../../types';
import {
  CompactCounter,
  CompactToggleGroup,
  ConfigSection,
  ConfigToggleRow,
} from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

const setCustomParam = (
  options: GeneratorOptions,
  onChange: ConfigProps['onChange'],
  paramKey: string,
  value: unknown
) => {
  onChange('customParams', {
    ...(options.customParams || {}),
    [paramKey]: value,
  });
};

export const MorphologicalLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-puzzle-piece" label="Morfolojik Odak & Madde Sayısı" accent>
        <CompactToggleGroup
          label="Ek Türü"
          selected={String(cp.focusSuffixType || 'karma')}
          onChange={(v) => setCustomParam(options, onChange, 'focusSuffixType', v)}
          options={[
            { value: 'karma', label: 'Karma' },
            { value: 'yapim', label: 'Yapım Eki' },
            { value: 'cekim', label: 'Çekim Eki' },
          ]}
        />
        <CompactCounter
          label="Kelime Sayısı"
          value={Number(options.itemCount || 6)}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={10}
          icon="fa-list-ol"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Pedagojik Destekler">
        <ConfigToggleRow
          icon="fa-highlighter"
          label="Kök-Ek Görsel Ayrımı"
          description="Kök ve ekleri nokta ile belirginleştirir"
          checked={cp.showSyllableColoring !== false}
          onChange={(v) => setCustomParam(options, onChange, 'showSyllableColoring', v)}
        />
        <ConfigToggleRow
          icon="fa-align-left"
          label="Bağlam İçi Cümle Testi"
          description="Alt bölümde boşluk doldurma ekler"
          checked={cp.includeSentenceContext !== false}
          onChange={(v) => setCustomParam(options, onChange, 'includeSentenceContext', v)}
        />
      </ConfigSection>
    </div>
  );
};

export const ProsodyRhythmLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-music" label="Prozodi & Ritim Ayarları" accent>
      <CompactToggleGroup
        label="Vurgu Modu"
        selected={String(cp.stressMode || 'syllable')}
        onChange={(v) => setCustomParam(options, onChange, 'stressMode', v)}
        options={[
          { value: 'syllable', label: 'Hece Vurgusu' },
          { value: 'word', label: 'Kelime Vurgusu' },
        ]}
      />
      <CompactToggleGroup
        label="Durak Yoğunluğu"
        selected={String(cp.pauseDensity || 'medium')}
        onChange={(v) => setCustomParam(options, onChange, 'pauseDensity', v)}
        options={[
          { value: 'low', label: 'Az' },
          { value: 'medium', label: 'Orta' },
          { value: 'high', label: 'Yoğun' },
        ]}
      />
    </ConfigSection>
  );
};

export const PhonemeContrastStudioConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-ear-listen" label="Ses Çifti & Yoğunluk" accent>
      <CompactToggleGroup
        label="Hedef Harf Çifti"
        selected={String(cp.targetPair || 'b-d')}
        onChange={(v) => setCustomParam(options, onChange, 'targetPair', v)}
        options={[
          { value: 'b-d', label: 'b / d' },
          { value: 'm-n', label: 'm / n' },
          { value: 'f-v', label: 'f / v' },
          { value: 's-z', label: 's / z' },
        ]}
      />
      <CompactCounter
        label="Minimal Çift Sayısı"
        value={Number(options.itemCount || 6)}
        onChange={(v) => onChange('itemCount', v)}
        min={4}
        max={8}
        icon="fa-list-ol"
      />
    </ConfigSection>
  );
};

export const InferenceDetectiveConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-magnifying-glass" label="Vaka & Format Ayarları" accent>
        <CompactCounter
          label="Vaka Sayısı"
          value={Number(options.itemCount || 3)}
          onChange={(v) => onChange('itemCount', v)}
          min={2}
          max={4}
          icon="fa-folder-open"
        />
        <CompactToggleGroup
          label="Yanıt Formatı"
          selected={String(cp.responseFormat || 'table')}
          onChange={(v) => setCustomParam(options, onChange, 'responseFormat', v)}
          options={[
            { value: 'table', label: 'Dedektif Tablosu' },
            { value: 'hybrid', label: 'Tablo + Doğrulama' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="İpucu Desteği">
        <ConfigToggleRow
          icon="fa-lightbulb"
          label="Metindeki İpucunu Göster"
          description="Kapalıyken öğrenci ipucunu kendisi yazar"
          checked={cp.clueHighlight !== false}
          onChange={(v) => setCustomParam(options, onChange, 'clueHighlight', v)}
        />
      </ConfigSection>
    </div>
  );
};

export const PerspectiveSwitcherConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-people-arrows" label="Karakter & Empati Ayarları" accent>
        <CompactToggleGroup
          label="Karakter Sayısı"
          selected={String(cp.characterCount || '3')}
          onChange={(v) => setCustomParam(options, onChange, 'characterCount', Number(v))}
          options={[
            { value: '2', label: '2 Karakter' },
            { value: '3', label: '3 Karakter' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Yazma Destekleri">
        <ConfigToggleRow
          icon="fa-book-open"
          label="Kelime Bankası"
          description="Alt bölümde yardımcı eylem/duygu kelimeleri"
          checked={cp.showWordBank !== false}
          onChange={(v) => setCustomParam(options, onChange, 'showWordBank', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Duygu Durumu Sütunu"
          description="Karakter başına duygu seçimi ekler"
          checked={Boolean(cp.includeEmotionTag)}
          onChange={(v) => setCustomParam(options, onChange, 'includeEmotionTag', v)}
        />
      </ConfigSection>
    </div>
  );
};

export const NumberLineJumperConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-ruler-horizontal" label="Sayı Doğrusu Aralığı" accent>
      <CompactToggleGroup
        label="Sayı Aralığı"
        selected={String(cp.range || '0-100')}
        onChange={(v) => setCustomParam(options, onChange, 'range', v)}
        options={[
          { value: '0-20', label: '0–20' },
          { value: '0-100', label: '0–100' },
          { value: '0-1000', label: '0–1000' },
        ]}
      />
      <CompactCounter
        label="Zıplama Sorusu"
        value={Number(options.itemCount || 5)}
        onChange={(v) => onChange('itemCount', v)}
        min={3}
        max={8}
        icon="fa-arrows-left-right"
      />
    </ConfigSection>
  );
};

export const BudgetPlannerLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-wallet" label="Bütçe & İndirim" accent>
        <CompactToggleGroup
          label="Hedef Bütçe"
          selected={String(cp.budgetLimit || '100')}
          onChange={(v) => setCustomParam(options, onChange, 'budgetLimit', Number(v))}
          options={[
            { value: '50', label: '50 TL' },
            { value: '100', label: '100 TL' },
            { value: '200', label: '200 TL' },
          ]}
        />
        <CompactToggleGroup
          label="İndirim Oranı"
          selected={String(cp.discountRate || '0')}
          onChange={(v) => setCustomParam(options, onChange, 'discountRate', Number(v))}
          options={[
            { value: '0', label: 'Yok' },
            { value: '10', label: '%10' },
            { value: '25', label: '%25' },
          ]}
        />
      </ConfigSection>
      <ConfigSection icon="fa-store" label="Mağaza Teması">
        <CompactToggleGroup
          label="Katalog"
          selected={String(cp.theme || 'stationery')}
          onChange={(v) => setCustomParam(options, onChange, 'theme', v)}
          options={[
            { value: 'stationery', label: 'Kırtasiye' },
            { value: 'grocery', label: 'Market' },
            { value: 'bookfair', label: 'Kitap Fuarı' },
          ]}
        />
      </ConfigSection>
    </div>
  );
};

export const DualTaskMemoryConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-brain" label="Çalışma Belleği & Görev Tipi" accent>
      <CompactToggleGroup
        label="Görev Türü"
        selected={String(cp.taskType || 'math-symbol')}
        onChange={(v) => setCustomParam(options, onChange, 'taskType', v)}
        options={[
          { value: 'math-symbol', label: 'İşlem + Sembol' },
          { value: 'word-color', label: 'Soru + Renk' },
        ]}
      />
      <CompactCounter
        label="Hatırlanacak Öğe"
        value={Number(options.itemCount || 4)}
        onChange={(v) => onChange('itemCount', v)}
        min={3}
        max={8}
        icon="fa-shapes"
      />
    </ConfigSection>
  );
};

export const ExecutivePlannerLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-list-check" label="Rutin & Hata Senaryosu" accent>
        <CompactToggleGroup
          label="Senaryo"
          selected={String(cp.scenario || 'morning_routine')}
          onChange={(v) => setCustomParam(options, onChange, 'scenario', v)}
          options={[
            { value: 'morning_routine', label: 'Sabah Rutini' },
            { value: 'school_bag', label: 'Çanta Hazırlama' },
            { value: 'science_experiment', label: 'Deney' },
          ]}
        />
        <CompactToggleGroup
          label="Hata Sayısı"
          selected={String(cp.errorCount || '1')}
          onChange={(v) => setCustomParam(options, onChange, 'errorCount', Number(v))}
          options={[
            { value: '1', label: '1 Hata' },
            { value: '2', label: '2 Hata' },
          ]}
        />
      </ConfigSection>
    </div>
  );
};

export const MentalRotationBlocksConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-cubes" label="Döndürme Açısı & Soru Sayısı" accent>
        <CompactToggleGroup
          label="Döndürme Açısı"
          selected={String(cp.rotationAngle || 'mixed')}
          onChange={(v) => setCustomParam(options, onChange, 'rotationAngle', v)}
          options={[
            { value: 'mixed', label: 'Karma' },
            { value: '90', label: '90°' },
            { value: '180', label: '180°' },
            { value: '270', label: '270°' },
          ]}
        />
        <CompactCounter
          label="Blok Sorusu"
          value={Number(options.itemCount || 6)}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={8}
          icon="fa-rotate"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Görsel Çeldirici">
        <ConfigToggleRow
          icon="fa-clone"
          label="Ayna Yansıması Tuzağı"
          description="Seçeneklere ayna yansıması çeldiricisi ekler"
          checked={cp.includeMirrorTrap !== false}
          onChange={(v) => setCustomParam(options, onChange, 'includeMirrorTrap', v)}
        />
      </ConfigSection>
    </div>
  );
};

export const CoordinatePathfinderConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-compass" label="Koordinat Izgarası & Mod" accent>
      <CompactToggleGroup
        label="Çalışma Modu"
        selected={String(cp.mode || 'follow-code')}
        onChange={(v) => setCustomParam(options, onChange, 'mode', v)}
        options={[
          { value: 'follow-code', label: 'Rota İzle' },
          { value: 'write-code', label: 'Rota Yaz' },
        ]}
      />
      <CompactToggleGroup
        label="Izgara Boyutu"
        selected={String(cp.gridSize || '6')}
        onChange={(v) => setCustomParam(options, onChange, 'gridSize', Number(v))}
        options={[
          { value: '6', label: '6 × 6' },
          { value: '8', label: '8 × 8' },
        ]}
      />
    </ConfigSection>
  );
};

export const VisualEquationScaleConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
      <ConfigSection icon="fa-scale-balanced" label="Terazi & Denklem Ayarları" accent>
        <CompactToggleGroup
          label="Maksimum Ağırlık"
          selected={String(cp.maxWeight || '20')}
          onChange={(v) => setCustomParam(options, onChange, 'maxWeight', Number(v))}
          options={[
            { value: '10', label: '10' },
            { value: '20', label: '20' },
            { value: '50', label: '50' },
          ]}
        />
        <CompactCounter
          label="Terazi Sorusu"
          value={Number(options.itemCount || 6)}
          onChange={(v) => onChange('itemCount', v)}
          min={4}
          max={8}
          icon="fa-equals"
        />
      </ConfigSection>
      <ConfigSection icon="fa-sliders" label="Ek Düşünme">
        <ConfigToggleRow
          icon="fa-greater-than"
          label="Eşitsizlik (<, >) Sorusu Ekle"
          description="Son soruyu eşitsizlik muhakemesine çevirir"
          checked={Boolean(cp.includeInequality)}
          onChange={(v) => setCustomParam(options, onChange, 'includeInequality', v)}
        />
      </ConfigSection>
    </div>
  );
};

export const LogicalDeductionMatrixConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-table-cells" label="Mantık Matrisi Boyutu" accent>
      <CompactToggleGroup
        label="Matris"
        selected={String(cp.matrixSize || '3x3')}
        onChange={(v) => setCustomParam(options, onChange, 'matrixSize', v)}
        options={[
          { value: '3x3', label: '3 × 3' },
          { value: '4x4', label: '4 × 4' },
        ]}
      />
    </ConfigSection>
  );
};
