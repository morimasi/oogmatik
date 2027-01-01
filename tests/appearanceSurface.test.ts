import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  contrastRatio,
  deriveSurfacePalette,
  normalizeHexColor,
  parseHexColor,
} from '../src/utils/colorContrast';
import {
  buildSurfaceOverrides,
  PANEL_COLOR_VARS,
  PANEL_TEXT_VARS,
} from '../src/utils/appearanceSurfaces';
import {
  createCustomTheme,
  parseCustomThemes,
  sanitizeCustomTheme,
  serializeCustomThemes,
} from '../src/utils/themeCustomization';

const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), 'utf8');

describe('colorContrast — özel blok rengi otomatik uyumu', () => {
  it('hex renkleri normalleştirir ve geçersizleri reddeder', () => {
    expect(normalizeHexColor('#abc')).toBe('#AABBCC');
    expect(normalizeHexColor('#123456')).toBe('#123456');
    expect(normalizeHexColor('red')).toBeNull();
    expect(normalizeHexColor('')).toBeNull();
    expect(parseHexColor('#ffffff')).toEqual({ r: 255, g: 255, b: 255 });
  });

  it('açık zeminde koyu metin seçer ve AA kontrastını geçer', () => {
    const palette = deriveSurfacePalette('#ffffff');
    expect(palette).not.toBeNull();
    expect(palette?.isDark).toBe(false);
    expect(palette?.primary).toBe('#0f172a');
    expect(palette?.contrast).toBeGreaterThanOrEqual(4.5);
    expect(palette?.meetsAA).toBe(true);
  });

  it('koyu zeminde açık metin seçer ve AA kontrastını geçer', () => {
    const palette = deriveSurfacePalette('#1e293b');
    expect(palette?.isDark).toBe(true);
    expect(palette?.primary).toBe('#f8fafc');
    expect(palette?.contrast).toBeGreaterThanOrEqual(4.5);
    expect(palette?.meetsAA).toBe(true);
  });

  it('kontrast oranı hesaplar, geçersiz renkte 1 döner', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('nope', '#ffffff')).toBe(1);
  });
});

describe('appearanceSurfaces — panel, kenar çubuğu ve üst çubuk ayrı renkler', () => {
  it('panel rengi seçilince tüm panel yüzeylerini ve metin rengini ayarlar', () => {
    const result = buildSurfaceOverrides({ blockBgColor: '#0f172a' });
    expect(result.panelCustom).toBe(true);
    expect(result.rootVars['--surface-panel']).toBe('#0F172A');
    expect(result.rootVars['--bg-paper']).toBe('#0F172A');
    expect(result.rootVars['--text-primary']).toBe('#f8fafc');
    expect(result.rootVars['--border-color']).toBeTruthy();
    expect(result.sidebarCustom).toBe(false);
    expect(result.rootVars['--surface-sidebar']).toBe('#0F172A');
  });

  it('kenar çubuğu ve üst çubuk için ayrı renkler bağımsız çalışır', () => {
    const result = buildSurfaceOverrides({
      blockBgColor: '#ffffff',
      sidebarColor: '#1e293b',
      headerColor: '#fef3c7',
    });
    expect(result.sidebarCustom).toBe(true);
    expect(result.headerCustom).toBe(true);
    expect(result.rootVars['--surface-sidebar']).toBe('#1E293B');
    expect(result.rootVars['--surface-header']).toBe('#FEF3C7');
    expect(result.sidebarVars['--sidebar-fg']).toBe('#f8fafc');
    expect(result.headerVars['--header-fg']).toBe('#0f172a');
    expect(result.rootVars['--text-primary']).toBe('#0f172a');
  });

  it('renk seçilmezse temizlenecek değişkenleri döner', () => {
    const result = buildSurfaceOverrides({});
    expect(result.panelCustom).toBe(false);
    expect(result.rootVarsToClear).toEqual(
      expect.arrayContaining([...PANEL_COLOR_VARS, ...PANEL_TEXT_VARS, '--surface-sidebar', '--surface-header'])
    );
    expect(Object.keys(result.rootVars)).toHaveLength(0);
    expect(result.sidebarVars['--sidebar-fg']).toBe('');
  });

  it('geçersiz renkler yok sayılır', () => {
    const result = buildSurfaceOverrides({ blockBgColor: 'invalid', sidebarColor: '#xyz' });
    expect(result.panelCustom).toBe(false);
    expect(result.sidebarCustom).toBe(false);
  });
});

describe('themeCustomization — özel tema şablonları', () => {
  it('mevcut görünümden şablon oluşturur ve doğrulanmış halde geri okur', () => {
    const preset = createCustomTheme('Sınıfım', 'sapphire-mid', {
      blockDesign: 'gradient',
      blockBgColor: '#abc',
      sidebarColor: '#0f172a',
      headerColor: '',
    });
    expect(preset.name).toBe('Sınıfım');
    expect(preset.blockBgColor).toBe('#AABBCC');
    expect(preset.sidebarColor).toBe('#0F172A');
    expect(preset.blockDesign).toBe('gradient');

    const parsed = parseCustomThemes(JSON.parse(serializeCustomThemes([preset])));
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toEqual(preset);
  });

  it('bozuk kayıtları atar, kimliğe göre tekilleştirir ve geçersiz tasarımı varsayılana çeker', () => {
    expect(sanitizeCustomTheme(null)).toBeNull();
    expect(sanitizeCustomTheme({ id: 'x', name: '', baseTheme: 'light' })).toBeNull();
    const cleaned = sanitizeCustomTheme({
      id: 'a',
      name: '  Deneme  ',
      baseTheme: 'light',
      blockDesign: 'bilinmeyen',
      blockBgColor: 'bad',
      sidebarColor: '#123',
      headerColor: null,
    });
    expect(cleaned?.name).toBe('Deneme');
    expect(cleaned?.blockDesign).toBe('theme');
    expect(cleaned?.blockBgColor).toBe('');
    expect(cleaned?.sidebarColor).toBe('#112233');
    expect(cleaned?.headerColor).toBe('');

    const list = parseCustomThemes([
      { id: 'a', name: 'Bir', baseTheme: 'light' },
      { id: 'a', name: 'İki', baseTheme: 'light' },
      { id: '', name: 'Yok', baseTheme: 'light' },
    ]);
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Bir');
  });
});

describe('tema, blok ve yazdırma izolasyonu CSS kuralları', () => {
  const tokensCss = read('src/styles/theme-tokens.css');
  const tailwindCss = read('src/styles/tailwind.css');
  const settingsModal = read('src/components/SettingsModal.tsx');

  it('kenar çubuğu ve üst çubuk ayrı yüzey tokenları tanımlar', () => {
    expect(tokensCss).toContain('--surface-sidebar:');
    expect(tokensCss).toContain('--surface-header:');
    expect(tailwindCss).toContain('.surface-sidebar');
    expect(tailwindCss).toContain('.surface-header');
    expect(tailwindCss).toContain('html[data-sidebar-custom] .surface-sidebar');
    expect(tailwindCss).toContain('html[data-header-custom] .surface-header');
  });

  it('panel tasarım sınıfları ve yazdırmada blur sıfırlama vardır', () => {
    for (const design of ['theme', 'solid', 'gradient', 'elevated', 'glass']) {
      expect(tailwindCss).toContain(`.panel-design-${design}`);
    }
    const printBlock = tailwindCss.slice(tailwindCss.lastIndexOf('@media print'));
    expect(printBlock).toContain('backdrop-filter: none !important');
  });

  it('ön izleme yüzeyi özel blok rengi ve metin ayarından etkilenmez', () => {
    expect(tokensCss).toContain('.preview-surface,');
    expect(tokensCss).toContain('--surface-panel: #ffffff !important');
    expect(tokensCss).toContain('--text-primary: #0f172a !important');
    expect(tokensCss).toContain('--border-color: rgba(0, 0, 0, 0.12) !important');
    expect(tokensCss).toContain('.preview-surface :is(.surface-panel');
  });

  it('çalışma kağıdı (yazdırma) izolasyonu ve köprü kapsam dışılığı korunur', () => {
    expect(tailwindCss).toContain('.worksheet-page {');
    expect(tailwindCss).toContain('--surface-glass: none !important');
    expect(tailwindCss).toContain(':not(.text-white, .worksheet-page, .worksheet-page *, .preview-surface, .preview-surface *)');
    expect(tailwindCss).toContain('background-image: none !important');
  });

  it('yarı saydam panel sınıfları tema yüzeyine bağlanır', () => {
    expect(tailwindCss).toContain('YARI SAYDAM PANEL YÜZEYLERİ');
    expect(tailwindCss).toContain('[class~="bg-white/40"]');
    expect(tailwindCss).toContain('[class~="dark:bg-black/20"]');
    expect(tailwindCss).toContain('background-color: var(--surface-panel-alt);');
  });

  it('yarı saydam açık nötr sınıflar, hover renkleri ve koyu hex paneller bağlanır', () => {
    expect(tailwindCss).toContain('Yarı saydam açık nötr zeminler');
    expect(tailwindCss).toContain('[class^="bg-zinc-50/"]');
    expect(tailwindCss).toContain('.bg-zinc-300');
    expect(tailwindCss).toContain('[class~="hover:bg-zinc-50"]');
    expect(tailwindCss).toContain('Koyu temalarda sabit koyu hex paneller');
    expect(tailwindCss).toContain('bg-[#0f1115]');
    expect(tailwindCss).toContain('background-color: var(--bg-primary);');
  });

  it('sabit Tailwind renk aileleri tema token köprüsüne bağlanır', () => {
    const bridgeCss = read('src/styles/theme-bridge.css');
    const entry = read('src/index.tsx');
    expect(entry).toContain("import './styles/theme-bridge.css';");
    expect(bridgeCss).toContain('[class~="bg-indigo-600"]');
    expect(bridgeCss).toContain('background-color: var(--accent-color);');
    expect(bridgeCss).toContain('color: var(--text-muted);');
    expect(bridgeCss).toContain('var(--success-color)');
    expect(bridgeCss).toContain('var(--warning-color)');
    expect(bridgeCss).toContain('var(--danger-color)');
    expect(bridgeCss).toContain(':not(.worksheet-page, .worksheet-page *, .preview-surface, .preview-surface *)');
    expect(bridgeCss).not.toMatch(/worksheet-page\)\s*\{/);
    expect(tokensCss).toContain('--success-color:');
    expect(tokensCss).toContain('--warning-color:');
    expect(tokensCss).toContain('--danger-color:');
  });

  it('ayarlar paneli saydam blur olmadan canlı tema değişimini gösterir', () => {
    expect(settingsModal).not.toContain('bg-black/60 backdrop-blur-xl');
    expect(settingsModal).toContain('bg-black/30');
    expect(settingsModal).toContain('Canlı Yüzey Önizleme');
    expect(settingsModal).toContain('Özel Temalarım');
  });
});
