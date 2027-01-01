import type { AppTheme, BlockDesign, UiSettings } from '../types';
import { normalizeHexColor } from './colorContrast';

/**
 * Kullanıcının kendi görünüm şablonunu (tema + blok ayarları) kaydetmesi için
 * yardımcılar. Saf fonksiyonlar; localStorage erişimi çağıran taraftadır.
 */

export interface CustomThemePreset {
  id: string;
  name: string;
  baseTheme: AppTheme;
  blockDesign: BlockDesign;
  blockBgColor: string;
  sidebarColor: string;
  headerColor: string;
  createdAt: string;
}

export const CUSTOM_THEMES_STORAGE_KEY = 'bdmind-custom-themes';

const BLOCK_DESIGNS: BlockDesign[] = ['theme', 'solid', 'glass', 'gradient', 'elevated'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asTrimmedString = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const asColor = (value: unknown): string => normalizeHexColor(asTrimmedString(value)) ?? '';

function asBlockDesign(value: unknown): BlockDesign {
  const raw = asTrimmedString(value) as BlockDesign;
  return BLOCK_DESIGNS.includes(raw) ? raw : 'theme';
}

/** Dışarıdan gelen tek kaydı güvenli biçimde doğrular; bozuksa null döner. */
export function sanitizeCustomTheme(input: unknown): CustomThemePreset | null {
  if (!isRecord(input)) return null;
  const id = asTrimmedString(input.id);
  const name = asTrimmedString(input.name);
  const baseTheme = asTrimmedString(input.baseTheme);
  if (!id || !name || !baseTheme) return null;
  return {
    id,
    name: name.slice(0, 60),
    baseTheme: baseTheme as AppTheme,
    blockDesign: asBlockDesign(input.blockDesign),
    blockBgColor: asColor(input.blockBgColor),
    sidebarColor: asColor(input.sidebarColor),
    headerColor: asColor(input.headerColor),
    createdAt: asTrimmedString(input.createdAt) || new Date().toISOString(),
  };
}

/** JSON dizisini doğrular; geçersiz kayıtları atar ve kimliğe göre tekilleştirir. */
export function parseCustomThemes(raw: unknown): CustomThemePreset[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: CustomThemePreset[] = [];
  for (const item of raw) {
    const parsed = sanitizeCustomTheme(item);
    if (!parsed || seen.has(parsed.id)) continue;
    seen.add(parsed.id);
    result.push(parsed);
  }
  return result;
}

export function createCustomTheme(
  name: string,
  baseTheme: AppTheme,
  uiSettings: Pick<UiSettings, 'blockDesign' | 'blockBgColor' | 'sidebarColor' | 'headerColor'>
): CustomThemePreset {
  const trimmed = name.trim();
  const fallback = `Temam ${new Date().toLocaleDateString('tr-TR')}`;
  const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    name: (trimmed || fallback).slice(0, 60),
    baseTheme,
    blockDesign: uiSettings.blockDesign ?? 'theme',
    blockBgColor: normalizeHexColor(uiSettings.blockBgColor) ?? '',
    sidebarColor: normalizeHexColor(uiSettings.sidebarColor) ?? '',
    headerColor: normalizeHexColor(uiSettings.headerColor) ?? '',
    createdAt: new Date().toISOString(),
  };
}

export function serializeCustomThemes(presets: CustomThemePreset[]): string {
  return JSON.stringify(presets);
}
