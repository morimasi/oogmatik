import React from 'react';
import { GeneratorOptions } from '../../types';
import { CompactToggleGroup, ConfigToggleRow } from './SharedConfigComponents';

interface ConfigProps {
    options: GeneratorOptions;
    onChange: (key: keyof GeneratorOptions, value: unknown) => void;
}

export const FinancialMarketConfig: React.FC<ConfigProps> = ({ options, onChange }) => {
    const opts = options as Record<string, unknown>;
    const cp = {
        ...((options.customSettings || {}) as Record<string, unknown>),
        ...((options.customParams || {}) as Record<string, unknown>),
    };
    const read = (key: string, fallback: unknown) => {
        if (cp[key] !== undefined && cp[key] !== null && cp[key] !== '') return cp[key];
        if (opts[key] !== undefined && opts[key] !== null && opts[key] !== '') return opts[key];
        return fallback;
    };
    // Öncelik customParams > üst düzey olduğundan iki yere birlikte yazılır.
    const setParam = (key: string, value: unknown) => {
        onChange('customParams', { ...cp, [key]: value });
        onChange(key as keyof GeneratorOptions, value);
    };

    const marketTheme = String(read('marketTheme', 'grocery'));
    const taskCount = Number(read('taskCount', 4));
    const currency = String(read('currency', 'TRY'));
    const useCents = Boolean(read('useCents', false));
    const budgetLimit = Number(read('budgetLimit', 100));
    const enableDiscounts = Boolean(read('enableDiscounts', false));
    const difficulty = String(read('difficulty', 'Orta'));

    return (
        <div className="space-y-4 animate-in fade-in duration-300">
            <div className="p-4 bg-lime-50/50 dark:bg-lime-900/10 rounded-[2rem] border border-lime-100 dark:border-lime-800/30">
                <div className="flex justify-between items-center mb-2">
                    <h4 className="text-xs font-black text-lime-800 uppercase tracking-widest"><i className="fa-solid fa-coins mr-1"></i> Ekonomi & Market Ayarları</h4>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-3">
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase block">Market Konsepti</label>
                        <select
                            value={marketTheme}
                            onChange={e => setParam('marketTheme', e.target.value)}
                            className="w-full p-2 bg-[var(--bg-paper)] border border-lime-200 rounded-xl text-sm font-bold outline-none focus:border-lime-500"
                        >
                            <option value="grocery">Bereket Süpermarket</option>
                            <option value="stationery">Bilge Kırtasiye</option>
                            <option value="bakery">Tatlı Fırın & Pastane</option>
                            <option value="toy_store">Hayal Oyuncakçı</option>
                        </select>
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase block">A4 Görev Sayısı</label>
                        <select
                            value={taskCount}
                            onChange={e => setParam('taskCount', parseInt(e.target.value))}
                            className="w-full p-2 bg-[var(--bg-paper)] border border-lime-200 rounded-xl text-sm font-bold outline-none focus:border-lime-500"
                        >
                            <option value={2}>2 Alışveriş Fişi (Büyük)</option>
                            <option value={4}>4 Fiş (A4 Dengeli Dolgu)</option>
                            <option value={6}>6 Fiş (Kompakt Zengin Dolgu)</option>
                        </select>
                    </div>
                </div>

                <div className="mt-3">
                    <CompactToggleGroup
                        label="Zorluk"
                        selected={difficulty}
                        onChange={(v: string) => setParam('difficulty', v)}
                        options={[
                            { value: 'Kolay', label: 'Kolay' },
                            { value: 'Orta', label: 'Orta' },
                            { value: 'Zor', label: 'Zor' },
                        ]}
                    />
                </div>

                <div className="mt-3">
                    <CompactToggleGroup
                        label="Para Birimi (Sembol)"
                        selected={currency}
                        onChange={(v: string) => setParam('currency', v)}
                        options={[
                            { value: 'TRY', label: '₺ Türk Lirası' },
                            { value: 'USD', label: '$ Dolar' },
                            { value: 'EUR', label: '€ Euro' }
                        ]}
                    />
                </div>

                <div className="mt-4 flex items-center justify-between p-3 bg-[var(--bg-paper)] border border-lime-200 rounded-xl">
                    <div>
                        <label className="text-xs font-bold text-[var(--text-muted)] block">Kuruş / Cent Kullanımı</label>
                        <p className="text-[9px] text-[var(--text-muted)]">Ondalıklı alışveriş fiyatları (Örn: 15.50 ₺)</p>
                    </div>
                    <button
                        onClick={() => setParam('useCents', !useCents)}
                        className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${useCents ? 'bg-lime-500' : 'bg-[var(--surface-elevated)]'}`}
                    >
                        <div className={`w-4 h-4 rounded-full bg-[var(--bg-paper)] absolute top-1 transition-transform ${useCents ? 'left-7' : 'left-1'}`} />
                    </button>
                </div>
            </div>

            <div className="p-5 bg-[var(--bg-secondary)] rounded-[2.5rem] border border-[var(--border-color)] shadow-inner space-y-4">
                <div>
                    <div className="flex justify-between items-center text-[10px] font-bold text-[var(--text-muted)] uppercase">
                        <span>Maksimum Bütçe Sınırı</span>
                        <span className="text-lime-600 font-black">{budgetLimit} {currency === 'USD' ? '$' : currency === 'EUR' ? '€' : '₺'}</span>
                    </div>
                    <input
                        type="range" min={50} max={1000} step={50}
                        value={budgetLimit}
                        onChange={e => setParam('budgetLimit', parseInt(e.target.value))}
                        className="w-full h-1.5 bg-[var(--bg-secondary)] rounded-lg appearance-none cursor-pointer accent-lime-600 mt-2"
                    />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-color)]">
                    <div className="flex flex-col">
                        <label className="text-[10px] font-bold text-[var(--text-muted)] uppercase">İndirim & Kampanya Kuponları</label>
                        <span className="text-[9px] text-[var(--text-muted)]">Sepet tutarına özel indirim çıkarma becerisi</span>
                    </div>
                    <button
                        onClick={() => setParam('enableDiscounts', !enableDiscounts)}
                        className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${enableDiscounts ? 'bg-lime-500' : 'bg-[var(--surface-elevated)]'}`}
                    >
                        <div className={`w-4 h-4 rounded-full bg-[var(--bg-paper)] absolute top-1 transition-transform ${enableDiscounts ? 'left-7' : 'left-1'}`} />
                    </button>
                </div>

                <ConfigToggleRow
                    icon="🔑"
                    label="Cevap Anahtarı"
                    description="Her fişin ödenecek tutar ve para üstü cevabını sayfaya ekler."
                    checked={Boolean(read('showAnswerKey', false))}
                    onChange={(v) => setParam('showAnswerKey', v)}
                />
                <ConfigToggleRow
                    icon="🪞"
                    label="Öz Değerlendirme"
                    description="Öğrencinin kendi çalışmasını değerlendirdiği kutuyu ekler."
                    checked={read('includeSelfEval', true) !== false}
                    onChange={(v) => setParam('includeSelfEval', v)}
                />
            </div>
        </div>
    );
};
