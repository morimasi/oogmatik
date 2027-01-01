import { deriveSurfacePalette, normalizeHexColor } from './colorContrast';

/**
 * Özel blok yüzey rengi ayarlarını CSS değişkenlerine çevirir.
 * - Paneller: tüm uygulama panelleri (--surface-panel, --bg-paper, ...)
 * - Kenar çubuğu: yalnızca sol kenar çubuğu (--surface-sidebar)
 * - Üst çubuk: logo bloğunu içeren başlık (--surface-header)
 * Dosya sistemi/DOM'a dokunmaz; useGlobalSettings ve testler kullanır.
 */

export interface SurfaceOverrideInput {
  blockBgColor?: string;
  sidebarColor?: string;
  headerColor?: string;
}

export interface SurfaceOverrideResult {
  panelCustom: boolean;
  sidebarCustom: boolean;
  headerCustom: boolean;
  rootVars: Record<string, string>;
  rootVarsToClear: string[];
  sidebarVars: Record<string, string>;
  headerVars: Record<string, string>;
}

export const PANEL_COLOR_VARS = [
  '--bg-paper',
  '--surface-panel',
  '--surface-panel-alt',
  '--surface-chrome',
  '--surface-glass',
  '--surface-elevated',
] as const;

export const PANEL_TEXT_VARS = [
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--border-color',
] as const;

export const SIDEBAR_SURFACE_VAR = '--surface-sidebar';
export const HEADER_SURFACE_VAR = '--surface-header';

export const SIDEBAR_VARS = [
  '--sidebar-fg',
  '--sidebar-fg-secondary',
  '--sidebar-fg-muted',
  '--sidebar-border',
] as const;

export const HEADER_VARS = [
  '--header-fg',
  '--header-fg-secondary',
  '--header-fg-muted',
  '--header-border',
] as const;

export function buildSurfaceOverrides(input: SurfaceOverrideInput): SurfaceOverrideResult {
  const panel = normalizeHexColor(input.blockBgColor);
  const sidebar = normalizeHexColor(input.sidebarColor);
  const header = normalizeHexColor(input.headerColor);

  const rootVars: Record<string, string> = {};
  const rootVarsToClear: string[] = [];
  const sidebarVars: Record<string, string> = {};
  const headerVars: Record<string, string> = {};

  const panelPalette = panel ? deriveSurfacePalette(panel) : null;

  if (panel && panelPalette) {
    rootVars['--bg-paper'] = panel;
    rootVars['--surface-panel'] = panel;
    rootVars['--surface-chrome'] = panel;
    rootVars['--surface-panel-alt'] = `color-mix(in srgb, ${panel} 88%, #ffffff)`;
    rootVars['--surface-glass'] = `color-mix(in srgb, ${panel} 80%, transparent)`;
    rootVars['--surface-elevated'] = `color-mix(in srgb, ${panel} 92%, #ffffff)`;
    rootVars['--text-primary'] = panelPalette.primary;
    rootVars['--text-secondary'] = panelPalette.secondary;
    rootVars['--text-muted'] = panelPalette.muted;
    rootVars['--border-color'] = panelPalette.border;
  } else {
    rootVarsToClear.push(...PANEL_COLOR_VARS, ...PANEL_TEXT_VARS);
  }

  const sidebarPalette = sidebar ? deriveSurfacePalette(sidebar) : null;
  if (sidebar && sidebarPalette) {
    rootVars[SIDEBAR_SURFACE_VAR] = sidebar;
    sidebarVars['--sidebar-fg'] = sidebarPalette.primary;
    sidebarVars['--sidebar-fg-secondary'] = sidebarPalette.secondary;
    sidebarVars['--sidebar-fg-muted'] = sidebarPalette.muted;
    sidebarVars['--sidebar-border'] = sidebarPalette.border;
  } else {
    sidebarVars['--sidebar-fg'] = '';
    sidebarVars['--sidebar-fg-secondary'] = '';
    sidebarVars['--sidebar-fg-muted'] = '';
    sidebarVars['--sidebar-border'] = '';
    if (panel) {
      rootVars[SIDEBAR_SURFACE_VAR] = panel;
    } else {
      rootVarsToClear.push(SIDEBAR_SURFACE_VAR);
    }
  }

  const headerPalette = header ? deriveSurfacePalette(header) : null;
  if (header && headerPalette) {
    rootVars[HEADER_SURFACE_VAR] = header;
    headerVars['--header-fg'] = headerPalette.primary;
    headerVars['--header-fg-secondary'] = headerPalette.secondary;
    headerVars['--header-fg-muted'] = headerPalette.muted;
    headerVars['--header-border'] = headerPalette.border;
  } else {
    headerVars['--header-fg'] = '';
    headerVars['--header-fg-secondary'] = '';
    headerVars['--header-fg-muted'] = '';
    headerVars['--header-border'] = '';
    if (panel) {
      rootVars[HEADER_SURFACE_VAR] = panel;
    } else {
      rootVarsToClear.push(HEADER_SURFACE_VAR);
    }
  }

  return {
    panelCustom: Boolean(panel),
    sidebarCustom: Boolean(sidebar),
    headerCustom: Boolean(header),
    rootVars,
    rootVarsToClear,
    sidebarVars,
    headerVars,
  };
}
