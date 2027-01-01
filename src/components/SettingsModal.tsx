import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UiSettings, AppTheme } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { themeIntelligence, ThemeRecommendation } from '../services/themeIntelligence';
import { deriveSurfacePalette } from '../utils/colorContrast';
import {
  CUSTOM_THEMES_STORAGE_KEY,
  createCustomTheme,
  parseCustomThemes,
  serializeCustomThemes,
  type CustomThemePreset,
} from '../utils/themeCustomization';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  uiSettings: UiSettings;
  onUpdateUiSettings: (newSettings: UiSettings) => void;
  theme: AppTheme;
  onUpdateTheme: (newTheme: AppTheme) => void;
}

type TabId = 'appearance' | 'typography' | 'accessibility';

interface ThemeEntry {
  id: AppTheme;
  name: string;
  color: string;
  accent: string;
  desc: string;
  premium?: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}
function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(hexToRgb(a));
  const lb = relativeLuminance(hexToRgb(b));
  const l1 = Math.max(la, lb);
  const l2 = Math.min(la, lb);
  return (l1 + 0.05) / (l2 + 0.05);
}

export const THEME_GROUPS: { label: string; themes: ThemeEntry[] }[] = [
  {
    label: 'Karanlık',
    themes: [
      { id: 'anthracite', name: 'Anthracite', color: '#28292E', accent: '#818CF8', desc: 'Yumuşak' },
      { id: 'dark', name: 'Obsidian Deep', color: '#22232B', accent: '#818CF8', desc: 'Yumuşak' },
      { id: 'space', name: 'Deep Space', color: '#1E263A', accent: '#38bdf8', desc: 'Yumuşak' },
      { id: 'anthracite-gold', name: 'Imperial Stone', color: '#302C28', accent: '#FBBF24', desc: 'Yumuşak' },
      { id: 'anthracite-cyber', name: 'Cyber Punk', color: '#2A2028', accent: '#FB7185', desc: 'Yumuşak' },
      { id: 'oled-black', name: 'OLED Black', color: '#1A1B20', accent: '#60A5FA', desc: 'Yumuşak', premium: true },
      { id: 'slate-pro', name: 'Slate Pro', color: '#303A50', accent: '#818CF8', desc: 'Yumuşak', premium: true },
      { id: 'midnight', name: 'Midnight', color: '#202C44', accent: '#22D3EE', desc: 'Yumuşak', premium: true },
      { id: 'graphite', name: 'Graphite', color: '#303036', accent: '#C4B5FD', desc: 'Yumuşak', premium: true },
      { id: 'anthracite-pro', name: 'Anthracite Pro', color: '#2A2D38', accent: '#818CF8', desc: 'Yumuşak', premium: true },
      { id: 'anthracite-mist', name: 'Antrasit Sis', color: '#484B54', accent: '#C7D2FE', desc: 'Yumuşak Antrasit', premium: true },
      { id: 'anthracite-steel', name: 'Antrasit Çelik', color: '#3A4453', accent: '#38BDF8', desc: 'Yumuşak Antrasit', premium: true },
      { id: 'anthracite-ember', name: 'Antrasit Kor', color: '#433B35', accent: '#FBBF24', desc: 'Yumuşak Antrasit', premium: true },
      { id: 'anthracite-sage', name: 'Antrasit Adaçayı', color: '#35423C', accent: '#34D399', desc: 'Yumuşak Antrasit', premium: true },
    ],
  },
  {
    label: 'Açık',
    themes: [
      { id: 'light', name: 'Milk & Honey', color: '#F8FAFC', accent: '#4F46E5', desc: 'Ferah' },
      { id: 'light-warm', name: 'Sıcak Amber', color: '#FFFAF5', accent: '#F59E0B', desc: 'Samimi', premium: true },
      { id: 'light-cool', name: 'Gök Mavisi', color: '#F0F9FF', accent: '#0284C7', desc: 'Ferah', premium: true },
      { id: 'light-rose', name: 'Yumuşak Gül', color: '#FFF5F7', accent: '#E11D48', desc: 'Zarif', premium: true },
      { id: 'light-lavender', name: 'Lavanta', color: '#F8F6FF', accent: '#7C3AED', desc: 'Huzurlu', premium: true },
      { id: 'light-sage', name: 'Adaçayı', color: '#F4F9F5', accent: '#059669', desc: 'Doğal', premium: true },
      { id: 'pearl', name: 'Pearl', color: '#F8FAFC', accent: '#475569', desc: 'Profesyonel', premium: true },
      { id: 'anthracite-light', name: 'Anthracite Light', color: '#F1F5F9', accent: '#F5D702', desc: 'Hafif Prof', premium: true },
      { id: 'anthracite-light-hc', name: 'Anthracite HC', color: '#F1F5F9', accent: '#7E6B01', desc: 'Yüksek Kontrast', premium: true },
    ],
  },
  {
    label: 'Premium Full',
    themes: [
      { id: 'sapphire-light', name: 'Safir Açık', color: '#EFF6FF', accent: '#2463EB', desc: 'Safir', premium: true },
      { id: 'sapphire-mid', name: 'Safir Orta', color: '#DBEAFE', accent: '#2463EB', desc: 'Safir', premium: true },
      { id: 'sapphire-soft', name: 'Safir Koyu Açık', color: '#BED2EB', accent: '#2463EB', desc: 'Safir', premium: true },
      { id: 'emerald-light', name: 'Zümrüt Açık', color: '#F0FDF6', accent: '#0E7A5E', desc: 'Zümrüt', premium: true },
      { id: 'emerald-mid', name: 'Zümrüt Orta', color: '#D1F3E2', accent: '#0E7A5E', desc: 'Zümrüt', premium: true },
      { id: 'emerald-soft', name: 'Zümrüt Koyu Açık', color: '#B2D0BF', accent: '#0E7A5E', desc: 'Zümrüt', premium: true },
      { id: 'amethyst-light', name: 'Ametist Açık', color: '#F8F5FF', accent: '#6B20B6', desc: 'Ametist', premium: true },
      { id: 'amethyst-mid', name: 'Ametist Orta', color: '#E8DEFA', accent: '#6B20B6', desc: 'Ametist', premium: true },
      { id: 'amethyst-soft', name: 'Ametist Koyu Açık', color: '#C5B8DC', accent: '#6B20B6', desc: 'Ametist', premium: true },
      { id: 'coral-light', name: 'Mercan Açık', color: '#FFF6F3', accent: '#C13815', desc: 'Mercan', premium: true },
      { id: 'coral-mid', name: 'Mercan Orta', color: '#FDDCD3', accent: '#C13815', desc: 'Mercan', premium: true },
      { id: 'coral-soft', name: 'Mercan Koyu Açık', color: '#DFB9AD', accent: '#C13815', desc: 'Mercan', premium: true },
      { id: 'sandstone-light', name: 'Kumtaşı Açık', color: '#FAF5EB', accent: '#A0570D', desc: 'Kumtaşı', premium: true },
      { id: 'sandstone-mid', name: 'Kumtaşı Orta', color: '#EEE4D0', accent: '#A0570D', desc: 'Kumtaşı', premium: true },
      { id: 'sandstone-soft', name: 'Kumtaşı Koyu Açık', color: '#D4C6AD', accent: '#A0570D', desc: 'Kumtaşı', premium: true },
    ],
  },
  {
    label: 'Doğa',
    themes: [
      { id: 'ocean', name: 'Nordic Mist', color: '#082F49', accent: '#38BDF8', desc: 'Huzurlu' },
      { id: 'nature', name: 'Emerald Forest', color: '#052E16', accent: '#4ADE80', desc: 'Doğal' },
    ],
  },
  {
    label: 'Premium',
    themes: [
      { id: 'dyslexia-cream', name: 'Krem Mavi', color: '#F5F0DC', accent: '#3B6EA5', desc: 'BDA', premium: true },
      { id: 'dyslexia-mint', name: 'Nane Yeşili', color: '#E8FFF5', accent: '#2D9D78', desc: 'Rahatlatıcı', premium: true },
    ],
  },
];

const FONTS: { id: string; name: string; desc: string }[] = [
  { id: 'Lexend', name: 'Lexend', desc: 'Okuma akıcılığı' },
  { id: 'OpenDyslexic', name: 'OpenDyslexic', desc: 'Disleksi özel' },
  { id: 'Inter', name: 'Inter', desc: 'Profesyonel' },
  { id: 'Comic Neue', name: 'Comic Neue', desc: 'Çocuk dostu' },
];

const FONT_WEIGHTS: { id: UiSettings['fontWeight']; label: string; value: string }[] = [
  { id: 'thin', label: 'Thin', value: '300' },
  { id: 'normal', label: 'Normal', value: '400' },
  { id: 'medium', label: 'Medium', value: '500' },
  { id: 'bold', label: 'Bold', value: '700' },
  { id: 'black', label: 'Black', value: '900' },
];

const BORDER_RADII: { id: NonNullable<UiSettings['borderRadius']>; label: string; preview: string }[] = [
  { id: 'none', label: 'Kare', preview: '0px' },
  { id: 'sm', label: 'Hafif', preview: '6px' },
  { id: 'xl', label: 'Normal', preview: '16px' },
  { id: 'full', label: 'Yuvarlak', preview: '9999px' },
];

const ANIMATION_LEVELS: { id: NonNullable<UiSettings['animationLevel']>; label: string; desc: string }[] = [
  { id: 'full', label: 'Tam', desc: 'Tüm animasyonlar' },
  { id: 'reduced', label: 'Azaltılmış', desc: 'Minimal hareket' },
  { id: 'none', label: 'Yok', desc: 'Animasyon yok' },
];

const BLOCK_DESIGNS: { id: NonNullable<UiSettings['blockDesign']>; label: string; desc: string; icon: string }[] = [
  { id: 'theme', label: 'Tema', desc: 'Tema rengi, net yüzey', icon: 'fa-layer-group' },
  { id: 'solid', label: 'Düz', desc: 'Gölgesiz düz renk', icon: 'fa-square' },
  { id: 'gradient', label: 'Degrade', desc: 'Temadan vurguya geçiş', icon: 'fa-sliders' },
  { id: 'elevated', label: 'Yüksek', desc: 'Derin gölge ve vurgu kenarlığı', icon: 'fa-cubes' },
  { id: 'glass', label: 'Cam', desc: 'Yarı saydam ve bulanık yüzey', icon: 'fa-droplet' },
];

const BLOCK_COLORS: { value: string; label: string }[] = [
  { value: '', label: 'Tema rengi' },
  { value: '#FFFFFF', label: 'Beyaz' },
  { value: '#F1F5F9', label: 'Açık gri' },
  { value: '#DBEAFE', label: 'Safir' },
  { value: '#D1F3E2', label: 'Zümrüt' },
  { value: '#E8DEFA', label: 'Ametist' },
  { value: '#FDDCD3', label: 'Mercan' },
  { value: '#EEE4D0', label: 'Kumtaşı' },
  { value: '#1E293B', label: 'Koyu lacivert' },
  { value: '#18181B', label: 'Koyu kömür' },
];

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'appearance', label: 'Görünüm', icon: 'fa-palette' },
  { id: 'typography', label: 'Tipografi', icon: 'fa-font' },
  { id: 'accessibility', label: 'Erişilebilirlik', icon: 'fa-universal-access' },
];

const SurfaceColorPicker: React.FC<{
  title: string;
  desc: string;
  value: string;
  onChange: (value: string) => void;
}> = ({ title, desc, value, onChange }) => {
  const palette = deriveSurfacePalette(value);
  return (
    <div className="p-2.5 rounded-xl bg-[var(--surface-panel-alt)] border border-[var(--border-color)]">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <h5 className="text-[10px] font-bold uppercase text-[var(--text-primary)]">{title}</h5>
          <p className="text-[9px] text-[var(--text-muted)] mt-0.5">{desc}</p>
        </div>
        {palette && (
          <span
            className={`shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded border ${
              palette.meetsAA
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
            }`}
            title="Seçilen zemine göre otomatik belirlenen yazı renginin kontrast oranı"
          >
            {palette.meetsAA ? `Okunur ${palette.contrast}:1` : `Düşük kontrast ${palette.contrast}:1`}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {BLOCK_COLORS.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => onChange(c.value)}
            aria-label={`${title}: ${c.label}`}
            aria-pressed={(value ?? '') === c.value}
            title={c.label}
            className={`w-7 h-7 rounded-lg border-2 transition-all relative ${
              (value ?? '') === c.value
                ? 'border-[var(--accent-color)] scale-105 shadow-md'
                : 'border-[var(--border-color)] hover:border-[var(--accent-color)]/50'
            }`}
            style={{
              background: c.value || 'linear-gradient(135deg, var(--surface-panel), var(--accent-color))',
            }}
          ></button>
        ))}
        <label className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[var(--border-color)] bg-[var(--surface-panel)] cursor-pointer">
          <input
            type="color"
            value={value || '#ffffff'}
            onChange={(e) => onChange(e.target.value)}
            aria-label={`${title} için özel renk seç`}
            className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer p-0"
          />
          <span className="text-[9px] font-bold text-[var(--text-muted)] uppercase">Özel</span>
        </label>
        {(value ?? '') !== '' && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="px-2 py-1 rounded-lg text-[9px] font-bold text-[var(--accent-color)] bg-[var(--accent-muted)] border border-[var(--accent-color)]/30"
          >
            Temaya Dön
          </button>
        )}
      </div>
    </div>
  );
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  uiSettings,
  onUpdateUiSettings,
  theme,
  onUpdateTheme,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('appearance');
  const [themeRecommendation, setThemeRecommendation] = useState<ThemeRecommendation | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [customThemes, setCustomThemes] = useState<CustomThemePreset[]>([]);
  const [customThemeName, setCustomThemeName] = useState('');
  const prefersReducedMotion = useReducedMotion();
  const { user } = useAuthStore();
  const updateUser = useAuthStore((s) => s.updateUser);
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Theme Intelligence — kullanıcıya özgü yerel veri kullanılır; anonim ortak anahtar yok.
  useEffect(() => {
    if (!isOpen || !user?.id) {
      setThemeRecommendation(null);
      return;
    }
    themeIntelligence
      .recommendTheme(user.id)
      .then((rec) => {
        if (rec && rec.theme !== theme && rec.confidence >= 0.6) {
          setThemeRecommendation(rec);
        } else {
          setThemeRecommendation(null);
        }
      })
      .catch(() => {});
  }, [isOpen, theme, user?.id]);

  // Kayıtlı özel temaları yükle: önce hesap profili (cihazlar arası senkron),
  // profil boşsa bu cihazdaki eski kayıtlar.
  useEffect(() => {
    if (user?.customThemes) {
      setCustomThemes(user.customThemes);
      try {
        localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, serializeCustomThemes(user.customThemes));
      } catch {
        /* ignore */
      }
      return;
    }
    try {
      const raw = localStorage.getItem(CUSTOM_THEMES_STORAGE_KEY);
      if (raw) setCustomThemes(parseCustomThemes(JSON.parse(raw)));
    } catch {
      /* ignore */
    }
  }, [user?.id, user?.customThemes]);

  const persistCustomThemes = useCallback(
    (next: CustomThemePreset[]) => {
      setCustomThemes(next);
      try {
        localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, serializeCustomThemes(next));
      } catch {
        /* ignore */
      }
      if (user?.id) {
        updateUser({ customThemes: next }).catch(() => {});
      }
    },
    [user?.id, updateUser]
  );

  const handleSaveCustomTheme = useCallback(() => {
    const preset = createCustomTheme(customThemeName, theme, uiSettings);
    persistCustomThemes([...customThemes, preset]);
    setCustomThemeName('');
  }, [customThemeName, theme, uiSettings, customThemes, persistCustomThemes]);

  const handleApplyCustomTheme = useCallback(
    (preset: CustomThemePreset) => {
      onUpdateTheme(preset.baseTheme);
      onUpdateUiSettings({
        ...uiSettings,
        blockDesign: preset.blockDesign,
        blockBgColor: preset.blockBgColor,
        sidebarColor: preset.sidebarColor,
        headerColor: preset.headerColor,
      });
    },
    [onUpdateTheme, onUpdateUiSettings, uiSettings]
  );

  // Focus trap & Escape
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  const handleReset = useCallback(() => {
    onUpdateUiSettings({
      fontFamily: 'Lexend',
      fontSizeScale: 1,
      fontWeight: 'normal',
      letterSpacing: 'normal',
      lineHeight: 1.6,
      saturation: 100,
      compactMode: false,
      premiumIntensity: 60,
      contrastLevel: 50,
      borderRadius: 'xl',
      animationLevel: 'full',
      colorBlindnessMode: 'none',
      readingRuler: false,
      autoOsSettings: true,
      blockDesign: 'theme',
      blockBgColor: '',
      sidebarColor: '',
      headerColor: '',
    });
    onUpdateTheme('anthracite-light');
  }, [onUpdateUiSettings, onUpdateTheme]);

  const updateSetting = useCallback(
    <K extends keyof UiSettings>(key: K, value: UiSettings[K]) => {
      onUpdateUiSettings({ ...uiSettings, [key]: value });
    },
    [uiSettings, onUpdateUiSettings]
  );

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/30 z-[100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Görüntü ayarları"
        >
          <motion.div
            ref={modalRef}
            className="surface-panel rounded-2xl shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden border border-[var(--border-color)] font-['Lexend']"
            initial={{ scale: 0.95, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 12 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
              <div className="flex items-center gap-2">
                <i className="fa-solid fa-sliders-h text-[var(--accent-color)] text-xs"></i>
                <span className="text-sm font-bold text-[var(--text-primary)] uppercase tracking-tight">
                  Ayarlar
                </span>
              </div>

              <nav className="flex items-center gap-1" role="tablist" aria-label="Ayar sekmeleri">
                {TABS.map((tab, idx) => (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        setActiveTab(TABS[(idx + 1) % TABS.length].id);
                      } else if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        setActiveTab(TABS[(idx - 1 + TABS.length) % TABS.length].id);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold uppercase tracking-tight transition-all duration-200 flex items-center gap-1.5 ${
                      activeTab === tab.id
                        ? 'bg-[var(--accent-color)] text-white shadow-md'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-paper)]'
                    }`}
                  >
                    <i className={`fa-solid ${tab.icon} text-[10px]`}></i>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                ))}
              </nav>

              <button
                onClick={onClose}
                aria-label="Kapat"
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-[var(--bg-paper)] hover:bg-red-500/10 hover:text-red-500 transition-all active:scale-90 text-[var(--text-muted)]"
              >
                <i className="fa-solid fa-times text-sm"></i>
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4" role="tabpanel">
              {/* Live Preview (Collapsible) */}
              <div className="mb-4">
                <button
                  onClick={() => setPreviewOpen(!previewOpen)}
                  className="flex items-center gap-2 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-[0.3em] hover:text-[var(--text-primary)] transition-colors"
                  aria-expanded={previewOpen}
                  aria-controls="live-preview"
                >
                  <i className={`fa-solid fa-chevron-${previewOpen ? 'down' : 'right'} text-[8px]`}></i>
                  Canlı Önizleme
                </button>
                <AnimatePresence>
                  {previewOpen && (
                    <motion.div
                      id="live-preview"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="overflow-hidden"
                    >
                      <div
                        className="mt-3 p-4 rounded-xl border border-[var(--border-color)] bg-[var(--bg-secondary)] transition-all duration-300"
                        style={{
                          fontFamily: uiSettings.fontFamily,
                          lineHeight: uiSettings.lineHeight,
                          filter: `saturate(${uiSettings.saturation}%) contrast(${100 + uiSettings.contrastLevel}%)`,
                        }}
                      >
                        <div className="w-8 h-1 bg-[var(--accent-color)] rounded-full mb-3"></div>
                        <h4
                          className="text-base font-bold mb-2 text-[var(--text-primary)]"
                          style={{ fontSize: `${16 * uiSettings.fontSizeScale}px` }}
                        >
                          Disleksi Dostu Tipografi
                        </h4>
                        <p
                          className="text-xs text-[var(--text-secondary)]"
                          style={{ fontSize: `${12 * uiSettings.fontSizeScale}px` }}
                        >
                          Görsel hiyerarşi ve doğru boşluklandırma, disleksi desteği alan çocukların{' '}
                          <span className="text-[var(--accent-color)] font-bold">okumayı kolaylaştırır</span>.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Theme Intelligence Recommendation */}
              <AnimatePresence>
                {themeRecommendation && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="mb-4 p-3 rounded-xl bg-[var(--accent-muted)] border border-[var(--accent-color)]/20 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <i className="fa-solid fa-wand-magic-sparkles text-[var(--accent-color)] text-xs"></i>
                      <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                        Önerilen tema: <strong>{themeRecommendation.theme}</strong>
                        <span className="text-[var(--text-muted)] ml-1">
                          ({Math.round(themeRecommendation.confidence * 100)}% güven)
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          onUpdateTheme(themeRecommendation.theme);
                          if (user?.id) themeIntelligence.trackRecommendationAcceptance(user.id, themeRecommendation.theme, true);
                          setThemeRecommendation(null);
                        }}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[var(--accent-color)] text-white hover:opacity-90 transition-opacity"
                      >
                        Uygula
                      </button>
                      <button
                        onClick={() => {
                          if (user?.id) themeIntelligence.trackRecommendationAcceptance(user.id, themeRecommendation.theme, false);
                          setThemeRecommendation(null);
                        }}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold text-[var(--text-muted)] hover:bg-[var(--bg-paper)] transition-colors"
                      >
                        Reddet
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Appearance Tab */}
              {activeTab === 'appearance' && (
                <div className="space-y-4" id="panel-appearance" role="tabpanel" aria-labelledby="tab-appearance">
                  {/* Tema ve blok canlı önizleme — arkadaki uygulama net kalır, bu kart da anında güncellenir */}
                  <section className="surface-panel p-3 rounded-xl border border-[var(--border-color)]">
                    <h3 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.2em] uppercase mb-2 flex items-center gap-2">
                      <i className="fa-solid fa-eye text-[var(--accent-color)]"></i> Canlı Yüzey Önizleme
                    </h3>
                    <div className="grid grid-cols-[54px_1fr] gap-2">
                      <div className="surface-chrome rounded-lg border border-[var(--border-color)] p-1.5 flex flex-col gap-1">
                        <div className="h-3 rounded bg-[var(--accent-color)]"></div>
                        <div className="h-2 rounded bg-[var(--surface-panel-alt)]"></div>
                        <div className="h-2 rounded bg-[var(--surface-panel-alt)]"></div>
                      </div>
                      <div className="surface-panel rounded-lg border border-[var(--border-color)] p-2">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[9px] font-black text-[var(--text-primary)] uppercase tracking-wider">BDMIND</span>
                          <span className="w-2 h-2 rounded-full bg-[var(--accent-color)]"></span>
                        </div>
                        <div className="h-1.5 w-2/3 rounded bg-[var(--text-muted)] opacity-40 mb-1"></div>
                        <div className="h-1.5 w-1/2 rounded bg-[var(--text-muted)] opacity-25"></div>
                      </div>
                    </div>
                  </section>

                  {THEME_GROUPS.map((group) => (
                    <section key={group.label}>
                      <h3 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.2em] uppercase mb-2 flex items-center gap-2">
                        {group.label}
                        {group.label !== 'Premium' && group.themes.some((t) => t.premium) && (
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                            Premium
                          </span>
                        )}
                      </h3>
                      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                        {group.themes.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => onUpdateTheme(t.id)}
                            aria-label={`${t.name} temasını seç`}
                            aria-pressed={theme === t.id}
                            className={`group p-2 rounded-xl border-2 transition-all duration-200 ${
                              theme === t.id
                                ? 'border-[var(--accent-color)] bg-[var(--accent-muted)] shadow-md'
                                : 'border-[var(--border-color)] hover:border-[var(--accent-color)]/30'
                            }`}
                          >
                            <div
                              className="w-full aspect-square rounded-lg mb-1.5 shadow-inner relative overflow-hidden"
                              style={{ background: `linear-gradient(135deg, ${t.color} 0%, ${t.color} 45%, ${t.accent} 140%)` }}
                            >
                              <span
                                className="absolute inset-x-1.5 top-1.5 h-1.5 rounded-sm opacity-70"
                                style={{ backgroundColor: t.accent }}
                              ></span>
                              <span
                                className="absolute left-1.5 top-4 w-[38%] h-[55%] rounded-sm opacity-50"
                                style={{ backgroundColor: t.color, filter: 'brightness(0.86)' }}
                              ></span>
                              <span
                                className="absolute bottom-1 right-1 w-2.5 h-2.5 rounded-full border border-white/40 shadow-sm"
                                style={{ backgroundColor: t.accent }}
                              ></span>
                            </div>
                            <span className="text-[9px] font-bold text-[var(--text-primary)] block text-center truncate leading-tight">
                              {t.name}
                            </span>
                            {contrastRatio(t.color, t.accent) < 3 && (
                              <span className="block text-[8px] text-amber-500 text-center" title="Düşük kontrast">⚠</span>
                            )}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}

                  {/* Blok Görünümü — tüm panellerin rengi ve tasarımı */}
                  <section className="surface-panel p-3 rounded-xl border border-[var(--border-color)] space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.2em] uppercase flex items-center gap-2">
                        <i className="fa-solid fa-palette text-[var(--accent-color)]"></i> Blok ve Panel Tasarımı
                      </h3>
                      <span className="text-[9px] font-bold text-[var(--accent-color)]">
                        Tüm panellerde geçerli
                      </span>
                    </div>

                    <div>
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)] mb-2">Tasarım</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                        {BLOCK_DESIGNS.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => updateSetting('blockDesign', d.id)}
                            aria-label={`Blok tasarımı: ${d.label}`}
                            aria-pressed={(uiSettings.blockDesign ?? 'theme') === d.id}
                            title={d.desc}
                            className={`p-2 rounded-lg border-2 text-left transition-all ${
                              (uiSettings.blockDesign ?? 'theme') === d.id
                                ? 'border-[var(--accent-color)] bg-[var(--accent-muted)]'
                                : 'border-[var(--border-color)] hover:border-[var(--accent-color)]/40'
                            }`}
                          >
                            <i className={`fa-solid ${d.icon} text-[11px] text-[var(--accent-color)] block mb-1`}></i>
                            <span className="block text-[10px] font-bold text-[var(--text-primary)] leading-tight">{d.label}</span>
                            <span className="block text-[8px] text-[var(--text-muted)] leading-tight mt-0.5">{d.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[9px] text-[var(--text-muted)] leading-snug">
                        Seçilen renge göre metin ve kenarlık renkleri otomatik uyumlanır. Yazdırma ve ön izleme etkilenmez.
                      </p>
                      <SurfaceColorPicker
                        title="Paneller"
                        desc="İçerik, ayarlar ve tüm paneller"
                        value={uiSettings.blockBgColor ?? ''}
                        onChange={(v) => updateSetting('blockBgColor', v)}
                      />
                      <SurfaceColorPicker
                        title="Kenar Çubuğu"
                        desc="Sol menü arka planı"
                        value={uiSettings.sidebarColor ?? ''}
                        onChange={(v) => updateSetting('sidebarColor', v)}
                      />
                      <SurfaceColorPicker
                        title="Üst Çubuk"
                        desc="Logo bloğunun bulunduğu başlık"
                        value={uiSettings.headerColor ?? ''}
                        onChange={(v) => updateSetting('headerColor', v)}
                      />
                    </div>
                  </section>

                  {/* Özel Temalar — kullanıcının kendi görünüm şablonu */}
                  <section className="surface-panel p-3 rounded-xl border border-[var(--border-color)] space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.2em] uppercase flex items-center gap-2">
                        <i className="fa-solid fa-bookmark text-[var(--accent-color)]"></i> Özel Temalarım
                      </h3>
                      <span className="text-[9px] font-bold text-[var(--accent-color)]">
                        {customThemes.length} kayıt
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customThemeName}
                        onChange={(e) => setCustomThemeName(e.target.value)}
                        maxLength={60}
                        placeholder="Tema adı (örn: Sınıfım)"
                        aria-label="Özel tema adı"
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[var(--surface-panel-alt)] border border-[var(--border-color)] text-[11px] font-bold text-[var(--text-primary)] outline-none focus:border-[var(--accent-color)]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveCustomTheme}
                        className="shrink-0 px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider bg-[var(--accent-color)] text-[var(--accent-fg)] hover:opacity-90 transition-opacity"
                      >
                        Kaydet
                      </button>
                    </div>
                    {customThemes.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {customThemes.map((preset) => (
                          <div
                            key={preset.id}
                            className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--surface-panel-alt)] border border-[var(--border-color)]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-5 h-5 rounded-md border border-[var(--border-color)] shrink-0"
                                style={{
                                  background:
                                    preset.sidebarColor || preset.blockBgColor || 'var(--accent-color)',
                                }}
                              ></span>
                              <span className="text-[10px] font-bold text-[var(--text-primary)] truncate">
                                {preset.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleApplyCustomTheme(preset)}
                                aria-label={`${preset.name} temasını uygula`}
                                className="px-2 py-1 rounded-md text-[9px] font-bold text-[var(--accent-color)] bg-[var(--accent-muted)] border border-[var(--accent-color)]/30"
                              >
                                Uygula
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  persistCustomThemes(customThemes.filter((p) => p.id !== preset.id))
                                }
                                aria-label={`${preset.name} temasını sil`}
                                className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                              >
                                <i className="fa-solid fa-trash-can text-[10px]"></i>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Settings Grid */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    {/* Compact Mode */}
                    <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between">
                      <div>
                        <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">Kompakt</h4>
                        <p className="text-[9px] text-[var(--text-muted)] mt-0.5">Sıkıştırılmış düzen</p>
                      </div>
                      <button
                        role="switch"
                        aria-checked={uiSettings.compactMode}
                        aria-label="Kompakt mod"
                        onClick={() => updateSetting('compactMode', !uiSettings.compactMode)}
                        className={`w-10 h-6 rounded-full relative transition-colors ${
                          uiSettings.compactMode ? 'bg-[var(--accent-color)]' : 'bg-[var(--bg-paper)] border border-[var(--border-color)]'
                        }`}
                      >
                        <div
                          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                            uiSettings.compactMode ? 'left-5' : 'left-1 shadow-sm'
                          }`}
                        ></div>
                      </button>
                    </div>

                    {/* Glassmorphism */}
                    <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">Cam</h4>
                        <span className="text-[9px] font-bold text-[var(--accent-color)]">
                          {uiSettings.premiumIntensity}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={uiSettings.premiumIntensity}
                        aria-label="Glassmorphism yoğunluğu"
                        onChange={(e) => updateSetting('premiumIntensity', parseInt(e.target.value))}
                        className="w-full h-1 bg-[var(--bg-paper)] rounded-full appearance-none accent-[var(--accent-color)]"
                      />
                    </div>

                    {/* Border Radius */}
                    <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)] mb-2">Köşe</h4>
                      <div className="flex gap-1">
                        {BORDER_RADII.map((r) => (
                          <button
                            key={r.id}
                            onClick={() => updateSetting('borderRadius', r.id)}
                            aria-label={`Köşe: ${r.label}`}
                            aria-pressed={uiSettings.borderRadius === r.id}
                            className={`flex-1 py-1.5 rounded-lg text-[9px] font-bold transition-all ${
                              uiSettings.borderRadius === r.id
                                ? 'bg-[var(--accent-color)] text-white'
                                : 'bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Animation Level */}
                    <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)] mb-2">Animasyon</h4>
                      <div className="flex gap-1">
                        {ANIMATION_LEVELS.map((a) => (
                          <button
                            key={a.id}
                            onClick={() => updateSetting('animationLevel', a.id)}
                            aria-label={`Animasyon: ${a.label}`}
                            aria-pressed={uiSettings.animationLevel === a.id}
                            className={`flex-1 py-1.5 rounded-lg text-[9px] font-bold transition-all ${
                              uiSettings.animationLevel === a.id
                                ? 'bg-[var(--accent-color)] text-white'
                                : 'bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Typography Tab */}
              {activeTab === 'typography' && (
                <div className="space-y-4" id="panel-typography" role="tabpanel" aria-labelledby="tab-typography">
                  {/* Font Selection */}
                  <section>
                    <h3 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.2em] uppercase mb-2 flex items-center gap-2">
                      <i className="fa-solid fa-font text-[var(--accent-color)]"></i> Yazı Karakteri
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {FONTS.map((f) => (
                        <button
                          key={f.id}
                          onClick={() => updateSetting('fontFamily', f.id)}
                          aria-label={`${f.id} fontunu seç`}
                          aria-pressed={uiSettings.fontFamily === f.id}
                          className={`p-3 text-left rounded-xl border-2 transition-all duration-200 ${
                            uiSettings.fontFamily === f.id
                              ? 'border-[var(--accent-color)] bg-[var(--accent-muted)]'
                              : 'border-[var(--border-color)] hover:border-[var(--accent-color)]/30'
                          }`}
                        >
                          <span className="block text-lg font-medium mb-1 text-[var(--text-primary)]" style={{ fontFamily: f.id }}>
                            Abc 123
                          </span>
                          <h4 className="text-[11px] font-bold uppercase tracking-tight text-[var(--text-primary)]">{f.name}</h4>
                          <p className="text-[9px] text-[var(--text-muted)]">{f.desc}</p>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Font Weight */}
                  <section className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)] mb-2">Yazı Kalınlığı</h4>
                    <div className="flex gap-1">
                      {FONT_WEIGHTS.map((w) => (
                        <button
                          key={w.id}
                          onClick={() => updateSetting('fontWeight', w.id)}
                          aria-label={`Yazı kalınlığı: ${w.label}`}
                          aria-pressed={uiSettings.fontWeight === w.id}
                          className={`flex-1 py-2 rounded-lg text-[10px] font-bold transition-all ${
                            uiSettings.fontWeight === w.id
                              ? 'bg-[var(--accent-color)] text-white'
                              : 'bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                          style={{ fontWeight: w.value as React.CSSProperties['fontWeight'] }}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Line Height */}
                  <section className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">Satır Aralığı</h4>
                      <span className="px-2 py-0.5 bg-[var(--bg-paper)] rounded-md text-[10px] font-bold text-[var(--accent-color)] border border-[var(--border-color)]">
                        {uiSettings.lineHeight.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1.0"
                      max="2.5"
                      step="0.1"
                      value={uiSettings.lineHeight}
                      aria-label="Satır aralığı"
                      onChange={(e) => updateSetting('lineHeight', parseFloat(e.target.value))}
                      className="w-full h-1 bg-[var(--bg-paper)] rounded-full appearance-none accent-[var(--accent-color)]"
                    />
                  </section>
                </div>
              )}

              {/* Accessibility Tab */}
              {activeTab === 'accessibility' && (
                <div className="space-y-3" id="panel-accessibility" role="tabpanel" aria-labelledby="tab-accessibility">
                  <h3 className="text-[10px] font-bold text-[var(--text-muted)] tracking-[0.2em] uppercase mb-2 flex items-center gap-2">
                    <i className="fa-solid fa-universal-access text-[var(--accent-color)]"></i> Erişilebilirlik
                  </h3>

                  {/* System Scale */}
                  <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">Sistem Ölçeği</h4>
                      <span className="text-[9px] font-bold text-[var(--accent-color)]">
                        %{Math.round(uiSettings.fontSizeScale * 100)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.8"
                      max="1.5"
                      step="0.05"
                      value={uiSettings.fontSizeScale}
                      aria-label="Sistem ölçeği"
                      onChange={(e) => updateSetting('fontSizeScale', parseFloat(e.target.value))}
                      className="w-full h-1 bg-[var(--bg-paper)] rounded-full appearance-none accent-[var(--accent-color)]"
                    />
                  </div>

                  {/* Wide Letter Spacing */}
                  <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">Geniş Harf Aralığı</h4>
                      <p className="text-[9px] text-[var(--text-muted)] mt-0.5">Harf karışıklığını önler</p>
                    </div>
                    <button
                      role="switch"
                      aria-checked={uiSettings.letterSpacing === 'wide'}
                      aria-label="Geniş harf aralığı"
                      onClick={() =>
                        updateSetting('letterSpacing', uiSettings.letterSpacing === 'wide' ? 'normal' : 'wide')
                      }
                      className={`w-10 h-6 rounded-full relative transition-colors ${
                        uiSettings.letterSpacing === 'wide'
                          ? 'bg-[var(--accent-color)]'
                          : 'bg-[var(--bg-paper)] border border-[var(--border-color)]'
                      }`}
                    >
                      <div
                        className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                          uiSettings.letterSpacing === 'wide' ? 'left-5' : 'left-1 shadow-sm'
                        }`}
                      ></div>
                    </button>
                  </div>

                  {/* Saturation */}
                  <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">Renk Doygunluğu</h4>
                      <span className="text-[9px] font-bold text-[var(--accent-color)]">{uiSettings.saturation}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={uiSettings.saturation}
                      aria-label="Renk doygunluğu"
                      onChange={(e) => updateSetting('saturation', parseInt(e.target.value))}
                      className="w-full h-1 bg-[var(--bg-paper)] rounded-full appearance-none accent-[var(--accent-color)]"
                    />
                  </div>

                  {/* Dynamic Contrast */}
                  <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">Dinamik Kontrast</h4>
                      <span className="text-[9px] font-bold text-[var(--accent-color)]">+{uiSettings.contrastLevel}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="50"
                      step="5"
                      value={uiSettings.contrastLevel}
                      aria-label="Dinamik kontrast"
                      onChange={(e) => updateSetting('contrastLevel', parseInt(e.target.value))}
                      className="w-full h-1 bg-[var(--bg-paper)] rounded-full appearance-none accent-[var(--accent-color)]"
                    />
                  </div>

                  {/* Color blindness mode */}
                  <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)] mb-2">Renk Körlüğü Filtresi</h4>
                    <div className="flex gap-1 flex-wrap">
                      {(
                        [
                          { id: 'none', label: 'Yok' },
                          { id: 'protanopia', label: 'Protanopi' },
                          { id: 'deuteranopia', label: 'Deuteranopi' },
                          { id: 'tritanopia', label: 'Tritanopi' },
                          { id: 'achromatopsia', label: 'Akromatopsi' },
                        ] as { id: NonNullable<UiSettings['colorBlindnessMode']>; label: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          onClick={() => updateSetting('colorBlindnessMode', m.id)}
                          aria-pressed={uiSettings.colorBlindnessMode === m.id}
                          className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all ${
                            uiSettings.colorBlindnessMode === m.id
                              ? 'bg-[var(--accent-color)] text-white'
                              : 'bg-[var(--bg-paper)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Reading ruler */}
                  <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">Okuma Cetveli</h4>
                      <p className="text-[9px] text-[var(--text-muted)] mt-0.5">İmleci takip eden vurgu bandı</p>
                    </div>
                    <button
                      role="switch"
                      aria-checked={!!uiSettings.readingRuler}
                      aria-label="Okuma cetveli"
                      onClick={() => updateSetting('readingRuler', !uiSettings.readingRuler)}
                      className={`w-10 h-6 rounded-full relative transition-colors ${
                        uiSettings.readingRuler ? 'bg-[var(--accent-color)]' : 'bg-[var(--bg-paper)] border border-[var(--border-color)]'
                      }`}
                    >
                      <div
                        className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                          uiSettings.readingRuler ? 'left-5' : 'left-1 shadow-sm'
                        }`}
                      ></div>
                    </button>
                  </div>

                  {/* Auto OS settings */}
                  <div className="p-3 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-color)] flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-[11px] uppercase text-[var(--text-primary)]">OS Tercihlerini Uygula</h4>
                      <p className="text-[9px] text-[var(--text-muted)] mt-0.5">Hareket/kontrast tercihlerini otomatik uygula</p>
                    </div>
                    <button
                      role="switch"
                      aria-checked={!!uiSettings.autoOsSettings}
                      aria-label="OS tercihlerini uygula"
                      onClick={() => updateSetting('autoOsSettings', !uiSettings.autoOsSettings)}
                      className={`w-10 h-6 rounded-full relative transition-colors ${
                        uiSettings.autoOsSettings ? 'bg-[var(--accent-color)]' : 'bg-[var(--bg-paper)] border border-[var(--border-color)]'
                      }`}
                    >
                      <div
                        className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                          uiSettings.autoOsSettings ? 'left-5' : 'left-1 shadow-sm'
                        }`}
                      ></div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-4 py-2 border-t border-[var(--border-color)] bg-[var(--bg-secondary)]">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleReset}
                  className="py-1.5 px-3 rounded-lg text-[9px] font-bold text-rose-500 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all uppercase tracking-widest"
                  aria-label="Tüm ayarları varsayılana döndür"
                >
                  Varsayılana Dön
                </button>
                <button
                  onClick={() => window.print()}
                  className="py-1.5 px-3 rounded-lg text-[9px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-paper)] border border-transparent hover:border-[var(--border-color)] transition-all uppercase tracking-widest"
                  aria-label="Yazdırma önizleme"
                >
                  Yazdır
                </button>
                <button
                  onClick={() => {
                    const blob = new Blob(
                      [JSON.stringify({ theme, uiSettings, customThemes }, null, 2)],
                      { type: 'application/json' }
                    );
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'appearance-settings.json';
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="py-1.5 px-3 rounded-lg text-[9px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-paper)] border border-transparent hover:border-[var(--border-color)] transition-all uppercase tracking-widest"
                  aria-label="Ayarları dışa aktar"
                >
                  Dışa Aktar
                </button>
                <label className="py-1.5 px-3 rounded-lg text-[9px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-paper)] border border-transparent hover:border-[var(--border-color)] transition-all uppercase tracking-widest cursor-pointer">
                  İçe Aktar
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        try {
                          const parsed = JSON.parse(String(reader.result));
                          if (parsed?.uiSettings) onUpdateUiSettings(parsed.uiSettings);
                          if (parsed?.theme) onUpdateTheme(parsed.theme);
                          if (parsed?.customThemes) {
                            const imported = parseCustomThemes(parsed.customThemes);
                            if (imported.length > 0) {
                              const merged = [...customThemes];
                              imported.forEach((p) => {
                                if (!merged.some((m) => m.id === p.id)) merged.push(p);
                              });
                              persistCustomThemes(merged);
                            }
                          }
                        } catch {
                          /* ignore */
                        }
                      };
                      reader.readAsText(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              {isAdmin && (
                <button
                  onClick={() => {
                    try {
                      localStorage.setItem('bdmind-admin-default-theme', theme);
                      localStorage.setItem('bdmind-admin-default-ui', JSON.stringify(uiSettings));
                    } catch {
                      /* ignore */
                    }
                  }}
                  className="py-1.5 px-3 rounded-lg text-[9px] font-bold text-[var(--accent-color)] hover:bg-[var(--accent-muted)] border border-transparent hover:border-[var(--accent-color)]/20 transition-all uppercase tracking-widest"
                  aria-label="Varsayılan tema olarak kaydet"
                >
                  Varsayılan Yap
                </button>
              )}
              <span className="text-[9px] text-[var(--text-muted)]">
                {THEME_GROUPS.reduce((acc, g) => acc + g.themes.length, 0)} tema · 11 ayar
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
