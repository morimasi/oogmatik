/**
 * MatProblemStudyosu — Problem Ayar Paneli
 * Tema Uyumlu, Premium, Kompakt ve Tam İşlevsel Tasarım
 */

import React from 'react';
import type { MatProblemAyarlari, ProblemDizgiAyarlari, ProblemKategorisi, ProblemFontAilesi, LearningDisabilityProfile, AgeGroup } from '../../types/matProblem';

interface MatProblemSoruAyarlariProps {
    ayarlar: MatProblemAyarlari;
    onAyarlarChange: (partial: Partial<MatProblemAyarlari>) => void;
    dizgiAyarlari?: ProblemDizgiAyarlari;
    onDizgiAyarlariChange?: (partial: Partial<ProblemDizgiAyarlari>) => void;
}

const profiller: { value: LearningDisabilityProfile; label: string; icon: string; desc: string }[] = [
    { value: 'dyscalculia', label: 'Diskalkuli Desteği', icon: '🧮', desc: 'Dost sayılar, adım adım parçalanmış işlem' },
    { value: 'dyslexia', label: 'Disleksi Desteği', icon: '📖', desc: 'Kısa, duru cümleler, net fonolojik yapı' },
    { value: 'adhd', label: 'DEHB Desteği', icon: '⚡', desc: 'Dinamik, motive edici mikro hedefler' },
    { value: 'mixed', label: 'Karma / Genel', icon: '🌟', desc: 'Dengeli bilişsel ergonomi' },
];

const yasGruplari: { value: AgeGroup; label: string }[] = [
    { value: '5-7', label: '5-7 Yaş' },
    { value: '8-10', label: '8-10 Yaş' },
    { value: '11-13', label: '11-13 Yaş' },
    { value: '14+', label: '14+ Yaş' },
];

const kategoriler: { value: ProblemKategorisi; label: string; icon: string }[] = [
    { value: 'gercek-yasam', label: 'Gerçek Yaşam Senaryosu', icon: '🛒' },
    { value: 'beceri-temelli', label: 'Beceri Temelli (LGS/PISA)', icon: '🧠' },
    { value: 'lgs-pisa', label: 'LGS/PISA Standart', icon: '🎯' },
    { value: 'cok-adimli', label: 'Çok Adımlı Mantık', icon: '🔗' },
];

export const MatProblemSoruAyarlari: React.FC<MatProblemSoruAyarlariProps> = ({
    ayarlar,
    onAyarlarChange,
    dizgiAyarlari,
    onDizgiAyarlariChange,
}) => {
    return (
        <div className="space-y-3 mt-3">
            {/* Problem Sayısı ve Zorluk Seviyesi (Yan Yana Kompakt Yapı) */}
            <div className="grid grid-cols-2 gap-2">
                {/* Problem Sayısı */}
                <div className="bg-[var(--bg-secondary)]/50 p-2 rounded-xl border border-[var(--border-color)]">
                    <div className="flex justify-between items-center mb-1">
                        <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                            Problem Sayısı
                        </label>
                        <span className="text-[9px] font-bold text-cyan-400">Sınırsız / Esnek</span>
                    </div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                        <input
                            type="number"
                            min={1}
                            max={50}
                            value={ayarlar.problemSayisi || 5}
                            onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                if (!isNaN(val) && val > 0) {
                                    onAyarlarChange({ problemSayisi: val });
                                }
                            }}
                            className="w-16 bg-[var(--bg-paper)] text-[var(--text-primary)] text-xs font-extrabold rounded-lg px-2 py-1 border border-cyan-500/60 focus:border-cyan-500 outline-none text-center shadow-xs"
                        />
                        <span className="text-[10px] font-semibold text-[var(--text-secondary)]">Adet Problem</span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                        {[3, 5, 10, 15, 20].map((n) => {
                            const isSelected = ayarlar.problemSayisi === n;
                            return (
                                <button
                                    key={n}
                                    onClick={() => onAyarlarChange({ problemSayisi: n })}
                                    className={`py-0.5 rounded-lg text-[10px] font-bold transition-all border ${isSelected
                                        ? 'bg-cyan-600 border-cyan-500 text-white shadow-sm'
                                        : 'bg-[var(--bg-paper)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                        }`}
                                >
                                    {n}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Zorluk Seviyesi */}
                <div className="bg-[var(--bg-secondary)]/50 p-2 rounded-xl border border-[var(--border-color)]">
                    <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                        Zorluk Seviyesi
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                        {(['Otomatik', 'Kolay', 'Orta', 'Zor'] as const).map((z) => {
                            const isSelected = ayarlar.zorlukSeviyesi === z;
                            return (
                                <button
                                    key={z}
                                    onClick={() => onAyarlarChange({ zorlukSeviyesi: z })}
                                    className={`py-0.5 px-1 rounded-lg text-[10px] font-bold transition-all border truncate ${isSelected
                                        ? 'bg-cyan-600 border-cyan-500 text-white shadow-sm'
                                        : 'bg-[var(--bg-paper)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                        }`}
                                >
                                    {z}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Problem Kategorisi */}
            <div className="bg-[var(--bg-secondary)]/50 p-2.5 rounded-xl border border-[var(--border-color)]">
                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1.5">
                    Problem Kategorisi
                </label>
                <div className="grid grid-cols-1 gap-1">
                    {kategoriler.map((k) => {
                        const isSelected = ayarlar.kategori === k.value;
                        return (
                            <button
                                key={k.value}
                                onClick={() => onAyarlarChange({ kategori: k.value })}
                                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-all border ${isSelected
                                    ? 'bg-cyan-600/20 border-cyan-500/60 text-cyan-400 font-bold shadow-sm'
                                    : 'bg-[var(--bg-paper)]/80 border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-cyan-500/30'
                                    }`}
                            >
                                <span className="flex items-center gap-2">
                                    <span className="text-sm">{k.icon}</span>
                                    <span>{k.label}</span>
                                </span>
                                {isSelected && <span className="text-[10px] text-cyan-400 font-bold">✓</span>}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Öğrenci Destek Profili & Yaş Grubu (ZPD ve Pedagojik Uyum) */}
            <div className="bg-[var(--bg-secondary)]/50 p-2.5 rounded-xl border border-[var(--border-color)] space-y-2">
                <div className="flex justify-between items-center mb-1">
                    <label className="text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                        Öğrenci Destek Profili & Yaş
                    </label>
                    <span className="text-[9px] font-bold text-cyan-400">ZPD Uyarlaması</span>
                </div>

                {/* Profil Seçimi */}
                <div className="grid grid-cols-2 gap-1.5">
                    {profiller.map((p) => {
                        const isSelected = (ayarlar.ogrenciProfili || 'mixed') === p.value;
                        return (
                            <button
                                key={p.value}
                                onClick={() => onAyarlarChange({ ogrenciProfili: p.value })}
                                className={`p-2 rounded-xl text-left border transition-all ${isSelected
                                    ? 'bg-cyan-600/20 border-cyan-500/60 text-cyan-400 font-bold shadow-xs'
                                    : 'bg-[var(--bg-paper)]/70 border-[var(--border-color)] text-[var(--text-secondary)] hover:border-cyan-500/30'
                                }`}
                            >
                                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[var(--text-primary)]">
                                    <span>{p.icon}</span>
                                    <span>{p.label}</span>
                                </div>
                                <p className="text-[8px] text-[var(--text-muted)] mt-0.5 leading-tight font-medium">
                                    {p.desc}
                                </p>
                            </button>
                        );
                    })}
                </div>

                {/* Yaş Grubu Seçimi */}
                <div className="pt-1 border-t border-[var(--border-color)]/50">
                    <label className="block text-[8px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                        Gelişim Düzeyi / Yaş Grubu
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                        {yasGruplari.map((yg) => {
                            const isSelected = (ayarlar.yasGrubu || '8-10') === yg.value;
                            return (
                                <button
                                    key={yg.value}
                                    onClick={() => onAyarlarChange({ yasGrubu: yg.value })}
                                    className={`py-1 rounded-lg text-[10px] font-bold transition-all border text-center ${isSelected
                                        ? 'bg-cyan-600 border-cyan-500 text-white shadow-xs'
                                        : 'bg-[var(--bg-paper)] border-[var(--border-color)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                                >
                                    {yg.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* A4 Dizgi & Tipografi Ayarları (OpenDyslexic Destekli) */}
            {dizgiAyarlari && onDizgiAyarlariChange && (
                <div className="bg-[var(--bg-secondary)]/50 p-2.5 rounded-xl border border-[var(--border-color)] space-y-2">
                    <div className="flex justify-between items-center mb-1">
                        <label className="text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                            A4 Dizgi & Tipografi (Disleksi Uyumlu)
                        </label>
                        <span className="text-[9px] font-bold text-cyan-400">OpenDyslexic Aktif</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        {/* Font Ailesi */}
                        <div>
                            <label className="block text-[8px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                                
                                Yazı Tipi Ailesi
                            </label>
                            <select
                                value={dizgiAyarlari.fontAilesi}
                                onChange={(e) => onDizgiAyarlariChange({ fontAilesi: e.target.value as ProblemFontAilesi })}
                                className="w-full bg-[var(--bg-paper)] text-[var(--text-primary)] text-xs font-medium rounded-lg px-2 py-1.5 border border-[var(--border-color)] focus:border-cyan-500 outline-none"
                            >
                                <option value="Lexend">Lexend (Standart Disleksi)</option>
                                <option value="OpenDyslexic">OpenDyslexic (Özel Disleksi)</option>
                                <option value="Inter">Inter (Modern Sans)</option>
                                <option value="Times New Roman">Times New Roman (Klasik)</option>
                            </select>
                        </div>

                        {/* Font Boyutu */}
                        <div>
                            <label className="block text-[8px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                                
                                Yazı Tipi Boyutu
                            </label>
                            <select
                                value={dizgiAyarlari.fontBoyutu}
                                onChange={(e) => onDizgiAyarlariChange({ fontBoyutu: e.target.value as import('../../types/matProblem').ProblemFontBoyutu })}
                                className="w-full bg-[var(--bg-paper)] text-[var(--text-primary)] text-xs font-medium rounded-lg px-2 py-1.5 border border-[var(--border-color)] focus:border-cyan-500 outline-none"
                            >
                                <option value="9pt">9 pt (Küçük)</option>
                                <option value="10pt">10 pt (Standart)</option>
                                <option value="11pt">11 pt (Orta)</option>
                                <option value="12pt">12 pt (Büyük / Disleksi)</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {/* Sayfa Yapısı ve Mod Seçenekleri */}
            <div className="bg-[var(--bg-secondary)]/50 p-2.5 rounded-xl border border-[var(--border-color)] space-y-1.5">
                <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                    Görünüm & Kutular
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                    <label className="flex items-center gap-2 p-1.5 rounded-lg bg-[var(--bg-paper)]/70 border border-[var(--border-color)] text-[11px] font-medium text-[var(--text-primary)] cursor-pointer hover:border-cyan-500/40 transition-colors">
                        <input
                            type="checkbox"
                            checked={ayarlar.verilenlerGosterilsinMi}
                            onChange={(e) => onAyarlarChange({ verilenlerGosterilsinMi: e.target.checked })}
                            className="w-3.5 h-3.5 rounded accent-cyan-500 cursor-pointer"
                        />
                        Verilen/İstenen
                    </label>
                    <label className="flex items-center gap-2 p-1.5 rounded-lg bg-[var(--bg-paper)]/70 border border-[var(--border-color)] text-[11px] font-medium text-[var(--text-primary)] cursor-pointer hover:border-cyan-500/40 transition-colors">
                        <input
                            type="checkbox"
                            checked={ayarlar.cozumKutusuGosterilsinMi}
                            onChange={(e) => onAyarlarChange({ cozumKutusuGosterilsinMi: e.target.checked })}
                            className="w-3.5 h-3.5 rounded accent-cyan-500 cursor-pointer"
                        />
                        Çözüm Kutusu
                    </label>
                    <label className={`flex items-center gap-2 p-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${ayarlar.isLgsMode ? 'bg-amber-500/20 border-amber-500/60 text-amber-300' : 'bg-[var(--bg-paper)]/70 border-[var(--border-color)] text-[var(--text-primary)] hover:border-amber-500/40'}`}>
                        <input
                            type="checkbox"
                            checked={ayarlar.isLgsMode ?? false}
                            onChange={(e) => onAyarlarChange({ isLgsMode: e.target.checked })}
                            className="w-3.5 h-3.5 rounded accent-amber-500 cursor-pointer"
                        />
                        🚨 LGS Yeni Nesil
                    </label>
                </div>
            </div>

            {/* Özel Konu & Talimatlar */}
            <div className="bg-[var(--bg-secondary)]/50 p-2.5 rounded-xl border border-[var(--border-color)] space-y-2">
                <div>
                    <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                        Özel Konu (İsteğe Bağlı)
                    </label>
                    <input
                        type="text"
                        value={ayarlar.ozelKonu || ''}
                        onChange={(e) => onAyarlarChange({ ozelKonu: e.target.value || undefined })}
                        placeholder="Ör: Kesirlerle İşlemler"
                        className="w-full bg-[var(--bg-paper)] text-[var(--text-primary)] text-xs rounded-lg px-2.5 py-1.5 border border-[var(--border-color)] focus:border-cyan-500 outline-none placeholder:text-[var(--text-muted)] transition-colors"
                    />
                </div>
                <div>
                    <label className="block text-[9px] font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-1">
                        Özel Talimatlar (İsteğe Bağlı)
                    </label>
                    <textarea
                        value={ayarlar.ozelTalimatlar || ''}
                        onChange={(e) => onAyarlarChange({ ozelTalimatlar: e.target.value || undefined })}
                        placeholder="Ör: Problemler alışveriş ve harçlık senaryolu olsun..."
                        rows={2}
                        className="w-full bg-[var(--bg-paper)] text-[var(--text-primary)] text-xs rounded-lg px-2.5 py-1.5 border border-[var(--border-color)] focus:border-cyan-500 outline-none placeholder:text-[var(--text-muted)] resize-none transition-colors"
                    />
                </div>
            </div>
        </div>
    );
};
