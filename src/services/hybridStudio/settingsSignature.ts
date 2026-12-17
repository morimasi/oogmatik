/**
 * Üretim imzası — "hangi ayarlarla üretildi" sorusunun deterministik cevabı.
 *
 * Aynı etkinlik türü + aynı veri + aynı ayarlar aynı imzayı üretir. Ayar veya
 * veri değiştiğinde imza değişir; stüdyo yalnız `hxOrigin: 'generator'`
 * katmanını tazeler, kullanıcının ekledikleri yerinde kalır.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** Anahtar sırasından bağımsız, deterministik JSON. */
export const stableStringify = (value: unknown, depth = 0): string => {
  if (value === null || value === undefined) return 'null';
  if (depth > 8) return '"…"';
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) {
    return `[${value.map((entry) => stableStringify(entry, depth + 1)).join(',')}]`;
  }
  if (isRecord(value)) {
    const keys = Object.keys(value).sort();
    const entries = keys
      .filter((key) => value[key] !== undefined)
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key], depth + 1)}`);
    return `{${entries.join(',')}}`;
  }
  return 'null';
};

/** FNV-1a 32 bit — kısa, deterministik ve çakışma riski düşük imza. */
export const hashString = (value: string): string => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
};

export interface SignatureInput {
  activityType: string;
  data?: unknown;
  settings?: unknown;
  options?: unknown;
  title?: string;
}

/** Etkinlik verisi + ayarlardan üretim imzası üretir. */
export const buildWorksheetSignature = (input: SignatureInput): string =>
  hashString(
    stableStringify({
      activityType: input.activityType,
      title: input.title ?? '',
      data: input.data ?? null,
      settings: input.settings ?? null,
      options: input.options ?? null,
    })
  );
