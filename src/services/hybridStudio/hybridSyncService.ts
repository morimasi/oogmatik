import {
  readSnapshotObjects,
  writeSnapshotObjects,
  type HybridDocumentSchema,
  type HybridObjectSpec,
  type HybridPage,
} from '../../components/hybrid-editor/types/editor.types';
import { A4_HEIGHT, A4_WIDTH } from './layout';

/**
 * Kaynak etiketli canlı senkronizasyon.
 *
 * Ayar/veri değişip jeneratör yeni içerik ürettiğinde **yalnız**
 * `hxOrigin: 'generator'` katmanı tazelenir. Kullanıcının eklediği fosforlu
 * vurgu, el çizimi, yapışkan not, KaTeX formülü, QR kod ve çerçeveler
 * (`hxOrigin: 'user'`) korunur. Üretim imzası değiştiğinde eski raster
 * arka plan atılır; aynı imzada kullanıcının mevcut görünümü korunur.
 *
 * Z sırası: arka plan → jeneratör içeriği → kullanıcı katmanı. Böylece
 * kullanıcı eklemeleri her zaman en üstte kalır ve yeniden üretimde
 * jeneratör nesnelerinin altında kaybolmaz.
 */

export interface HybridSyncStats {
  keptUser: number;
  replacedGenerator: number;
  keptBackground: number;
  clampedUser: number;
  pages: number;
  signature: string;
}

export interface HybridSyncResult {
  doc: HybridDocumentSchema;
  stats: HybridSyncStats;
  changed: boolean;
}

const USER_ORIGIN_FALLBACK = 'user' as const;

const originOf = (object: HybridObjectSpec): string => object.hxOrigin ?? USER_ORIGIN_FALLBACK;

const numeric = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const scaledExtent = (
  object: HybridObjectSpec,
  sizeKey: 'width' | 'height',
  scaleKey: 'scaleX' | 'scaleY',
  fallback: number
): number => {
  const scale = Math.abs(numeric(object[scaleKey], 1)) || 1;
  const rawSize = object[sizeKey];
  if (typeof rawSize === 'number' && Number.isFinite(rawSize) && rawSize > 0) {
    return rawSize * scale;
  }
  const radius = object.radius;
  if (typeof radius === 'number' && Number.isFinite(radius) && radius > 0) {
    return radius * 2 * scale;
  }
  const rAxis = sizeKey === 'width' ? object.rx : object.ry;
  if (typeof rAxis === 'number' && Number.isFinite(rAxis) && rAxis > 0) {
    return rAxis * 2 * scale;
  }
  return fallback;
};

/** A4 dışına taşan kullanıcı nesnelerini kendi boyutunu dikkate alarak sayfa içine çeker. */
export const clampUserObjects = (
  objects: HybridObjectSpec[]
): { objects: HybridObjectSpec[]; clamped: number } => {
  let clamped = 0;
  const margin = 8;
  const next = objects.map((object) => {
    const left = numeric(object.left, 0);
    const top = numeric(object.top, 0);
    const objWidth = Math.min(A4_WIDTH - margin * 2, scaledExtent(object, 'width', 'scaleX', 48));
    const objHeight = Math.min(A4_HEIGHT - margin * 2, scaledExtent(object, 'height', 'scaleY', 48));
    const minLeft = margin;
    const maxLeft = Math.max(minLeft, A4_WIDTH - margin - objWidth);
    const minTop = margin;
    const maxTop = Math.max(minTop, A4_HEIGHT - margin - objHeight);
    const nextLeft = Math.min(maxLeft, Math.max(minLeft, left));
    const nextTop = Math.min(maxTop, Math.max(minTop, top));
    if (nextLeft !== left || nextTop !== top) {
      clamped += 1;
      return { ...object, left: Math.round(nextLeft * 100) / 100, top: Math.round(nextTop * 100) / 100 };
    }
    return object;
  });
  return { objects: next, clamped };
};

const pageObjects = (page: HybridPage | undefined): HybridObjectSpec[] =>
  page ? readSnapshotObjects(page.canvas?.json) : [];

/** Jeneratör imzası belgedekinden farklı mı? (yenileme gerekiyor mu) */
export const shouldRefreshGenerator = (
  doc: HybridDocumentSchema,
  signature: string
): boolean => {
  if (!signature) return false;
  return doc.generatorSource?.signature !== signature;
};

/** Belgede kaynak bazında nesne sayıları (arayüz rozetleri için). */
export const countObjectsByOrigin = (
  doc: HybridDocumentSchema
): { generator: number; user: number; background: number } => {
  const totals = { generator: 0, user: 0, background: 0 };
  doc.pages.forEach((page) => {
    pageObjects(page).forEach((object) => {
      const origin = originOf(object);
      if (origin === 'generator') totals.generator += 1;
      else if (origin === 'generator-bg') totals.background += 1;
      else totals.user += 1;
    });
  });
  return totals;
};

/**
 * Yeni üretilen belgeyi mevcut belgeyle birleştirir:
 * kullanıcı/arka plan katmanları korunur, jeneratör katmanı değiştirilir.
 */
export const mergeGeneratorLayer = (
  current: HybridDocumentSchema,
  generated: HybridDocumentSchema
): HybridSyncResult => {
  const stats: HybridSyncStats = {
    keptUser: 0,
    replacedGenerator: 0,
    keptBackground: 0,
    clampedUser: 0,
    pages: 0,
    signature: generated.generatorSource?.signature ?? '',
  };

  const pageCount = Math.max(current.pages.length, generated.pages.length);
  const mergedPages: HybridPage[] = [];

  for (let index = 0; index < pageCount; index += 1) {
    const currentPage = current.pages[index];
    const generatedPage = generated.pages[index];
    const currentObjects = pageObjects(currentPage);
    const generatedObjects = pageObjects(generatedPage);

    const userObjects = currentObjects.filter((object) => originOf(object) === 'user');
    const currentBackground = currentObjects.filter(
      (object) => originOf(object) === 'generator-bg'
    );
    const generatedBackground = generatedObjects.filter(
      (object) => originOf(object) === 'generator-bg'
    );
    const generatedContent = generatedObjects.filter(
      (object) => originOf(object) === 'generator'
    );

    stats.replacedGenerator += currentObjects.filter(
      (object) => originOf(object) === 'generator'
    ).length;

    const clamped = clampUserObjects(userObjects);
    stats.clampedUser += clamped.clamped;
    stats.keptUser += clamped.objects.length;

    const sameSourceSignature =
      current.generatorSource?.signature === generated.generatorSource?.signature;
    const background = generatedBackground.length
      ? generatedBackground
      : sameSourceSignature
        ? currentBackground
        : [];
    stats.keptBackground += background.length;

    const objects = [...background, ...generatedContent, ...clamped.objects];

    const basePage = generatedPage ?? currentPage;
    if (!basePage) continue;
    if (!generatedPage && objects.length === 0) continue;

    mergedPages.push({
      ...basePage,
      id: generatedPage?.id ?? basePage.id,
      name: generatedPage?.name ?? basePage.name,
      margins: generatedPage?.margins ?? basePage.margins,
      background: generatedPage?.background ?? basePage.background,
      doc: generatedPage ? generatedPage.doc : basePage.doc,
      canvas: {
        json: writeSnapshotObjects(objects),
        width: generatedPage?.canvas.width ?? basePage.canvas.width ?? A4_WIDTH,
        height: generatedPage?.canvas.height ?? basePage.canvas.height ?? A4_HEIGHT,
        zoom: generatedPage?.canvas.zoom ?? basePage.canvas.zoom ?? 1,
      },
    });
  }

  const safePages = mergedPages.length ? mergedPages : generated.pages;
  const activePageId = safePages.some((page) => page.id === current.activePageId)
    ? current.activePageId
    : safePages[0].id;

  stats.pages = safePages.length;
  const changed = stats.replacedGenerator > 0 || stats.signature !== current.generatorSource?.signature;

  const doc: HybridDocumentSchema = {
    ...current,
    schemaVersion: 2,
    pages: safePages,
    activePageId,
    generatorSource: generated.generatorSource ?? current.generatorSource,
    updatedAt: new Date().toISOString(),
  };

  return { doc, stats, changed };
};
