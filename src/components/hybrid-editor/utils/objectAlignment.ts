import type { JSONContent } from '@tiptap/core';
import type { AlignBox } from './aligningGuidelines';

/**
 * Hibrit Belge & Vektör Stüdyosu — Saf hizalama, dağıtma ve içerik tespiti yardımcıları.
 *
 * Fabric.js veya DOM bağımlılığı içermez; doğrudan Vitest altında doğrulanır.
 */

export type AlignmentAction =
  | 'left'
  | 'center-h'
  | 'right'
  | 'top'
  | 'center-v'
  | 'bottom'
  | 'distribute-h'
  | 'distribute-v';

export interface AlignDelta {
  dx: number;
  dy: number;
}

export interface AlignBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Verilen kutular için hizalama veya eşit dağıtma ofsetlerini hesaplar.
 *
 * - Tek nesne seçiliyse sayfa/çalışma alanı sınırlarına göre hizalar.
 * - Birden çok nesne seçiliyse seçim grubunun ortak çerçevesine göre hizalar.
 * - Dağıtma (`distribute-h` / `distribute-v`) 3 ve daha fazla nesnede boşlukları
 *   eşitler; daha az nesnede delta üretmez.
 */
export const computeAlignDeltas = (
  boxes: readonly AlignBox[],
  action: AlignmentAction,
  bounds: AlignBounds
): AlignDelta[] => {
  if (!boxes.length) return [];

  if (action === 'distribute-h') {
    if (boxes.length < 3) return boxes.map(() => ({ dx: 0, dy: 0 }));
    const indexed = boxes.map((box, index) => ({ index, box })).sort((a, b) => a.box.left - b.box.left);
    const minLeft = indexed[0].box.left;
    const maxRight = Math.max(...indexed.map((item) => item.box.left + item.box.width));
    const totalWidth = indexed.reduce((sum, item) => sum + item.box.width, 0);
    const gap = (maxRight - minLeft - totalWidth) / (indexed.length - 1);

    const deltas: AlignDelta[] = boxes.map(() => ({ dx: 0, dy: 0 }));
    let cursor = minLeft;
    indexed.forEach((item) => {
      deltas[item.index] = { dx: cursor - item.box.left, dy: 0 };
      cursor += item.box.width + gap;
    });
    return deltas;
  }

  if (action === 'distribute-v') {
    if (boxes.length < 3) return boxes.map(() => ({ dx: 0, dy: 0 }));
    const indexed = boxes.map((box, index) => ({ index, box })).sort((a, b) => a.box.top - b.box.top);
    const minTop = indexed[0].box.top;
    const maxBottom = Math.max(...indexed.map((item) => item.box.top + item.box.height));
    const totalHeight = indexed.reduce((sum, item) => sum + item.box.height, 0);
    const gap = (maxBottom - minTop - totalHeight) / (indexed.length - 1);

    const deltas: AlignDelta[] = boxes.map(() => ({ dx: 0, dy: 0 }));
    let cursor = minTop;
    indexed.forEach((item) => {
      deltas[item.index] = { dx: 0, dy: cursor - item.box.top };
      cursor += item.box.height + gap;
    });
    return deltas;
  }

  // Tek nesne → sayfa/tuval sınırlarına hizala; çoklu seçim → ortak kutuya hizala.
  const ref: AlignBounds =
    boxes.length === 1
      ? bounds
      : (() => {
          const minLeft = Math.min(...boxes.map((b) => b.left));
          const minTop = Math.min(...boxes.map((b) => b.top));
          const maxRight = Math.max(...boxes.map((b) => b.left + b.width));
          const maxBottom = Math.max(...boxes.map((b) => b.top + b.height));
          return {
            left: minLeft,
            top: minTop,
            width: maxRight - minLeft,
            height: maxBottom - minTop,
          };
        })();

  return boxes.map((box) => {
    switch (action) {
      case 'left':
        return { dx: ref.left - box.left, dy: 0 };
      case 'center-h':
        return { dx: ref.left + ref.width / 2 - (box.left + box.width / 2), dy: 0 };
      case 'right':
        return { dx: ref.left + ref.width - (box.left + box.width), dy: 0 };
      case 'top':
        return { dx: 0, dy: ref.top - box.top };
      case 'center-v':
        return { dx: 0, dy: ref.top + ref.height / 2 - (box.top + box.height / 2) };
      case 'bottom':
        return { dx: 0, dy: ref.top + ref.height - (box.top + box.height) };
    }
  });
};

const hasVisibleNodeContent = (node: JSONContent | null | undefined): boolean => {
  if (!node) return false;
  if (node.type === 'text') {
    return typeof node.text === 'string' && node.text.trim().length > 0;
  }
  if (node.type === 'image' || node.type === 'horizontalRule' || node.type === 'table') {
    return true;
  }
  if (Array.isArray(node.content)) {
    return node.content.some((child) => hasVisibleNodeContent(child));
  }
  return false;
};

/**
 * Tiptap belge JSON'unun gerçekten görünür metin/tablo/görsel içerip içermediğini kontrol eder.
 * PDF dışa aktarımında metin katmanının sessizce kaybolmasını önlemek için kullanılır.
 */
export const hasRichTextContent = (doc: JSONContent | null | undefined): boolean =>
  hasVisibleNodeContent(doc);
