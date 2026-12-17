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
    <div className="space-y-4">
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
    </div>
  );
};

export const PhonemeContrastStudioConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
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
    </div>
  );
};

export const InferenceDetectiveConfig: React.FC<ConfigProps> = ({ options, onChange }) => (
  <ConfigSection icon="fa-magnifying-glass" label="Vaka & Çıkarım Ayarları" accent>
    <CompactCounter
      label="Vaka Sayısı"
      value={Number(options.itemCount || 3)}
      onChange={(v) => onChange('itemCount', v)}
      min={2}
      max={4}
      icon="fa-folder-open"
    />
  </ConfigSection>
);

export const PerspectiveSwitcherConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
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
  );
};

export const NumberLineJumperConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <div className="space-y-4">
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
    </div>
  );
};

export const BudgetPlannerLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-wallet" label="Bütçe Limiti" accent>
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
    </ConfigSection>
  );
};

export const DualTaskMemoryConfig: React.FC<ConfigProps> = ({ options, onChange }) => (
  <ConfigSection icon="fa-brain" label="Çalışma Belleği Yükü" accent>
    <CompactCounter
      label="Hatırlanacak Sembol"
      value={Number(options.itemCount || 4)}
      onChange={(v) => onChange('itemCount', v)}
      min={3}
      max={8}
      icon="fa-shapes"
    />
  </ConfigSection>
);

export const ExecutivePlannerLabConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-list-check" label="Rutin & Hata Senaryosu" accent>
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
  );
};

export const MentalRotationBlocksConfig: React.FC<ConfigProps> = ({ options, onChange }) => (
  <ConfigSection icon="fa-cubes" label="Döndürme Soru Sayısı" accent>
    <CompactCounter
      label="Blok Sorusu"
      value={Number(options.itemCount || 6)}
      onChange={(v) => onChange('itemCount', v)}
      min={4}
      max={8}
      icon="fa-rotate"
    />
  </ConfigSection>
);

export const CoordinatePathfinderConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const cp = options.customParams || {};
  return (
    <ConfigSection icon="fa-compass" label="Koordinat Izgarası" accent>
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

export const VisualEquationScaleConfig: React.FC<ConfigProps> = ({ options, onChange }) => (
  <ConfigSection icon="fa-scale-balanced" label="Terazi & Denklem Sayısı" accent>
    <CompactCounter
      label="Terazi Sorusu"
      value={Number(options.itemCount || 6)}
      onChange={(v) => onChange('itemCount', v)}
      min={4}
      max={8}
      icon="fa-equals"
    />
  </ConfigSection>
);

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
