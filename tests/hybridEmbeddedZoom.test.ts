import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeAnchoredScroll,
  computeWheelZoom,
  observeFitViewport,
} from '../src/components/hybrid-editor/embeddedZoom';

describe('gömülü düzenleyici yakınlaştırma ve stabilite', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('boyut değişimini yakınlaştırılan çalışma alanı yerine sabit görünüm alanında izler', () => {
    const observed: Element[] = [];
    class MockResizeObserver {
      constructor(_callback: ResizeObserverCallback) {}
      observe(target: Element) {
        observed.push(target);
      }
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    const viewport = { clientWidth: 800, clientHeight: 600 } as HTMLElement;
    const stage = { parentElement: viewport } as HTMLElement;
    const stopObserving = observeFitViewport(stage, () => undefined);

    expect(observed).toEqual([viewport]);
    stopObserving();
  });

  it('4px altındaki mikro boyut titreşimlerini yok sayar (scrollbar salınım koruması)', () => {
    let trigger: ResizeObserverCallback | null = null;
    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        trigger = callback;
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});

    const viewport = { clientWidth: 800, clientHeight: 600 };
    const stage = { parentElement: viewport } as unknown as HTMLElement;
    const onResize = vi.fn();
    const stop = observeFitViewport(stage, onResize);

    // 2px mikro değişiklik → tetiklenmez
    viewport.clientWidth = 802;
    viewport.clientHeight = 601;
    (trigger as unknown as (entries: ResizeObserverEntry[], observer: ResizeObserver) => void)?.([], {} as ResizeObserver);
    expect(onResize).toHaveBeenCalledTimes(0);

    // Gerçek panel boyut değişimi (>4px) → tetiklenir
    viewport.clientWidth = 900;
    (trigger as unknown as (entries: ResizeObserverEntry[], observer: ResizeObserver) => void)?.([], {} as ResizeObserver);
    expect(onResize).toHaveBeenCalledTimes(1);

    stop();
  });

  it('fare tekerleği zoom hesabını yumuşak ve sınırlar içinde yapar', () => {
    const zoomedIn = computeWheelZoom(1, -100, 0.25, 4);
    const zoomedOut = computeWheelZoom(1, 100, 0.25, 4);
    expect(zoomedIn).toBeGreaterThan(1);
    expect(zoomedOut).toBeLessThan(1);

    expect(computeWheelZoom(3.9, -1000, 0.25, 4)).toBe(4);
    expect(computeWheelZoom(0.3, 1000, 0.25, 4)).toBe(0.25);
  });

  it('imleç-merkezli zoom sırasında imleç altındaki noktayı korur', () => {
    const anchored = computeAnchoredScroll({
      scrollLeft: 100,
      scrollTop: 50,
      pointerX: 200,
      pointerY: 150,
      prevZoom: 1,
      nextZoom: 2,
    });
    // Önceki world noktası: (300, 200) → 2x'te: (600, 400) → scroll: (400, 250)
    expect(anchored).toEqual({ scrollLeft: 400, scrollTop: 250 });
  });
});
