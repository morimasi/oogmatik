import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PAGE_MARGIN,
  PALETTE,
  PageFlow,
  createPathSpec,
  createRectSpec,
  createTextSpec,
} from '../layout';
import { buildQrMatrix } from '../../../components/hybrid-editor/utils/qrCodeGenerator';
import { AppError } from '../../../utils/AppError';

/**
 * Vektörel QR kod — repodaki bağımlılıksız ISO 18004 üreticisi kullanılır.
 *
 * Modüller tek tek `Rect` yapılmaz; yatay koşular birleştirilip **tek `Path`**
 * üretilir. Böylece 33×33 QR'da 1000+ nesne yerine 2 nesne olur ve 300 DPI
 * baskıda kenarlar keskin kalır.
 */

export interface QrSpecOptions {
  value: string;
  label?: string;
  size?: number;
  ecc?: 'L' | 'M';
}

export interface QrSpecResult {
  height: number;
  size: number;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

const assertSafeValue = (value: string): void => {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new AppError('QR kod için bir bağlantı veya metin gerekir.', 'QR_EMPTY', 400);
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    let protocol = '';
    try {
      protocol = new URL(trimmed).protocol;
    } catch {
      throw new AppError('QR bağlantısı geçersiz.', 'QR_URL_INVALID', 400);
    }
    if (!ALLOWED_PROTOCOLS.has(protocol)) {
      throw new AppError(
        'QR kod yalnız http, https veya mailto bağlantısı taşıyabilir.',
        'QR_URL_SCHEME_BLOCKED',
        400,
        { protocol }
      );
    }
  }
};

const round = (value: number): number => Math.round(value * 100) / 100;

export const qrModulePath = (matrix: boolean[][], moduleSize: number, margin: number): string => {
  const parts: string[] = [];
  matrix.forEach((row, y) => {
    let start = -1;
    for (let x = 0; x <= row.length; x += 1) {
      const filled = x < row.length && row[x];
      if (filled && start < 0) {
        start = x;
        continue;
      }
      if (!filled && start >= 0) {
        const width = (x - start) * moduleSize;
        parts.push(
          `M ${round((start + margin) * moduleSize)} ${round((y + margin) * moduleSize)} ` +
            `h ${round(width)} v ${round(moduleSize)} h ${round(-width)} Z`
        );
        start = -1;
      }
    }
  });
  return parts.join(' ');
};

export const buildQrSpecs = (flow: PageFlow, options: QrSpecOptions): QrSpecResult => {
  assertSafeValue(options.value);
  const size = Math.max(96, Math.min(options.size ?? 148, CONTENT_WIDTH));
  const labelHeight = options.label ? 20 : 0;
  const { matrix } = buildQrMatrix(options.value, options.ecc ?? 'M');
  const margin = 4;
  const moduleSize = size / (matrix.length + margin * 2);

  flow.ensure(size + labelHeight + 20);
  const left = PAGE_MARGIN.left + Math.max(0, Math.round((CONTENT_WIDTH - size) / 2));
  const top = flow.y;
  const meta = { ...flow.generatorMeta, sourceField: 'qr' };
  const specs: HybridObjectSpec[] = [
    createRectSpec(flow.nextId('qr-bg'), {
      left,
      top,
      width: size,
      height: size,
      fill: PALETTE.paper,
      stroke: PALETTE.line,
      strokeWidth: 1,
      rx: 4,
      meta,
      kind: 'qr-bg',
    }),
    createPathSpec(flow.nextId('qr-code'), {
      path: qrModulePath(matrix, moduleSize, margin),
      left,
      top,
      fill: PALETTE.ink,
      stroke: 'transparent',
      strokeWidth: 0,
      meta,
      kind: 'qr-code',
    }),
  ];

  if (options.label) {
    specs.push(
      createTextSpec(flow.nextId('qr-label'), {
        text: options.label,
        left,
        top: top + size + 4,
        width: size,
        fontSize: 9.5,
        align: 'center',
        fill: PALETTE.muted,
        meta,
        kind: 'qr-label',
      })
    );
  }

  flow.addObjects(specs, size + labelHeight + 16);
  return { height: size + labelHeight + 16, size };
};
