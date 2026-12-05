import potpack from 'potpack';

/**
 * Kes-yapıştır parçalarını sayfa altındaki kesim çerçevesine paketler.
 *
 * `potpack` kutuları en-boy oranına göre kompakt bir bloğa yerleştirir; ancak
 * hedef **sabit genişlikli bir şerit** olduğu için sonuç şeritten geniş çıkarsa
 * deterministik raf (shelf) yerleşimine düşülür. Böylece hiçbir parça üst üste
 * binmez ve sayfa dışına taşmaz.
 */

export interface PackItem {
  id: string;
  width: number;
  height: number;
}

export interface PackPlacement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PackResult {
  placements: PackPlacement[];
  width: number;
  height: number;
  fill: number;
  overflow: PackItem[];
}

export interface PackOptions {
  /** Kullanılabilir şerit genişliği (px). */
  maxWidth: number;
  /** Parçalar arası boşluk (px). */
  padding?: number;
  /** Yerleşimin başlayacağı x (varsayılan 0). */
  originX?: number;
  /** Yerleşimin başlayacağı y (varsayılan 0). */
  originY?: number;
  /** Kesim çerçevesinin izin verdiği yükseklik. */
  maxHeight?: number;
}

const shelfPack = (items: PackItem[], options: Required<Pick<PackOptions, 'maxWidth' | 'padding'>>): PackResult => {
  const placements: PackPlacement[] = [];
  const overflow: PackItem[] = [];
  let x = 0;
  let y = 0;
  let rowHeight = 0;

  items.forEach((item) => {
    const width = Math.max(1, item.width);
    const height = Math.max(1, item.height);
    if (x > 0 && x + width > options.maxWidth) {
      x = 0;
      y += rowHeight + options.padding;
      rowHeight = 0;
    }
    if (width > options.maxWidth) {
      overflow.push(item);
      return;
    }
    placements.push({ id: item.id, x, y, width, height });
    x += width + options.padding;
    rowHeight = Math.max(rowHeight, height);
  });

  const usedHeight = placements.length ? y + rowHeight : 0;
  const usedWidth = placements.reduce((max, placement) => Math.max(max, placement.x + placement.width), 0);
  return {
    placements,
    width: usedWidth,
    height: usedHeight,
    fill: usedWidth * usedHeight > 0
      ? placements.reduce((sum, placement) => sum + placement.width * placement.height, 0) / (usedWidth * usedHeight)
      : 0,
    overflow,
  };
};

export const packCutouts = (items: PackItem[], options: PackOptions): PackResult => {
  const padding = Math.max(0, options.padding ?? 12);
  const maxWidth = Math.max(1, options.maxWidth);
  const originX = options.originX ?? 0;
  const originY = options.originY ?? 0;
  const maxHeight = options.maxHeight ?? Number.POSITIVE_INFINITY;

  const valid = items.filter((item) => item.width > 0 && item.height > 0);
  if (!valid.length) {
    return { placements: [], width: 0, height: 0, fill: 0, overflow: [] };
  }

  const boxes: Array<{ w: number; h: number; item: PackItem; x?: number; y?: number }> = valid.map(
    (item) => ({ w: item.width + padding, h: item.height + padding, item })
  );
  const stats = potpack(boxes);

  // Kompakt blok şeride sığıyorsa kullan; aksi halde raf yerleşimi.
  if (stats.w - padding <= maxWidth) {
    const placements: PackPlacement[] = boxes.map((box) => ({
      id: box.item.id,
      x: originX + (box.x ?? 0),
      y: originY + (box.y ?? 0),
      width: box.item.width,
      height: box.item.height,
    }));
    return {
      placements,
      width: stats.w - padding,
      height: stats.h - padding,
      fill: stats.fill,
      overflow: [],
    };
  }

  const shelf = shelfPack(valid, { maxWidth, padding });
  const overflow = shelf.placements.length
    ? shelf.overflow
    : valid;
  const kept = shelf.placements;
  const placedIds = new Set(kept.map((placement) => placement.id));
  const finalOverflow = [
    ...overflow,
    ...valid.filter((item) => !placedIds.has(item.id) && !overflow.some((entry) => entry.id === item.id)),
  ];

  const height = shelf.height;
  const clipped = maxHeight < height
    ? kept.filter((placement) => placement.y + placement.height <= maxHeight)
    : kept;
  const clippedIds = new Set(clipped.map((placement) => placement.id));
  const heightOverflow = kept.filter((placement) => !clippedIds.has(placement.id))
    .map((placement) => valid.find((item) => item.id === placement.id))
    .filter((item): item is PackItem => item !== undefined);

  const uniqueOverflow = [...finalOverflow, ...heightOverflow].filter(
    (item, index, all) => all.findIndex((entry) => entry.id === item.id) === index
  );

  return {
    placements: clipped.map((placement) => ({
      ...placement,
      x: originX + placement.x,
      y: originY + placement.y,
    })),
    width: Math.max(0, ...clipped.map((placement) => placement.x + placement.width)),
    height: Math.max(0, ...clipped.map((placement) => placement.y + placement.height)),
    fill: shelf.fill,
    overflow: uniqueOverflow,
  };
};
