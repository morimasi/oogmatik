import * as opentypeNamespace from 'opentype.js';
import {
  PHOSPHOR_ICONS,
  PHOSPHOR_ICON_NAMES,
  type PhosphorIconName,
} from './assets/phosphorIcons';

/**
 * Vektör varlık kaydı — senkron erişilebilir font ve ikon önbelleği.
 *
 * `buildHybridDocument()` **senkron** çalışmak zorundadır. Bu yüzden TTF font
 * verisi uygulama açılışında (tarayıcıda `fetch`, testlerde `fs.readFileSync`)
 * bir kez önceden yüklenir; üreticiler `getLexendFont()` ile anında erişir.
 *
 * Font hazır değilse üreticiler güvenli fallback'e (kesikli `Textbox`) düşer;
 * akış asla bloklanmaz ve boş sayfa oluşmaz.
 */

export interface OpenTypeFontLike {
  unitsPerEm: number;
  getAdvanceWidth(text: string, fontSize: number): number;
  getPath(text: string, x: number, y: number, fontSize: number): { toPathData(decimals?: number): string };
}

interface OpentypeModuleLike {
  parse: (buffer: ArrayBuffer) => OpenTypeFontLike;
}

const resolveOpentype = (): OpentypeModuleLike | null => {
  const namespace = opentypeNamespace as unknown as {
    parse?: (buffer: ArrayBuffer) => OpenTypeFontLike;
    default?: OpentypeModuleLike;
  };
  if (typeof namespace.parse === 'function') return { parse: namespace.parse };
  if (namespace.default && typeof namespace.default.parse === 'function') return namespace.default;
  return null;
};

let cachedFont: OpenTypeFontLike | null = null;
let cachedBase64: string | null = null;
let cachedSource: string | null = null;
const listeners = new Set<(ready: boolean) => void>();

const notify = (): void => {
  listeners.forEach((listener) => {
    try {
      listener(!!cachedFont);
    } catch {
      // Dinleyici hatası önbelleği bozmaz.
    }
  });
};

const toBase64 = (buffer: ArrayBuffer): string | undefined => {
  try {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let index = 0; index < bytes.byteLength; index += 1) {
      binary += String.fromCharCode(bytes[index]);
    }
    if (typeof btoa === 'function') return btoa(binary);
    type BufferLike = { from: (input: string, encoding: string) => { toString: (enc: string) => string } };
    const maybeBuffer = (globalThis as unknown as { Buffer?: BufferLike }).Buffer;
    if (maybeBuffer) return maybeBuffer.from(binary, 'binary').toString('base64');
    return undefined;
  } catch {
    return undefined;
  }
};

/** Font buffer'ını (tarayıcı `fetch` veya testte `fs.readFileSync`) kaydeder. */
export const registerLexendFontBuffer = (
  buffer: ArrayBuffer,
  base64?: string,
  source?: string
): boolean => {
  const module = resolveOpentype();
  if (!module) return false;
  try {
    cachedFont = module.parse(buffer);
    cachedBase64 = base64 ?? cachedBase64 ?? toBase64(buffer) ?? null;
    cachedSource = source ?? cachedSource ?? 'buffer';
    notify();
    return true;
  } catch {
    cachedFont = null;
    return false;
  }
};

export const getLexendFont = (): OpenTypeFontLike | null => cachedFont;

export const getLexendBase64 = (): string | null => cachedBase64;

export const isVectorAssetReady = (): boolean => !!cachedFont;

export const getVectorAssetSource = (): string | null => cachedSource;

/** Varlık hazır olduğunda haber verir (arayüz rozetleri için). */
export const onVectorAssetsReady = (listener: (ready: boolean) => void): (() => void) => {
  listeners.add(listener);
  listener(!!cachedFont);
  return () => listeners.delete(listener);
};

/** Uygulama açılışında arka planda fontu önbelleğe alır. */
export const preloadVectorAssets = async (fontUrl = '/fonts/Lexend-Regular.ttf'): Promise<boolean> => {
  if (cachedFont) return true;
  if (typeof fetch !== 'function') return false;
  try {
    const response = await fetch(fontUrl);
    if (!response.ok) return false;
    const buffer = await response.arrayBuffer();
    return registerLexendFontBuffer(buffer, undefined, fontUrl);
  } catch {
    // Ağ hatasında fallback Textbox devreye girer; uygulama çökmez.
    return false;
  }
};

/** Testlerin ve yeni oturumların önbelleği sıfırlaması için. */
export const resetVectorAssets = (): void => {
  cachedFont = null;
  cachedBase64 = null;
  cachedSource = null;
  notify();
};

export { PHOSPHOR_ICONS, PHOSPHOR_ICON_NAMES };
export type { PhosphorIconName };

/** Kayıtlı Phosphor ikonunu SVG işaretlemesi olarak döndürür. */
export const getPhosphorIconSvg = (name: string): string | null => {
  const key = name.trim().toLowerCase();
  return PHOSPHOR_ICONS[key] ?? null;
};

export const hasPhosphorIcon = (name: string): boolean =>
  Object.prototype.hasOwnProperty.call(PHOSPHOR_ICONS, name.trim().toLowerCase());
