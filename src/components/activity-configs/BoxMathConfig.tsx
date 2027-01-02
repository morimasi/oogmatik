// BoxMathConfig: Premium configuration for math box activities
import React from 'react';
import { GeneratorOptions } from '../../types';

interface Props {
  options: GeneratorOptions;
  onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const BoxMathConfig: React.FC<Props> = ({ options, onChange }) => {
  const opts = options as Record<string, unknown>;
  const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
  const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
  const nested = (opts.boxMath && typeof opts.boxMath === 'object' ? opts.boxMath : {}) as Record<string, unknown>;
  const read = <T,>(key: string, fallback: T): T => {
    for (const source of [cp, opts, legacy, nested]) {
      const value = source[key];
      if (value !== undefined && value !== null && value !== '') return value as T;
    }
    return fallback;
  };
  const setParam = (key: keyof GeneratorOptions, value: unknown) => {
    onChange('customParams', { ...cp, [key]: value });
    onChange(key, value);
  };
  const variant = String(read('variant', 'reverse'));
  const itemCount = Number(read('itemCount', 12));
  const difficulty = String(read('difficulty', 'Orta'));
  const fontSizePreference = String(read('fontSizePreference', 'medium'));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Mod Seçimi */}
        <div className="space-y-3">
          <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">
            Çalışma Türü
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                id: 'reverse',
                label: 'Ters İşlem',
                icon: 'fa-rotate-left',
                desc: '□ değerini bul',
              },
              {
                id: 'substitution',
                label: 'Yerine Koyma',
                icon: 'fa-box-open',
                desc: 'Sayıyı yerine koy',
              },
              {
                id: 'simplification',
                label: 'Kutu Birleştirme',
                icon: 'fa-layer-group',
                desc: 'İfadeyi sadeleştir',
              },
            ].map((v) => (
              <button
                key={v.id}
                onClick={() => setParam('variant', v.id)}
                className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${variant === v.id ? 'border-[var(--accent-color)] bg-[var(--accent-muted)] text-[var(--accent-color)] shadow-sm' : 'border-[var(--border-color)] bg-[var(--bg-paper)] text-[var(--text-muted)] hover:border-[var(--border-color)]'}`}
              >
                <i className={`fa-solid ${v.icon} text-lg`}></i>
                <div className="text-center">
                  <p className="text-[10px] font-black uppercase leading-none">{v.label}</p>
                  <p className="text-[8px] font-bold opacity-60 mt-1">{v.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Soru Sayısı */}
        <div className="space-y-3">
          <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">
            Soru Kapasitesi
          </label>
          <div className="bg-[var(--bg-paper)] p-4 rounded-2xl border border-[var(--border-color)] shadow-sm">
            <input
              type="range"
              min="6"
              max="24"
              step="2"
              value={itemCount}
              onChange={(e) => setParam('itemCount', parseInt(e.target.value))}
              className="w-full h-2 bg-[var(--surface-elevated)] rounded-lg appearance-none cursor-pointer accent-[var(--accent-color)]"
            />
            <div className="flex justify-between mt-2">
              <span className="text-[10px] font-black text-[var(--text-secondary)]">6</span>
              <span className="text-xs font-black text-[var(--accent-color)] bg-[var(--accent-muted)] px-2 py-0.5 rounded-lg">
                {itemCount}
              </span>
              <span className="text-[10px] font-black text-[var(--text-secondary)]">24</span>
            </div>
          </div>
        </div>
      </div>

      {/* Zorluk ve Sayı Aralığı */}
      <div className="p-4 bg-[var(--bg-secondary)] rounded-[2rem] border border-[var(--border-color)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[var(--accent-color)] text-[var(--text-primary)] flex items-center justify-center text-xs shadow-lg">
            <i className="fa-solid fa-gauge-high"></i>
          </div>
          <div>
            <h4 className="text-xs font-black text-[var(--text-muted)] uppercase">Bilişsel Seviye</h4>
            <p className="text-[9px] font-bold text-[var(--text-muted)] leading-none">
              İşlem karmaşıklığını belirle
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {['Başlangıç', 'Orta', 'Zor', 'Uzman'].map((d) => (
            <button
              key={d}
              onClick={() => setParam('difficulty', d)}
              className={`py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border-2 transition-all ${difficulty === d ? 'border-[var(--border-color)] bg-[var(--bg-inset)] text-[var(--text-primary)] shadow-md' : 'border-white bg-[var(--bg-paper)] text-[var(--text-muted)] hover:border-[var(--border-color)]'}`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {/* Punto Ayarı */}
      <div className="p-4 bg-[var(--bg-secondary)] rounded-[2rem] border border-[var(--border-color)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-violet-500 text-[var(--text-primary)] flex items-center justify-center text-xs shadow-lg">
            <i className="fa-solid fa-text-height"></i>
          </div>
          <div>
            <h4 className="text-xs font-black text-[var(--text-muted)] uppercase">Punto (Yazı Boyutu)</h4>
            <p className="text-[9px] font-bold text-[var(--text-muted)] leading-none">
              Kutu ve ifade büyüklüğünü ayarla
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'small',  label: 'Küçük', icon: 'fa-font',       desc: 'Kompakt' },
            { id: 'medium', label: 'Orta',  icon: 'fa-font',       desc: 'Standart' },
            { id: 'large',  label: 'Büyük', icon: 'fa-font',       desc: 'Geniş Kutu' },
          ].map((v) => (
            <button
              key={v.id}
              onClick={() => setParam('fontSizePreference', v.id)}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 transition-all ${fontSizePreference === v.id ? 'border-violet-500 bg-violet-50 text-violet-600 shadow-sm' : 'border-[var(--border-color)] bg-[var(--bg-paper)] text-[var(--text-muted)] hover:border-[var(--border-color)]'}`}
            >
              <i className={`fa-solid ${v.icon} ${v.id === 'small' ? 'text-sm' : v.id === 'large' ? 'text-xl' : 'text-base'}`}></i>
              <div className="text-center">
                <p className="text-[10px] font-black uppercase leading-none">{v.label}</p>
                <p className="text-[8px] font-bold opacity-60 mt-0.5">{v.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
