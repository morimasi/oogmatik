/**
 * `opentype.js` (v2) tip tanımı — paket kendi `.d.ts` dosyasını yayınlamıyor.
 * Yalnız kullandığımız yüzey daraltılmış olarak tanımlanır.
 */
declare module 'opentype.js' {
  export interface OpenTypePath {
    toPathData(decimals?: number): string;
    getBoundingBox(): { x1: number; y1: number; x2: number; y2: number };
  }

  export interface OpenTypeFont {
    unitsPerEm: number;
    ascender: number;
    descender: number;
    getPath(text: string, x: number, y: number, fontSize: number): OpenTypePath;
    getAdvanceWidth(text: string, fontSize: number): number;
  }

  export function parse(buffer: ArrayBuffer): OpenTypeFont;

  const opentype: { parse: typeof parse };
  export default opentype;
}
