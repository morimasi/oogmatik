import React from 'react';
import { GeneratorOptions } from '../../types';
import { ConfigSection, ConfigToggleRow } from './SharedConfigComponents';

interface ConfigProps {
  options: GeneratorOptions;
  settings?: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

const variantMeta = {
  'analog-to-digital': {
    label: 'Analog → Dijital',
    icon: 'fa-clock',
    desc: 'Saat görseline bak, dijital yaz',
    subs: [
      { v: 'standard', l: 'Standart (Tüm Kollar)' },
      { v: 'no-minute', l: 'Sadece Akrep (Zor)' },
      { v: 'no-hour', l: 'Sadece Yelkovan (Zor)' },
    ],
  },
  'digital-to-analog': {
    label: 'Dijital → Çizim',
    icon: 'fa-pen',
    desc: 'Dijital saate bak, akrep/yelkovan çiz',
    subs: [
      { v: 'full', l: 'Tam Kadran' },
      { v: 'numbers-only', l: 'Sadece Rakamlar' },
      { v: 'blank', l: 'Boş Kadran (Zor)' },
    ],
  },
  'verbal-match': {
    label: 'Sözel Eşleştirme',
    icon: 'fa-font',
    desc: 'Sözel ifadeyi doğru saatle eşleştir',
    subs: [
      { v: '4-options', l: '4 Seçenekli' },
      { v: '6-options', l: '6 Seçenekli (Zor)' },
    ],
  },
} as const;

type VariantKey = keyof typeof variantMeta;

export const ClockReadingConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;

  // Öncelik: customParams > options (üst düzey) > customSettings
  const pick = (key: string): unknown => {
    for (const source of [cp, opts, legacy]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value;
    }
    return undefined;
  };
  const read = (key: string, fallback: string): string => {
    const value = pick(key);
    return typeof value === 'string' && value.length > 0 ? value : fallback;
  };
  const readBool = (key: string, fallback: boolean): boolean => {
    const value = pick(key);
    return typeof value === 'boolean' ? value : fallback;
  };
  const rawItemCount = Number(pick('itemCount'));
  const itemCount = Number.isFinite(rawItemCount) && rawItemCount > 0 ? rawItemCount : 12;

  const variantRaw = read('variant', 'analog-to-digital');
  const variant: VariantKey = (Object.keys(variantMeta) as VariantKey[]).includes(variantRaw as VariantKey)
    ? (variantRaw as VariantKey)
    : 'analog-to-digital';
  const subVariant = read('subVariant', variantMeta[variant].subs[0].v);
  const mixedMode = readBool('mixedMode', false);
  const includeElapsed = readBool('includeElapsed', false);
  const includeRoutine = readBool('includeRoutine', false);
  const precision = read('precision', '15-min');

  const setParam = (key: string, value: unknown) => {
    onChange('customParams', { ...cp, [key]: value });
    onChange(key as keyof GeneratorOptions, value);
  };
  const setVariant = (key: VariantKey, subVariantValue: string) => {
    // Tek customParams yazımı: iki ayrı setParam çağrısı ilk güncellemeyi eziyordu.
    onChange('customParams', { ...cp, variant: key, subVariant: subVariantValue });
    onChange('variant', key);
    onChange('subVariant', subVariantValue);
  };

  return (
    <div className="space-y-4 font-lexend">
      {/* Çalışma Tipi */}
      <div className="p-5 bg-gradient-to-br from-amber-50 to-orange-50/50 dark:from-amber-900/10 dark:to-amber-800/5 rounded-[2rem] border border-amber-200/70 dark:border-amber-700/30 shadow-sm">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-amber-200/50 dark:border-amber-700/30">
          <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center">
            <i className="fa-solid fa-gear text-white text-xs" />
          </div>
          <span className="text-[9px] font-black text-amber-700 dark:text-amber-400 uppercase tracking-widest">
            Çalışma Tipi
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(Object.entries(variantMeta) as [VariantKey, (typeof variantMeta)[VariantKey]][]).map(([key, meta]) => {
            const isActive = variant === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setVariant(key, meta.subs[0].v)}
                className={`relative flex flex-col items-center gap-1.5 p-3 rounded-xl text-xs font-bold border-2 transition-all ${
                  isActive
                    ? 'border-amber-500 bg-amber-100/80 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 shadow-md'
                    : 'border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-muted)] hover:border-amber-300'
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isActive ? 'bg-amber-500 text-white' : 'bg-[var(--bg-secondary)] text-[var(--text-muted)]'}`}>
                  <i className={`fa-solid ${meta.icon} text-sm`} />
                </div>
                <span className="text-[9px] font-black leading-tight text-center">{meta.label}</span>
                <span className="text-[7px] font-medium text-[var(--text-muted)] text-center leading-tight">{meta.desc}</span>
                {isActive && (
                  <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center shadow-sm">
                    <i className="fa-solid fa-check text-white text-[6px]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Alt seçenek */}
        <div className="mt-3 p-3 bg-[var(--bg-secondary)] rounded-xl border border-amber-200/50 dark:border-amber-700/30">
          <span className="text-[8px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider block mb-2">
            Alt Seçenek
          </span>
          <div className="flex gap-1.5">
            {variantMeta[variant].subs.map((sub) => (
              <button
                key={sub.v}
                type="button"
                onClick={() => setParam('subVariant', sub.v)}
                className={`flex-1 py-1.5 rounded-lg text-[8px] font-bold border transition-all ${
                  subVariant === sub.v
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                    : 'bg-[var(--bg-paper)] text-[var(--text-muted)] border-[var(--border-color)]'
                }`}
              >
                {sub.l}
              </button>
            ))}
          </div>
        </div>

        {/* Bonus özellikler */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {[
            { k: 'includeElapsed', l: '⏱ Zaman Farkı', d: 'Geçen süre problemleri', state: includeElapsed },
            { k: 'includeRoutine', l: '📅 Günlük Rutin', d: 'Zaman çizelgesi', state: includeRoutine },
            { k: 'mixedMode', l: '🔀 Karışık', d: 'Tüm tipler karışık', state: mixedMode },
          ].map((item) => (
            <button
              key={item.k}
              type="button"
              onClick={() => setParam(item.k, !item.state)}
              className={`p-2 rounded-xl text-[8px] font-bold border transition-all text-center ${
                item.state
                  ? 'bg-amber-500/10 border-amber-400 text-amber-700 dark:text-amber-300'
                  : 'bg-[var(--bg-paper)] border-[var(--border-color)] text-[var(--text-muted)]'
              }`}
            >
              <span className="block">{item.l}</span>
              <span className="text-[6px] font-medium text-[var(--text-muted)] block">{item.d}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Hassasiyet */}
      <div className="p-4 bg-[var(--accent-muted)] rounded-[2rem] border border-[var(--border-color)]">
        <label className="text-[10px] font-black text-[var(--accent-color)] uppercase mb-3 block text-center">Hassasiyet (Zorluk)</label>
        <div className="grid grid-cols-4 gap-2">
          {[
            { v: 'hour', l: 'Tam Saat' },
            { v: '30-min', l: '30 Dakika' },
            { v: '15-min', l: '15 Dakika' },
            { v: '5-min', l: '5 Dakika' },
            { v: '1-min', l: '1 Dakika' },
          ].map((t) => (
            <button
              key={t.v}
              type="button"
              onClick={() => setParam('precision', t.v)}
              className={`w-full py-2 rounded-xl text-[10px] font-black border transition-all ${
                precision === t.v
                  ? 'bg-[var(--accent-color)] text-white border-[var(--accent-color)] shadow-sm'
                  : 'bg-[var(--bg-paper)] text-[var(--text-muted)] border-[var(--border-color)]'
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>
      </div>

      {/* Saat Sayısı */}
      <div className="p-4 bg-[var(--accent-muted)] rounded-[2rem] border border-[var(--border-color)]">
        <label className="text-[10px] font-black text-[var(--accent-color)] uppercase mb-3 block text-center">Saat Sayısı</label>
        <div className="flex gap-2">
          {[8, 12, 16].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => setParam('itemCount', count)}
              className={`flex-1 py-2 rounded-xl text-xs font-black border transition-all ${
                itemCount === count
                  ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                  : 'bg-[var(--bg-paper)] text-[var(--text-muted)] border-[var(--border-color)]'
              }`}
            >
              {count}
            </button>
          ))}
        </div>
      </div>

      {/* Kadran Detayları & Değerlendirme */}
      <ConfigSection icon="fa-clock-rotate-left" label="Kadran Detayları">
        <ConfigToggleRow
          icon="fa-hashtag"
          label="Rakamları Göster"
          checked={readBool('showNumbers', true)}
          onChange={(v) => setParam('showNumbers', v)}
        />
        <ConfigToggleRow
          icon="fa-ruler"
          label="Dakika Çizgileri"
          checked={readBool('showTicks', true)}
          onChange={(v) => setParam('showTicks', v)}
        />
        <ConfigToggleRow
          icon="fa-clock"
          label="24 Saat Formatı"
          description="Dijital ve cevap anahtarı gösterimini 24 saat biçiminde yazar"
          checked={readBool('is24Hour', false)}
          onChange={(v) => setParam('is24Hour', v)}
        />
      </ConfigSection>

      <ConfigSection icon="fa-sliders" label="Değerlendirme">
        <ConfigToggleRow
          icon="fa-key"
          label="Cevap Anahtarı"
          description="Her saatin doğru zamanını sayfa sonunda listeler"
          checked={readBool('showAnswerKey', false)}
          onChange={(v) => setParam('showAnswerKey', v)}
        />
        <ConfigToggleRow
          icon="fa-face-smile"
          label="Öz Değerlendirme"
          checked={readBool('includeSelfEval', true)}
          onChange={(v) => setParam('includeSelfEval', v)}
        />
      </ConfigSection>
    </div>
  );
};

export default ClockReadingConfig;
