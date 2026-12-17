/**
 * Türkçe metin normalizasyonu ve deterministik rastgelelik.
 *
 * Kelime avı/çengel bulmaca gibi üreticiler büyük harf karşılaştırması yapar.
 * JavaScript'in varsayılan `toUpperCase()` çağrısı `i → I`, `ı → I` üretir ve
 * Türkçede bu **yanlıştır** (`i → İ`, `ı → I`). Tek bir yardımcıdan geçmeyen
 * dönüşüm, ızgarada eşleşmeyen harflere ve bozuk bulmacalara yol açar.
 *
 * Rastgelelik `mulberry32` ile tohumlanır: aynı imza + aynı tohum her zaman
 * aynı bulmacayı üretir (yeniden üretimde kullanıcı düzenlemeleri korunur).
 */

export const TURKISH_ALPHABET = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';

/** Türkçe kurallarına uygun büyük harfe çevirir. */
export const turkishUpper = (value: string): string =>
  (value ?? '')
    .replace(/i/g, 'İ')
    .replace(/ı/g, 'I')
    .toLocaleUpperCase('tr-TR');

/** Türkçe kurallarına uygun küçük harfe çevirir. */
export const turkishLower = (value: string): string =>
  (value ?? '').toLocaleLowerCase('tr-TR');

/**
 * 32 bit imza → tohum. Boş metinde bile sabit bir değer döner; böylece
 * `Math.random()` hiçbir üretim yolunda kullanılmaz.
 */
export const hashSeed = (value: string): number => {
  let hash = 2166136261;
  const text = value ?? '';
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

/** Deterministik, hızlı 32 bit üreteç (0 ≤ x < 1). */
export const createRng = (seed: number): (() => number) => {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Diziyi üretecin sırasına göre karıştırır (girdi değiştirilmez). */
export const shuffleWithRng = <T>(values: readonly T[], rng: () => number): T[] => {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(rng() * (index + 1));
    const temporary = result[index];
    result[index] = result[target];
    result[target] = temporary;
  }
  return result;
};

/** Rastgele tam sayı: [min, max] (dahil). */
export const randomInt = (rng: () => number, min: number, max: number): number =>
  Math.floor(rng() * (max - min + 1)) + min;

/** Sayıyı aralığa kırpar; sonlu olmayan değerlerde yedeğe düşer. */
export const clampInt = (
  value: unknown,
  min: number,
  max: number,
  fallback: number
): number => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(min, Math.min(max, Math.round(numeric)));
};
