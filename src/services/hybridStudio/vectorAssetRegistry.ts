import * as opentype from 'opentype.js';

type Font = ReturnType<typeof opentype.parse>;
let cachedLexendFont: Font | null = null;
let cachedLexendBase64: string | null = null;

/**
 * Test ortamında (`fs.readFileSync`) veya tarayıcı başlangıcında çağrılır.
 * `hybridImportService.buildHybridDocument()` senkron çalıştığı için font
 * verisi önbelleğe alınır.
 */
export function registerLexendFontBuffer(buffer: ArrayBuffer, base64?: string): void {
  cachedLexendFont = opentype.parse(buffer);
  if (base64) {
    cachedLexendBase64 = base64;
  }
}

/**
 * Tarayıcı ortamında uygulama açılışında arka planda önbelleği doldurur.
 * Ağ hatasında sessizce geri çekilir; `buildTracingLayer` fallback Textbox kullanır.
 */
export async function preloadVectorAssets(fontUrl = '/fonts/Lexend-Regular.ttf'): Promise<void> {
  if (cachedLexendFont) return;
  try {
    const res = await fetch(fontUrl);
    if (!res.ok) return;
    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    registerLexendFontBuffer(buffer, typeof btoa === 'function' ? btoa(binary) : undefined);
  } catch {
    // Ağ hatasında fallback Textbox devreye girer, uygulama çökmez
  }
}

export function getLexendFont(): Font | null {
  return cachedLexendFont;
}

export function getLexendBase64(): string | null {
  return cachedLexendBase64;
}

/** Testler arası önbellek sıfırlama yardımcısı */
export function resetVectorAssetRegistry(): void {
  cachedLexendFont = null;
  cachedLexendBase64 = null;
}

const phosphorIconCache = new Map<string, string>();

/**
 * Phosphor ikon SVG önbelleğinden senkron okuma yapar.
 * Önbellekte yoksa `null` döner; `buildSvgLayer` güvenli fallback şekil üretir.
 */
export function getPhosphorIconSvg(name: string): string | null {
  return phosphorIconCache.get(name) ?? null;
}

export function registerPhosphorIconSvg(name: string, svg: string): void {
  phosphorIconCache.set(name, svg);
}
