/**
 * Gömülü ve tam ekran Hibrit Stüdyo görünüm alanı izleyicisi.
 *
 * - Yalnızca sabit dış kapsayıcıyı (`viewport = stage.parentElement ?? stage`)
 *   izler; böylece zoom değişince oluşan scrollbar salınımı sonsuz döngüye girmez.
 * - 4px altındaki mikro titreşimleri yok sayar ve `requestAnimationFrame` ile
 *   tek karede toplar (sıfır flicker).
 */
export const observeFitViewport = (
  stage: HTMLElement,
  onResize: () => void
): (() => void) => {
  const viewport = stage.parentElement ?? stage;
  let lastWidth = viewport.clientWidth ?? 0;
  let lastHeight = viewport.clientHeight ?? 0;
  let rafId: number | null = null;

  const observer = new ResizeObserver(() => {
    const nextWidth = viewport.clientWidth ?? 0;
    const nextHeight = viewport.clientHeight ?? 0;
    if (Math.abs(nextWidth - lastWidth) < 4 && Math.abs(nextHeight - lastHeight) < 4) {
      return;
    }
    lastWidth = nextWidth;
    lastHeight = nextHeight;

    if (typeof requestAnimationFrame !== 'function') {
      onResize();
      return;
    }
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = null;
      onResize();
    });
  });

  observer.observe(viewport);
  return () => {
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    observer.disconnect();
  };
};

/**
 * Yumuşak üstel (exponential) fare tekerleği zoom hesabı.
 * Trackpad (küçük deltaY) ve klasik fare tekerleği (büyük deltaY) için
 * doğal, sarsıntısız ölçek üretir.
 */
export const computeWheelZoom = (
  currentZoom: number,
  deltaY: number,
  minZoom: number,
  maxZoom: number,
  sensitivity = 0.0018
): number => {
  const clampedDelta = Math.max(-240, Math.min(240, deltaY));
  const factor = Math.exp(-clampedDelta * sensitivity);
  const next = Math.round(currentZoom * factor * 100) / 100;
  return Math.min(maxZoom, Math.max(minZoom, next));
};

/**
 * Yakınlaştırma sonrası sayfa üzerindeki aynı noktanın imleç altında kalması
 * için gereken scroll konumunu hesaplar (Figma/Canva imleç-merkezli zoom).
 */
export const computeAnchoredScroll = (params: {
  scrollLeft: number;
  scrollTop: number;
  pointerX: number;
  pointerY: number;
  prevZoom: number;
  nextZoom: number;
}): { scrollLeft: number; scrollTop: number } => {
  const safePrev = Math.max(0.01, params.prevZoom);
  const ratio = params.nextZoom / safePrev;
  const worldX = params.scrollLeft + params.pointerX;
  const worldY = params.scrollTop + params.pointerY;
  return {
    scrollLeft: Math.max(0, worldX * ratio - params.pointerX),
    scrollTop: Math.max(0, worldY * ratio - params.pointerY),
  };
};
