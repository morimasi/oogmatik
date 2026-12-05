import rough from 'roughjs';
import type { HybridGeneratorMeta, HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import { PALETTE } from '../layout';

/**
 * El çizimi (sketch) vektör üreticisi — `roughjs`.
 *
 * Ölçütler:
 * 1. **Lokal (0, 0) orijin:** tüm `path` verisi kutunun sol-üst köşesine göre
 *    üretilir; sayfadaki gerçek konum yalnızca `left`/`top` ile verilir. Bu,
 *    Fabric v6'da `path` bbox'ı ile `left/top` çift kaymasını engeller.
 * 2. **`strokeUniform: true`:** nesne köşeden büyütülünce çizgi kalınlığı ve
 *    tarama yoğunluğu bozulmaz.
 * 3. **Deterministik `seed`:** aynı seed aynı eğriyi üretir → yeniden üretimde
 *    görsel gürültü oluşmaz, test edilebilir.
 */

interface RoughPathLike {
  d: string;
  stroke: string;
  strokeWidth: number;
  fill?: string;
}

interface RoughDrawableLike {
  // roughjs drawable; yalnız toPaths'e verilir
  readonly type?: string;
}

interface RoughGeneratorLike {
  rectangle: (
    x: number,
    y: number,
    width: number,
    height: number,
    options?: Record<string, unknown>
  ) => RoughDrawableLike;
  line: (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    options?: Record<string, unknown>
  ) => RoughDrawableLike;
  toPaths: (drawable: RoughDrawableLike) => RoughPathLike[];
}

const roughModule = rough as unknown as {
  generator?: () => RoughGeneratorLike;
  default?: { generator: () => RoughGeneratorLike };
};

const generator: RoughGeneratorLike | null = (() => {
  try {
    if (roughModule.default && typeof roughModule.default.generator === 'function') {
      return roughModule.default.generator();
    }
    if (typeof roughModule.generator === 'function') return roughModule.generator();
    return null;
  } catch {
    return null;
  }
})();

export interface SketchRectOptions {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  stroke?: string;
  fill?: string;
  fillStyle?: 'hachure' | 'solid' | 'cross-hatch' | 'zigzag' | 'dots';
  roughness?: number;
  seed: number;
  meta: HybridGeneratorMeta;
  layerKind?: string;
}

/** Seed'i imzadan türetir: aynı imza → aynı el çizimi. */
export const seedFromSignature = (signature: string, salt = 0): number => {
  let hash = 0;
  for (let index = 0; index < signature.length; index += 1) {
    hash = (hash * 31 + signature.charCodeAt(index) + salt) % 2147483647;
  }
  return Math.abs(hash) || 1;
};

export const isSketchEngineReady = (): boolean => generator !== null;

/**
 * El çizimi çerçeve üretir. `roughjs` yoksa boş dizi döner; çağıran taraf
 * standart `Rect` ile devam eder (akış bloklanmaz).
 */
export const createSketchRectSpecs = (options: SketchRectOptions): HybridObjectSpec[] => {
  if (!generator) return [];
  try {
    const drawable = generator.rectangle(0, 0, options.width, options.height, {
      roughness: options.roughness ?? 1,
      bowing: 0.85,
      stroke: options.stroke ?? PALETTE.ink,
      strokeWidth: 1.5,
      fill: options.fill,
      fillStyle: options.fillStyle ?? 'hachure',
      fillWeight: 0.9,
      hachureGap: 6,
      seed: options.seed,
      disableMultiStroke: false,
    });

    return generator.toPaths(drawable).map((path, index) => ({
      type: 'Path',
      hxId: `${options.id}_sk_${index}`,
      hxKind: options.layerKind ?? 'sketch-frame',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: options.meta,
      path: path.d,
      left: options.left,
      top: options.top,
      stroke: path.stroke && path.stroke !== 'none' ? path.stroke : undefined,
      strokeWidth: path.strokeWidth || 1.5,
      strokeUniform: true,
      fill: path.fill && path.fill !== 'none' ? path.fill : 'transparent',
      objectCaching: false,
    })) as HybridObjectSpec[];
  } catch {
    return [];
  }
};

/** El çizimi ayırıcı çizgi (bölüm başlıklarının altında). */
export const createSketchDividerSpecs = (options: {
  id: string;
  left: number;
  top: number;
  width: number;
  stroke?: string;
  seed: number;
  meta: HybridGeneratorMeta;
}): HybridObjectSpec[] => {
  if (!generator) return [];
  try {
    const drawable = generator.line(0, 0, options.width, 0, {
      roughness: 1.2,
      stroke: options.stroke ?? PALETTE.accent,
      strokeWidth: 1.6,
      seed: options.seed,
    });
    return generator.toPaths(drawable).map((path, index) => ({
      type: 'Path',
      hxId: `${options.id}_sd_${index}`,
      hxKind: 'sketch-divider',
      hxOrigin: 'generator',
      hxLayer: 'content',
      hxGenerator: options.meta,
      path: path.d,
      left: options.left,
      top: options.top,
      stroke: path.stroke && path.stroke !== 'none' ? path.stroke : options.stroke,
      strokeWidth: path.strokeWidth || 1.6,
      strokeUniform: true,
      fill: 'transparent',
      objectCaching: false,
    })) as HybridObjectSpec[];
  } catch {
    return [];
  }
};
