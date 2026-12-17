import rough from 'roughjs';
import type {
  HybridGeneratorMeta,
  HybridObjectSpec,
} from '../../../components/hybrid-editor/types/editor.types';

const roughGen = rough.generator();

/**
 * Lokal (0, 0) koordinat sisteminde `roughjs` el çizimi çerçeve spec'leri üretir.
 * Sayfa konumu yalnızca `left` ve `top` ile verilir (Fabric.js v6 çift kayma koruması).
 */
export function createSketchRectSpecs(params: {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  stroke?: string;
  fill?: string;
  fillStyle?: 'hachure' | 'solid' | 'cross-hatch';
  roughness?: number;
  seed: number;
  meta: HybridGeneratorMeta;
}): HybridObjectSpec[] {
  const drawable = roughGen.rectangle(0, 0, params.width, params.height, {
    roughness: params.roughness ?? 1.0,
    bowing: 0.85,
    stroke: params.stroke ?? '#1e293b',
    strokeWidth: 1.5,
    fill: params.fill,
    fillStyle: params.fillStyle ?? 'hachure',
    fillWeight: 0.9,
    hachureGap: 6,
    seed: params.seed,
  });

  return roughGen.toPaths(drawable).map((p, index) => ({
    type: 'path',
    hxId: `${params.id}_sk_${index}`,
    hxKind: 'sketch-frame',
    hxOrigin: 'generator',
    hxLayer: 'content',
    hxGenerator: params.meta,
    path: p.d,
    left: params.left,
    top: params.top,
    stroke: p.stroke !== 'none' ? p.stroke : undefined,
    strokeWidth: p.strokeWidth,
    strokeUniform: true,
    fill: p.fill !== 'none' ? p.fill : 'transparent',
  }));
}

/**
 * Lokal (0, 0) orijinli el çizimi ayırıcı çizgi spec'leri üretir.
 */
export function createSketchLineSpecs(params: {
  id: string;
  left: number;
  top: number;
  length?: number;
  width?: number;
  stroke?: string;
  roughness?: number;
  seed: number;
  meta: HybridGeneratorMeta;
}): HybridObjectSpec[] {
  const lineLen = params.length ?? params.width ?? 100;
  const drawable = roughGen.line(0, 0, lineLen, 0, {
    roughness: params.roughness ?? 0.9,
    bowing: 0.6,
    stroke: params.stroke ?? '#475569',
    strokeWidth: 1.4,
    seed: params.seed,
  });

  return roughGen.toPaths(drawable).map((p, index) => ({
    type: 'path',
    hxId: `${params.id}_skl_${index}`,
    hxKind: 'sketch-divider',
    hxOrigin: 'generator',
    hxLayer: 'content',
    hxGenerator: params.meta,
    path: p.d,
    left: params.left,
    top: params.top,
    stroke: p.stroke !== 'none' ? p.stroke : '#475569',
    strokeWidth: p.strokeWidth,
    strokeUniform: true,
    fill: 'transparent',
  }));
}

export const createSketchDividerSpecs = createSketchLineSpecs;

/** İmza metninden deterministik sayısal seed üretir. */
export function seedFromSignature(signature: string, salt: string | number = ''): number {
  const saltStr = salt === '' ? '' : String(salt);
  const input = saltStr ? `${signature}:${saltStr}` : signature;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) || 1;
}
