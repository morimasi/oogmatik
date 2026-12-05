import type { HybridObjectSpec, HybridGeneratorMeta } from '../../../components/hybrid-editor/types/editor.types';
import { A4_HEIGHT, A4_WIDTH, createImageSpec } from '../layout';

/**
 * Raster arka plan stratejisi.
 *
 * Kendi React şablonuyla çizilen legacy sayfalar (91 dal) birebir korunmak
 * istendiğinde, ekrandaki A4 düğümü yüksek çözünürlükte yakalanır ve **en alt**
 * katman (`hxOrigin: 'generator-bg'`) olarak yerleştirilir. Üstüne eklenen vektör
 * katmanı düzenlenebilir kalır; kullanıcı fosforlu vurgu, el çizimi, not ve
 * çerçeve eklemeye devam edebilir.
 *
 * Metin düzenleme bu katmanda mümkün değildir; bu yüzden varsayılan strateji
 * değildir ve arayüzde açıkça "Raster arka plan" olarak etiketlenir.
 */

export interface RasterCaptureOptions {
  meta: HybridGeneratorMeta;
  /** Ölçek çarpanı; 2 ≈ 192 DPI, 3 ≈ 288 DPI. */
  scale?: number;
  pageIndex?: number;
  label?: string;
}

export type RasterCaptureResult =
  | { ok: true; spec: HybridObjectSpec }
  | { ok: false; reason: 'empty' | 'unavailable' | 'failed'; message: string };

const RENDER_SCALE = 2.4;

/**
 * Önizleme ölçeklemesini yakalama sırasında geçici olarak sıfırlar.
 *
 * Çalışma kâğıdı önizlemesi `transform: scale(...)` / CSS `zoom` ile
 * küçültülmüş olabilir. html2canvas bu durumda sayfayı küçük ve kaydırılmış
 * yakalar; bu da hibrit sayfada gerilmiş/bozuk arka plana yol açar. Bu yüzden
 * yakalama boyunca ata düğümlerin transform/zoom değerleri kaldırılır.
 */
const neutralizeScaling = (element: HTMLElement): (() => void) => {
  const saved: Array<{ node: HTMLElement; transform: string; zoom: string }> = [];
  let node: HTMLElement | null = element;
  while (node && node !== document.body) {
    saved.push({ node, transform: node.style.transform, zoom: node.style.zoom });
    node.style.transform = 'none';
    node.style.zoom = '1';
    node = node.parentElement;
  }
  return () => {
    saved.forEach(({ node: savedNode, transform, zoom }) => {
      savedNode.style.transform = transform;
      savedNode.style.zoom = zoom;
    });
  };
};

export const captureElementToBackgroundSpec = async (
  element: HTMLElement | null,
  options: RasterCaptureOptions
): Promise<RasterCaptureResult> => {
  if (!element || typeof window === 'undefined') {
    return { ok: false, reason: 'unavailable', message: 'Yakalanacak sayfa bulunamadı.' };
  }
  if (!element.isConnected) {
    return { ok: false, reason: 'empty', message: 'Sayfa görünümden kaldırılmış.' };
  }

  try {
    const module = await import('html2canvas');
    const html2canvas = module.default;
    const restoreScaling = neutralizeScaling(element);
    let canvas: HTMLCanvasElement;
    try {
      canvas = await html2canvas(element, {
        scale: options.scale ?? RENDER_SCALE,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
        width: A4_WIDTH,
        height: A4_HEIGHT,
        windowWidth: A4_WIDTH,
        windowHeight: A4_HEIGHT,
      });
    } finally {
      restoreScaling();
    }
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    if (!dataUrl || dataUrl.length < 128) {
      return { ok: false, reason: 'failed', message: 'Sayfa görüntüsü boş döndü.' };
    }
    // Fabric'te görselin `width/height` değeri kaynak kırpma penceresidir;
    // hedef boyut `scaleX/scaleY` ile verilir. Doğal piksel boyutu (ör. 2.4×
    // yakalamada 1906×2695) yazılmazsa tuval yalnız sol üst dilimi basar.
    const spec = createImageSpec(`bg_${options.meta.signature.slice(0, 8)}_${options.pageIndex ?? 1}`, {
      src: dataUrl,
      left: 0,
      top: 0,
      width: canvas.width,
      height: canvas.height,
      scaleX: A4_WIDTH / canvas.width,
      scaleY: A4_HEIGHT / canvas.height,
      meta: { ...options.meta, blockType: 'raster-bg', sourceField: options.label ?? 'page' },
      kind: 'pdf-bg',
      origin: 'generator-bg',
      selectable: false,
      evented: false,
    });
    return { ok: true, spec };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Bilinmeyen yakalama hatası';
    return { ok: false, reason: 'failed', message };
  }
};

/** Birden çok A4 düğümünü sayfa başına arka plan katmanına çevirir. */
export const capturePagesToBackgroundSpecs = async (
  elements: HTMLElement[],
  meta: HybridGeneratorMeta
): Promise<{ specs: HybridObjectSpec[]; failed: number }> => {
  const specs: HybridObjectSpec[] = [];
  let failed = 0;
  for (let index = 0; index < elements.length; index += 1) {
    const result = await captureElementToBackgroundSpec(elements[index], {
      meta,
      pageIndex: index + 1,
    });
    if (result.ok) specs.push(result.spec);
    else failed += 1;
  }
  return { specs, failed };
};
