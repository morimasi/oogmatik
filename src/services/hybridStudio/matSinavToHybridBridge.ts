import type { MatZorluk } from '../../types/matSinav';

export interface HybridQuestionSchema {
  id: string;
  baslik: string;
  tip: string;
  zorluk: MatZorluk;
  secenekler?: string[];
  grafik?: {
    tip: 'sutun_grafigi' | 'pasta_grafigi' | 'cizgi_grafigi';
    baslik?: string;
    veri: Array<{ etiket: string; deger: number }>;
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const nonEmptyString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

const normalizeDifficulty = (value: unknown): MatZorluk => {
  const difficulty = nonEmptyString(value)?.toLocaleLowerCase('tr-TR');
  if (difficulty === 'k' || difficulty === 'kolay') return 'Kolay';
  if (difficulty === 'z' || difficulty === 'zor') return 'Zor';
  return 'Orta';
};

const normalizeChart = (value: unknown): HybridQuestionSchema['grafik'] => {
  if (!isRecord(value) || !Array.isArray(value.veri)) return undefined;

  const rawType = nonEmptyString(value.tip)?.toLocaleLowerCase('tr-TR');
  const type: NonNullable<HybridQuestionSchema['grafik']>['tip'] | undefined =
    rawType === 'sutun_grafigi' ||
    rawType === 'nesne_grafigi' ||
    rawType === 'siklik_tablosu' ||
    rawType === 'cetele_tablosu'
      ? 'sutun_grafigi'
      : rawType === 'pasta_grafigi'
        ? 'pasta_grafigi'
        : rawType === 'cizgi_grafigi'
          ? 'cizgi_grafigi'
          : undefined;
  if (!type) return undefined;

  const data = value.veri.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    const label = nonEmptyString(entry.etiket);
    const numericValue =
      typeof entry.deger === 'number'
        ? entry.deger
        : typeof entry.deger === 'string' && entry.deger.trim()
          ? Number(entry.deger)
          : Number.NaN;
    return label && Number.isFinite(numericValue) ? [{ etiket: label, deger: numericValue }] : [];
  });
  if (data.length === 0) return undefined;

  const title = nonEmptyString(value.baslik);
  return { tip: type, veri: data, ...(title ? { baslik: title } : {}) };
};

/** Converts only student-facing question content; answer and solution fields are never read. */
export function matSinavToHybridBridge(value: unknown): HybridQuestionSchema | null {
  if (!isRecord(value)) return null;

  const baslik = nonEmptyString(value.soruMetni) ?? nonEmptyString(value.soru_metni);
  if (!baslik) return null;

  const rawOptions = value.secenekler;
  const secenekler = isRecord(rawOptions)
    ? (['A', 'B', 'C', 'D'] as const)
        .map((key) => nonEmptyString(rawOptions[key]))
        .filter((option): option is string => option !== undefined)
    : [];
  const id = nonEmptyString(value.id) ?? 'mat-sinav-question';
  const tip = nonEmptyString(value.tip) ?? nonEmptyString(value.soru_tipi) ?? 'acik_uclu';
  const grafik = normalizeChart(value.grafik_verisi);

  return {
    id,
    baslik,
    tip,
    zorluk: normalizeDifficulty(value.zorluk ?? value.seviye),
    ...(secenekler.length > 0 ? { secenekler } : {}),
    ...(grafik ? { grafik } : {}),
  };
}
