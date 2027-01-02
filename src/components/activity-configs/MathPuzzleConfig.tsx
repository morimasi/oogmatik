
import React from 'react';
import { GeneratorOptions } from '../../types';

interface MathPuzzleConfigProps {
    options: GeneratorOptions;
    onChange: (key: string, value: unknown) => void;
    aiMode?: boolean;
    onAiModeToggle?: (enabled: boolean) => void;
}

const MiniSelect = ({ label, value, onChange, options: opts }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) => (
    <div className="space-y-0.5">
        <label className="text-[9px] font-bold text-[var(--text-muted)] uppercase block tracking-wider">{label}</label>
        <select value={value} onChange={e => onChange(e.target.value)} className="w-full p-2 bg-[var(--bg-paper)] bg-[var(--bg-secondary)] border border-[var(--border-color)] rounded-xl text-[11px] font-bold outline-none focus:ring-1 focus:ring-[var(--accent-color)]/30 focus:border-[var(--accent-color)] transition-all text-[var(--text-primary)]">
            {opts.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
    </div>
);

const MiniToggle = ({ label, value, onChange, icon }: { label: string; value: boolean; onChange: (v: boolean) => void; icon: string }) => (
    <button
        onClick={() => onChange(!value)}
        className={`flex items-center justify-between w-full p-2 rounded-xl border transition-all text-left ${value ? 'bg-[var(--accent-color)]/10 border-[var(--accent-color)]/30 text-[var(--accent-color)] dark:text-[var(--accent-color)]' : 'bg-[var(--bg-secondary)] bg-[var(--bg-secondary)] border-[var(--border-color)] text-[var(--text-muted)]'}`}
    >
        <span className="text-[10px] font-bold flex items-center gap-1.5">
            <span className="text-xs">{icon}</span>
            {label}
        </span>
        <div className={`w-7 h-3.5 rounded-full relative transition-colors ${value ? 'bg-[var(--accent-color)]' : 'bg-[var(--surface-elevated)] bg-[var(--bg-secondary)]'}`}>
            <div className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-[var(--bg-paper)] shadow-sm transition-all ${value ? 'left-4' : 'left-0.5'}`} />
        </div>
    </button>
);

const DensitySelector = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
    <div className="space-y-1">
        <label className="text-[9px] font-bold text-[var(--text-muted)] uppercase block tracking-wider">Sayfa Doluluğu</label>
        <div className="flex gap-1 p-0.5 bg-[var(--bg-secondary)] rounded-lg">
            {[4, 6, 8, 10, 12].map(n => (
                <button
                    key={n}
                    onClick={() => onChange(n)}
                    className={`flex-1 py-1.5 rounded-md font-bold text-[10px] transition-all ${value === n ? 'bg-[var(--accent-color)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text-muted)] dark:hover:text-[var(--text-secondary)]'}`}
                >
                    {n}
                </button>
            ))}
        </div>
    </div>
);

export const MathPuzzleConfig: React.FC<MathPuzzleConfigProps> = ({ options, onChange, aiMode = false, onAiModeToggle }) => {
    const opts = options as Record<string, unknown>;
    const cp = (opts.customParams && typeof opts.customParams === 'object' ? opts.customParams : {}) as Record<string, unknown>;
    const legacy = (opts.customSettings && typeof opts.customSettings === 'object' ? opts.customSettings : {}) as Record<string, unknown>;
    const nested = (opts.mathPuzzle && typeof opts.mathPuzzle === 'object' ? opts.mathPuzzle : {}) as Record<string, unknown>;
    // Öncelik: customParams > options (üst düzey) > customSettings > nested (mathPuzzle)
    const read = <T,>(key: string, fallback: T): T => {
        for (const source of [cp, opts, legacy, nested]) {
            const value = source[key];
            if (value !== undefined && value !== null && value !== '') return value as T;
        }
        return fallback;
    };
    const setParam = (key: string, value: unknown) => {
        onChange('customParams', { ...cp, [key]: value });
        onChange(key, value);
    };
    const itemCount = Number(read('itemCount', 6));
    const puzzleType = String(read('puzzleType', 'visual'));
    const operationType = String(read('operationType', 'mixed'));

    return (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* AI Mod Toggle */}
            {onAiModeToggle && (
                <div className="p-3 rounded-2xl bg-gradient-to-r from-violet-500/10 to-indigo-500/10 border border-violet-500/20">
                    <button
                        onClick={() => onAiModeToggle(!aiMode)}
                        className={`flex items-center justify-between w-full ${aiMode ? 'text-violet-600 dark:text-violet-400' : 'text-[var(--text-muted)]'}`}
                    >
                        <span className="text-[11px] font-black uppercase tracking-wider flex items-center gap-2">
                            <span className="text-base">✨</span>
                            AI Üretim Modu
                        </span>
                        <div className={`w-9 h-5 rounded-full relative transition-colors ${aiMode ? 'bg-violet-500' : 'bg-[var(--surface-elevated)]'}`}>
                            <div className={`absolute top-1 w-3 h-3 rounded-full bg-[var(--bg-paper)] shadow transition-all ${aiMode ? 'left-5' : 'left-1'}`} />
                        </div>
                    </button>
                    {aiMode && (
                        <p className="text-[9px] text-[var(--text-muted)] mt-2 leading-tight">
                            AI, seçtiğin ayarlara göre otomatik bulmaca üretir. Hızlı modda anında önizleme.
                        </p>
                    )}
                </div>
            )}

            {/* Ana Ayarlar - Kompakt Grid */}
            <div className="grid grid-cols-2 gap-2 p-3 bg-[var(--bg-secondary)]/50 bg-[var(--bg-secondary)] rounded-2xl border border-[var(--border-color)]">
                <MiniSelect
                    label="Bulmaca Türü"
                    value={puzzleType}
                    onChange={(v) => setParam('puzzleType', v)}
                    options={[
                        { value: 'visual', label: '🍎 Görsel Denklem' },
                        { value: 'logic', label: '🧠 Mantık Bilmecesi' },
                        { value: 'magic_square', label: '🔮 Sihirli Kare' },
                        { value: 'mixed', label: '🌈 Karma' }
                    ]}
                />
                <MiniSelect
                    label="İşlem Kurgusu"
                    value={operationType}
                    onChange={(v) => setParam('operationType', v)}
                    options={[
                        { value: 'add', label: '➕ Toplama' },
                        { value: 'mixed', label: '➕➖ Top/Çık' },
                        { value: 'mult', label: '✖️➗ Çarp/Böl' },
                        { value: 'expert', label: '🎯 Dört İşlem' }
                    ]}
                />
                <MiniSelect
                    label="Sayı Aralığı"
                    value={String(read('numberRange', '1-20'))}
                    onChange={(v) => setParam('numberRange', v)}
                    options={[
                        { value: '1-10', label: '1 – 10' },
                        { value: '1-20', label: '1 – 20' },
                        { value: '1-50', label: '1 – 50' },
                        { value: '1-100', label: '1 – 100' }
                    ]}
                />
                <MiniSelect
                    label="Zorluk"
                    value={String(read('difficulty', 'Orta'))}
                    onChange={(v) => setParam('difficulty', v)}
                    options={[
                        { value: 'Kolay', label: '🟢 Kolay' },
                        { value: 'Orta', label: '🟡 Orta' },
                        { value: 'Zor', label: '🔴 Zor' },
                        { value: 'Uzman', label: '⚫ Uzman' }
                    ]}
                />
            </div>

            {/* Sayfa Doluluk */}
            <DensitySelector
                value={itemCount}
                onChange={(v) => setParam('itemCount', v)}
            />

            {/* Premium Modifikatörler */}
            <div className="space-y-1.5">
                <label className="text-[9px] font-black text-[var(--text-muted)] uppercase tracking-[0.2em] px-1">Modifikatörler</label>
                <div className="grid grid-cols-2 gap-1.5">
                    <MiniToggle
                        label="Hikaye Modu"
                        value={read<boolean>('storyMode', true)}
                        onChange={(v) => setParam('storyMode', v)}
                        icon="📖"
                    />
                    <MiniToggle
                        label="Renkli Metin"
                        value={read<boolean>('colorfulText', false)}
                        onChange={(v) => setParam('colorfulText', v)}
                        icon="🎨"
                    />
                    <MiniToggle
                        label="Kompakt A4"
                        value={read<boolean>('compactLayout', true)}
                        onChange={(v) => setParam('compactLayout', v)}
                        icon="📐"
                    />
                    <MiniToggle
                        label="Hızlı Mod"
                        value={read<boolean>('fastMode', false)}
                        onChange={(v) => setParam('fastMode', v)}
                        icon="⚡"
                    />
                </div>
            </div>

            {/* Bilgi */}
            <div className="p-2.5 bg-[var(--accent-color)]/5 dark:bg-[var(--accent-color)] rounded-xl border border-[var(--border-color)] dark:border-[var(--accent-color)] text-center">
                <p className="text-[9px] text-[var(--text-muted)] italic">
                    {itemCount} bulmaca · {puzzleType === 'mixed' ? 'Karma' : puzzleType || 'Görsel'} · {operationType}
                </p>
            </div>
        </div>
    );
};
