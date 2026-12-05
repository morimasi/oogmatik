import * as clippingNamespace from 'polygon-clipping';
import { AppError } from '../../../utils/AppError';

/**
 * Vektörel boolean geometri — `polygon-clipping` (saf JS, senkron).
 *
 * `paper.js` headless için `paper-jsdom` + jsdom ister; ihtiyacımız bezier
 * kesişimi değil **poligon** boolean'ı olduğundan bu bağımlılık gereksizdir.
 * Daireler 64-gen olarak yaklaşıklanır: 250 px çapta sapma ~0,4 px'tir ve
 * 300 DPI baskıda görünmez.
 */

export type BooleanOperation = 'subtract' | 'unite' | 'intersect' | 'xor';

export type GeometryShapeKind = 'rect' | 'circle' | 'triangle' | 'polygon';

export interface GeometryShape {
  kind: GeometryShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Düzenli çokgen kenar sayısı (`polygon` için). */
  sides?: number;
}

export type GeometryRing = Array<[number, number]>;
export type GeometryPolygon = GeometryRing[];
export type GeometryMultiPolygon = GeometryPolygon[];

interface Point {
  x: number;
  y: number;
}

const CIRCLE_STEPS = 64;

const round = (value: number): number => Math.round(value * 100) / 100;

const ringToPath = (ring: GeometryRing): string => {
  if (ring.length < 3) return '';
  const [first, ...rest] = ring;
  const segments = [`M ${round(first[0])} ${round(first[1])}`];
  rest.forEach((point) => segments.push(`L ${round(point[0])} ${round(point[1])}`));
  segments.push('Z');
  return segments.join(' ');
};

/** MultiPolygon → tek `path d` (delikler `evenodd` ile boyanır). */
export const multiPolygonToPath = (polygons: GeometryMultiPolygon): string =>
  polygons
    .map((polygon) => polygon.map(ringToPath).filter(Boolean).join(' '))
    .filter(Boolean)
    .join(' ');

export const shapeToRing = (shape: GeometryShape): GeometryRing => {
  const width = Math.max(1, shape.width);
  const height = Math.max(1, shape.height);
  const centerX = shape.x + width / 2;
  const centerY = shape.y + height / 2;
  const points: Point[] = [];

  switch (shape.kind) {
    case 'circle': {
      const radiusX = width / 2;
      const radiusY = height / 2;
      for (let step = 0; step < CIRCLE_STEPS; step += 1) {
        const angle = (step / CIRCLE_STEPS) * Math.PI * 2;
        points.push({ x: centerX + Math.cos(angle) * radiusX, y: centerY + Math.sin(angle) * radiusY });
      }
      break;
    }
    case 'triangle':
      points.push(
        { x: centerX, y: shape.y },
        { x: shape.x + width, y: shape.y + height },
        { x: shape.x, y: shape.y + height }
      );
      break;
    case 'polygon': {
      const sides = Math.max(3, Math.min(12, Math.round(shape.sides ?? 6)));
      for (let step = 0; step < sides; step += 1) {
        const angle = -Math.PI / 2 + (step / sides) * Math.PI * 2;
        points.push({ x: centerX + Math.cos(angle) * (width / 2), y: centerY + Math.sin(angle) * (height / 2) });
      }
      break;
    }
    case 'rect':
    default:
      points.push(
        { x: shape.x, y: shape.y },
        { x: shape.x + width, y: shape.y },
        { x: shape.x + width, y: shape.y + height },
        { x: shape.x, y: shape.y + height }
      );
      break;
  }

  const ring: GeometryRing = points.map((point) => [round(point.x), round(point.y)]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) ring.push([first[0], first[1]]);
  return ring;
};

export const shapeToPolygon = (shape: GeometryShape): GeometryPolygon => [shapeToRing(shape)];

/** İki veya daha fazla şeklin boolean sonucu (path d). */
export const booleanGeometryPath = (
  operation: BooleanOperation,
  subject: GeometryShape,
  clip: GeometryShape
): string => {
  const subjectPolygon = shapeToPolygon(subject);
  const clipPolygon = shapeToPolygon(clip);

  try {
    // Lazy import yerine statik import: paket saf ESM ve ağır değil (11 kB).
    // Dinamik import, senkron `buildHybridDocument` sözleşmesini bozardı.
    const result = applyOperation(operation, subjectPolygon, clipPolygon);
    const path = multiPolygonToPath(result);
    if (!path) {
      throw new AppError(
        'Seçilen şekillerin kesişimi boş; farklı bir işlem deneyin.',
        'GEOMETRY_EMPTY_RESULT',
        422,
        { operation }
      );
    }
    return path;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      'Geometrik işlem hesaplanamadı.',
      'GEOMETRY_FAILED',
      422,
      { operation, cause: error instanceof Error ? error.message : 'unknown' }
    );
  }
};

/**
 * `polygon-clipping` çağrıları tek yerde: paket API'si değişirse yalnız burası
 * güncellenir ve üst katmanlar etkilenmez.
 */
const applyOperation = (
  operation: BooleanOperation,
  subject: GeometryPolygon,
  clip: GeometryPolygon
): GeometryMultiPolygon => {
  const clipping = polygonClippingModule();
  switch (operation) {
    case 'unite':
      return clipping.union(subject, clip);
    case 'intersect':
      return clipping.intersection(subject, clip);
    case 'xor':
      return clipping.xor(subject, clip);
    case 'subtract':
    default:
      return clipping.difference(subject, clip);
  }
};

interface ClippingModule {
  union: (...geometries: GeometryPolygon[]) => GeometryMultiPolygon;
  intersection: (...geometries: GeometryPolygon[]) => GeometryMultiPolygon;
  difference: (subject: GeometryPolygon, ...clips: GeometryPolygon[]) => GeometryMultiPolygon;
  xor: (...geometries: GeometryPolygon[]) => GeometryMultiPolygon;
}

const polygonClippingModule = (): ClippingModule => {
  const candidate = clippingNamespace as unknown as Partial<ClippingModule> & {
    default?: Partial<ClippingModule>;
  };
  const source = candidate.default ?? candidate;
  if (
    typeof source.union !== 'function' ||
    typeof source.intersection !== 'function' ||
    typeof source.difference !== 'function' ||
    typeof source.xor !== 'function'
  ) {
    throw new AppError(
      'Geometri motoru yüklenemedi.',
      'GEOMETRY_ENGINE_UNAVAILABLE',
      500
    );
  }
  return source as ClippingModule;
};
