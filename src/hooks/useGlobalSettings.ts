import { useEffect } from 'react';
import { UiSettings, AppTheme } from '../types';

const DARK_THEMES: AppTheme[] = [
    'dark',
    'anthracite',
    'space',
    'anthracite-gold',
    'anthracite-cyber',
    'oled-black',
    'ocean',
    'nature',
    'slate-pro',
    'midnight',
    'graphite',
    'anthracite-pro',
];

const isDarkTheme = (t: AppTheme): boolean =>
    DARK_THEMES.includes(t) || (t.includes('anthracite') && t !== 'anthracite-light' && t !== 'anthracite-light-hc');

export const useGlobalSettings = (
    uiSettings: UiSettings,
    theme: AppTheme,
    sidebarWidth: number
) => {
    // Apply UI settings to document root when they change
    useEffect(() => {
        document.documentElement.style.setProperty('--app-font-family', uiSettings.fontFamily);
        document.documentElement.style.setProperty('--app-font-size-scale', uiSettings.fontSizeScale.toString());
        document.documentElement.style.setProperty('--app-line-height', uiSettings.lineHeight.toString());
        document.documentElement.style.setProperty('--app-letter-spacing', uiSettings.letterSpacing === 'wide' ? '0.05em' : 'normal');

        // Font weight mapping: thin=300, normal=400, medium=500, bold=700, black=900
        const weightMap: Record<string, string> = { thin: '300', normal: '400', medium: '500', bold: '700', black: '900' };
        document.documentElement.style.setProperty('--app-font-weight', weightMap[uiSettings.fontWeight] || '400');
        document.documentElement.style.setProperty('--app-saturation', `${uiSettings.saturation}%`);
        document.documentElement.style.setProperty('--app-contrast', `${100 + uiSettings.contrastLevel}%`);

        if (uiSettings.compactMode) {
            document.documentElement.classList.add('ui-compact');
        } else {
            document.documentElement.classList.remove('ui-compact');
        }

        // Apply premium intensity (glass blur effect)
        const blurValue = (uiSettings.premiumIntensity / 100) * 20; // Max 20px blur
        document.documentElement.style.setProperty('--premium-blur', `${blurValue}px`);
        document.documentElement.style.setProperty('--surface-glass-blur', `${blurValue}px`);
        document.documentElement.style.setProperty('--blur-premium', `${blurValue}px`);
        document.documentElement.style.setProperty(
            '--premium-opacity', 
            `${0.5 + (uiSettings.premiumIntensity / 100) * 0.4}`
        );

        const radiusMap: Record<string, string> = {
            none: '0px',
            sm: '0.375rem',
            xl: '1rem',
            full: '9999px',
        };
        document.documentElement.style.setProperty(
            '--app-border-radius',
            radiusMap[uiSettings.borderRadius ?? 'xl'] ?? '1rem'
        );

        const animationLevel = uiSettings.animationLevel ?? 'full';
        document.documentElement.classList.toggle('motion-reduce', animationLevel === 'none');
        document.documentElement.classList.toggle('motion-reduced', animationLevel === 'reduced');

        // Color blindness filter class
        ['colorblind-protanopia', 'colorblind-deuteranopia', 'colorblind-tritanopia', 'colorblind-achromatopsia'].forEach((c) =>
            document.documentElement.classList.remove(c)
        );
        const cb = uiSettings.colorBlindnessMode;
        if (cb && cb !== 'none') {
            document.documentElement.classList.add(`colorblind-${cb}`);
        }

        // Panel/blok tasarımı
        const design = uiSettings.blockDesign ?? 'theme';
        ['theme', 'solid', 'glass', 'gradient', 'elevated'].forEach((d) =>
            document.documentElement.classList.remove(`panel-design-${d}`)
        );
        document.documentElement.classList.add(`panel-design-${design}`);

        // Özel blok arka plan rengi — tüm panel yüzeylerine uygulanır
        const customBg = (uiSettings.blockBgColor ?? '').trim();
        const validHex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(customBg);
        const colorVars = [
            '--bg-paper',
            '--surface-panel',
            '--surface-panel-alt',
            '--surface-chrome',
            '--surface-glass',
            '--surface-elevated',
        ];
        if (validHex) {
            const expanded = customBg.length === 4
                ? `#${customBg[1]}${customBg[1]}${customBg[2]}${customBg[2]}${customBg[3]}${customBg[3]}`
                : customBg;
            document.documentElement.style.setProperty('--bg-paper', expanded);
            document.documentElement.style.setProperty('--surface-panel', expanded);
            document.documentElement.style.setProperty('--surface-chrome', expanded);
            document.documentElement.style.setProperty('--surface-panel-alt', `color-mix(in srgb, ${expanded} 88%, #ffffff)`);
            document.documentElement.style.setProperty('--surface-glass', `color-mix(in srgb, ${expanded} 80%, transparent)`);
            document.documentElement.style.setProperty('--surface-elevated', `color-mix(in srgb, ${expanded} 92%, #ffffff)`);
        } else {
            colorVars.forEach((v) => document.documentElement.style.removeProperty(v));
        }

        // Reading ruler
        if (uiSettings.readingRuler) {
            document.documentElement.classList.add('reading-ruler');
        } else {
            document.documentElement.classList.remove('reading-ruler');
        }
    }, [uiSettings]);

    // OS preference auto-apply
    useEffect(() => {
        if (!uiSettings.autoOsSettings) {
            document.documentElement.classList.remove('high-contrast');
            return;
        }
        const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const mqContrast = window.matchMedia('(prefers-contrast: high)');
        const apply = () => {
            const reduce = mqMotion.matches || uiSettings.animationLevel === 'none';
            document.documentElement.classList.toggle('motion-reduce', reduce);
            document.documentElement.classList.toggle('high-contrast', mqContrast.matches);
        };
        apply();
        mqMotion.addEventListener('change', apply);
        mqContrast.addEventListener('change', apply);
        return () => {
            mqMotion.removeEventListener('change', apply);
            mqContrast.removeEventListener('change', apply);
        };
    }, [uiSettings.autoOsSettings, uiSettings.animationLevel]);

    // Reading ruler mouse tracking
    useEffect(() => {
        if (!uiSettings.readingRuler) return;
        const handler = (e: MouseEvent) => {
            document.documentElement.style.setProperty('--reading-ruler-y', `${e.clientY}px`);
        };
        window.addEventListener('mousemove', handler);
        return () => window.removeEventListener('mousemove', handler);
    }, [uiSettings.readingRuler]);

    // Handle basic dark/light theme classes
    useEffect(() => {
        if (isDarkTheme(theme)) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }

        // Remove old theme classes
        document.documentElement.className = document.documentElement.className
            .split(' ')
            .filter((c) => !c.startsWith('theme-') && c !== 'dark' && c !== 'ui-compact' && c !== 'printing-forced-light')
            .join(' ');

        // Add new theme classes
        if (isDarkTheme(theme)) document.documentElement.classList.add('dark');
        if (uiSettings.compactMode) document.documentElement.classList.add('ui-compact');
        document.documentElement.classList.add(`theme-${theme}`);
    }, [theme, uiSettings.compactMode]);

    // Sidebar width
    useEffect(() => {
        document.documentElement.style.setProperty('--sidebar-width', `${sidebarWidth}px`);
    }, [sidebarWidth]);

    // Print trigger - force light theme before print, restore after
    useEffect(() => {
        const handleBeforePrint = () => {
            document.documentElement.classList.add('printing-forced-light');
            document.documentElement.classList.remove('dark');
            document.body.style.filter = 'none';
        };

        const handleAfterPrint = () => {
            document.documentElement.classList.remove('printing-forced-light');
            if (isDarkTheme(theme)) {
                document.documentElement.classList.add('dark');
            }
            document.body.style.filter = '';
        };

        window.addEventListener('beforeprint', handleBeforePrint);
        window.addEventListener('afterprint', handleAfterPrint);

        return () => {
            window.removeEventListener('beforeprint', handleBeforePrint);
            window.removeEventListener('afterprint', handleAfterPrint);
        };
    }, [theme]);
};
