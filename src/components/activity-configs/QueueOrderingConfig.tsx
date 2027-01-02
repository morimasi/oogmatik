import React from 'react';
import { GeneratorOptions } from '../../types';

interface ConfigProps {
    options: GeneratorOptions;
    onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const QueueOrderingConfig = ({ options, onChange }: ConfigProps) => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
    const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
    const o = (opts.queueOrdering && typeof opts.queueOrdering === 'object' ? opts.queueOrdering : {}) as Record<string, unknown>;
    // Öncelik: customParams > options (üst düzey) > customSettings > nested (queueOrdering)
    const pick = <T,>(key: string, fallback: T): T => {
        for (const source of [cp, opts, legacy, o]) {
            const value = source[key];
            if (value !== undefined && value !== null && value !== '') return value as T;
        }
        return fallback;
    };

    const update = (key: string, val: unknown) => {
        onChange('queueOrdering', { ...o, [key]: val });
        onChange('customParams', { ...cp, [key]: val });
        onChange(key as keyof GeneratorOptions, val);
    };

    const problemCount = Number(pick('problemCount', 6));
    const showVisualClues = pick<boolean>('showVisualClues', true) !== false;
    const showScenario = pick<boolean>('showScenario', true) !== false;
    const showPositionNumbers = pick<boolean>('showPositionNumbers', true) !== false;
    const maxQueueSize = Number(pick('maxQueueSize', 10));
    const theme = String(pick('theme', 'indigo'));
    const locationType = String(pick('locationType', 'school'));
    const difficulty = String(pick('difficulty', 'medium'));

    return (
        <div className="space-y-4 animate-in fade-in duration-300">
            <div className="p-4 bg-[var(--accent-muted)] dark:bg-[var(--accent-muted)] rounded-[2rem] border border-[var(--border-color)] dark:border-[var(--accent-color)]">
                <h4 className="text-xs font-black text-[var(--accent-color)] dark:text-[var(--accent-color)] uppercase tracking-widest mb-3">
                    <i className="fa-solid fa-users-line mr-1 text-[var(--accent-color)]"></i> Sıralama Becerisi Ayarları
                </h4>

                <div className="grid grid-cols-2 gap-3">
                    {/* Mekan Seçimi */}
                    <div>
                        <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
                            Senaryo Mekanı
                        </label>
                        <select
                            value={locationType}
                            onChange={(e) => update('locationType', e.target.value)}
                            className="w-full bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-[var(--accent-color)] border-[var(--border-color)] rounded-xl p-2 text-xs font-bold text-[var(--text-muted)] text-[var(--text-primary)] focus:ring-2 focus:ring-[var(--accent-color)]"
                        >
                            <option value="school">Okul / Kantin / Yemekhane</option>
                            <option value="bus">Otobüs Durağı / Turnike</option>
                            <option value="market">Market / Fırın / Kasalar</option>
                            <option value="amusement">Lunapark / Tren / Gişe</option>
                        </select>
                    </div>

                    {/* Zorluk */}
                    <div>
                        <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
                            Zorluk Seviyesi
                        </label>
                        <select
                            value={difficulty}
                            onChange={(e) => update('difficulty', e.target.value)}
                            className="w-full bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-[var(--accent-color)] border-[var(--border-color)] rounded-xl p-2 text-xs font-bold text-[var(--text-muted)] text-[var(--text-primary)] focus:ring-2 focus:ring-[var(--accent-color)]"
                        >
                            <option value="easy">Kolay (Hemen önü/arkası)</option>
                            <option value="medium">Orta (Sondan sıra / Ortada olma)</option>
                            <option value="hard">Zor (Çoklu yön ipucu zinciri)</option>
                        </select>
                    </div>
                </div>

                {/* Soru Sayısı Slider */}
                <div className="mt-4">
                    <div className="flex justify-between items-center text-[10px] font-bold text-[var(--text-muted)] uppercase mb-1">
                        <span>A4 Soru Miktarı</span>
                        <span className="text-[var(--accent-color)] font-black">{problemCount} Soru</span>
                    </div>
                    <input
                        type="range"
                        min={2}
                        max={8}
                        step={2}
                        value={problemCount}
                        onChange={(e) => update('problemCount', parseInt(e.target.value))}
                        className="w-full accent-[var(--accent-color)] h-1.5 bg-[var(--surface-elevated)] rounded-lg cursor-pointer"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4">
                    <div>
                        <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
                            Maksimum Kuyruk Kişi Sayısı
                        </label>
                        <select
                            value={maxQueueSize}
                            onChange={(e) => update('maxQueueSize', Number(e.target.value))}
                            className="w-full bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-2 text-xs font-bold text-[var(--text-primary)] focus:ring-2 focus:ring-[var(--accent-color)]"
                        >
                            <option value={6}>6 Kişi</option>
                            <option value={8}>8 Kişi</option>
                            <option value={10}>10 Kişi</option>
                            <option value={12}>12 Kişi</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest mb-1">
                            Kart Teması
                        </label>
                        <select
                            value={theme}
                            onChange={(e) => update('theme', e.target.value)}
                            className="w-full bg-[var(--bg-paper)] border border-[var(--border-color)] rounded-xl p-2 text-xs font-bold text-[var(--text-primary)] focus:ring-2 focus:ring-[var(--accent-color)]"
                        >
                            <option value="indigo">İndigo</option>
                            <option value="blue">Mavi</option>
                            <option value="emerald">Zümrüt</option>
                            <option value="amber">Amber</option>
                            <option value="rose">Gül</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* İpuçları & Görsel Karakter Ayarları */}
            <div className="space-y-2">
                <div
                    className="flex items-center justify-between p-3 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-color)] cursor-pointer"
                    onClick={() => update('showVisualClues', !showVisualClues)}
                >
                    <div className="flex flex-col">
                        <span className="text-xs font-bold text-[var(--text-primary)]">Görsel Kuyruk Treni Şeması</span>
                        <span className="text-[9px] text-[var(--text-muted)]">Kişileri A4 kartı üstünde şematik çiz</span>
                    </div>
                    <div className={`w-10 h-5 rounded-full relative transition-colors ${showVisualClues ? 'bg-[var(--accent-color)]' : 'bg-[var(--surface-elevated)]'}`}>
                        <div className={`w-3.5 h-3.5 bg-[var(--bg-paper)] rounded-full absolute top-0.75 transition-transform ${showVisualClues ? 'left-5.5' : 'left-0.75'}`} />
                    </div>
                </div>

                <div
                    className="flex items-center justify-between p-3 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-color)] cursor-pointer"
                    onClick={() => update('showPositionNumbers', !showPositionNumbers)}
                >
                    <div className="flex flex-col">
                        <span className="text-xs font-bold text-[var(--text-primary)]">Sıra Numaralarını Göster</span>
                        <span className="text-[9px] text-[var(--text-muted)]">Kuyruk şemasında 1, 2, 3… numaralarını ekle</span>
                    </div>
                    <div className={`w-10 h-5 rounded-full relative transition-colors ${showPositionNumbers ? 'bg-[var(--accent-color)]' : 'bg-[var(--surface-elevated)]'}`}>
                        <div className={`w-3.5 h-3.5 bg-[var(--bg-paper)] rounded-full absolute top-0.75 transition-transform ${showPositionNumbers ? 'left-5.5' : 'left-0.75'}`} />
                    </div>
                </div>

                <div
                    className="flex items-center justify-between p-3 bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-color)] cursor-pointer"
                    onClick={() => update('showScenario', !showScenario)}
                >
                    <div className="flex flex-col">
                        <span className="text-xs font-bold text-[var(--text-primary)]">Senaryo Hikayesini Göster</span>
                        <span className="text-[9px] text-[var(--text-muted)]">Soru metninin üstünde kısa hikaye paragrafı göster</span>
                    </div>
                    <div className={`w-10 h-5 rounded-full relative transition-colors ${showScenario ? 'bg-[var(--accent-color)]' : 'bg-[var(--surface-elevated)]'}`}>
                        <div className={`w-3.5 h-3.5 bg-[var(--bg-paper)] rounded-full absolute top-0.75 transition-transform ${showScenario ? 'left-5.5' : 'left-0.75'}`} />
                    </div>
                </div>
            </div>
        </div>
    );
};
