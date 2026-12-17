import type { HybridObjectSpec } from '../../../components/hybrid-editor/types/editor.types';
import {
  CONTENT_WIDTH,
  PALETTE,
  PAGE_MARGIN,
  PageFlow,
  createRectSpec,
  createTextSpec,
} from '../layout';
import { AppError } from '../../../utils/AppError';
import { packCutouts, type PackItem } from '../algorithms/packing';

/**
 * Kes-yapıştır çalışma kâğıdı → Fabric spec.
 *
 * Parçalar `potpack` ile en az boşluk kalacak şekilde paketlenir; kesim
 * çerçevesi kesikli çizgiyle gösterilir. Şeride sığmayan parçalar
 * `overflow` olarak raporlanır ve **hiçbir zaman üst üste binmez**.
 */

export interface CutoutItem extends PackItem {
  label?: string;
}

export interface CutoutSpecOptions {
  caption?: string;
  padding?: number;
  maxHeight?: number;
}

export interface CutoutSpecResult {
  height: number;
  overflow: string[];
}

export const buildCutoutSpecs = (
  flow: PageFlow,
  items: CutoutItem[],
  options: CutoutSpecOptions = {}
): CutoutSpecResult => {
  if (!items.length) return { height: 0, overflow: [] };

  const captionHeight = options.caption ? 22 : 0;
  const maxHeight = Math.max(80, options.maxHeight ?? 320);
  const padding = Math.max(0, options.padding ?? 12);
  const meta = { ...flow.generatorMeta, sourceField: 'cutout' };

  const packed = packCutouts(items, {
    maxWidth: CONTENT_WIDTH,
    padding,
    maxHeight,
  });

  if (!packed.placements.length) {
    throw new AppError(
      'Kes-yapıştır parçaları sayfaya sığmadı.',
      'CUTOUT_PACK_FAILED',
      422,
      { items: items.length, maxHeight }
    );
  }

  const frameHeight = Math.max(40, packed.height + 16);
  // `ensure` yeni sayfa açabilir; `top` mutlaka ondan SONRA hesaplanmalı.
  flow.ensure(captionHeight + frameHeight + 20);
  const top = flow.y + captionHeight;

  const specs: HybridObjectSpec[] = [];
  if (options.caption) {
    specs.push(
      createTextSpec(flow.nextId('cutout-caption'), {
        text: options.caption,
        left: PAGE_MARGIN.left,
        top: flow.y,
        width: CONTENT_WIDTH,
        fontSize: 11,
        bold: true,
        fill: PALETTE.muted,
        meta,
        kind: 'cutout-caption',
      })
    );
  }

  const frame = createRectSpec(flow.nextId('cutout-frame'), {
    left: PAGE_MARGIN.left - 6,
    top: top - 6,
    width: Math.min(CONTENT_WIDTH + 12, packed.width + 24),
    height: frameHeight,
    fill: 'transparent',
    stroke: PALETTE.gridLine,
    strokeWidth: 1,
    rx: 6,
    meta,
    kind: 'cutout-frame',
  });
  frame.strokeDashArray = [6, 4];
  specs.push(frame);

  packed.placements.forEach((placement) => {
    const item = items.find((entry) => entry.id === placement.id);
    specs.push(
      createRectSpec(flow.nextId('cutout-piece'), {
        left: PAGE_MARGIN.left + placement.x,
        top: top + placement.y,
        width: placement.width,
        height: placement.height,
        fill: PALETTE.paper,
        stroke: PALETTE.ink,
        strokeWidth: 1.5,
        rx: 4,
        meta: {
          ...meta,
          itemIndex: item ? items.indexOf(item) : 0,
          blockType: item?.label ?? 'piece',
        },
        kind: 'cutout-piece',
      })
    );
    if (item?.label) {
      specs.push(
        createTextSpec(flow.nextId('cutout-label'), {
          text: item.label,
          left: PAGE_MARGIN.left + placement.x + 4,
          top: top + placement.y + Math.max(2, placement.height / 2 - 9),
          width: Math.max(12, placement.width - 8),
          fontSize: 10,
          align: 'center',
          fill: PALETTE.body,
          meta,
          kind: 'cutout-label',
        })
      );
    }
  });

  flow.addObjects(specs, captionHeight + frameHeight + 16);
  flow.spacer(10);

  return {
    height: captionHeight + frameHeight + 26,
    overflow: packed.overflow.map((item) => item.id),
  };
};
