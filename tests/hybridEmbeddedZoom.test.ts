import { afterEach, describe, expect, it, vi } from 'vitest';
import { observeFitViewport } from '../src/components/hybrid-editor/embeddedZoom';

describe('gömülü düzenleyici yakınlaştırma', () => {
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

    const viewport = {} as HTMLElement;
    const stage = { parentElement: viewport } as HTMLElement;
    const stopObserving = observeFitViewport(stage, () => undefined);

    expect(observed).toEqual([viewport]);
    stopObserving();
  });
});
