// @vitest-environment jsdom
/**
 * IsolatedIframePrinter birim testleri.
 *
 * Sıfır CSS çakışmalı, çift sayfalamasız izole iframe yazdırma motorunu doğrular.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  buildIsolatedPrintCSS,
  printInIsolatedIframe,
} from '../src/utils/print/IsolatedIframePrinter';
import { executeUnifiedPrint } from '../src/utils/print/UnifiedPrintEngine';

beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
});

afterEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('buildIsolatedPrintCSS', () => {
  it('A4 portrait ve kenar boşluğu kuralını doğru üretir', () => {
    const css = buildIsolatedPrintCSS('A4', 8, false, false);
    expect(css).toContain('size: A4;');
    expect(css).toContain('margin: 8mm;');
    expect(css).toContain('break-after: page;');
    expect(css).not.toContain('font-size: 10pt !important');
    expect(css).not.toContain('font-size: 18pt !important');
  });

  it('landscape ve grayscale modunu destekler', () => {
    const css = buildIsolatedPrintCSS('A4', 10, true, true);
    expect(css).toContain('size: A4 landscape;');
    expect(css).toContain('margin: 10mm;');
    expect(css).toContain('grayscale(100%)');
  });
});

describe('printInIsolatedIframe', () => {
  it('sayfa yoksa güvenli biçimde false döner', async () => {
    const ok = await printInIsolatedIframe('.non-existent');
    expect(ok).toBe(false);
    expect(document.getElementById('bdmind-isolated-print-iframe')).toBeNull();
  });

  it('çelişkili eski print style etiketlerini dışlayarak izole iframe açar ve yazdırır', async () => {
    const badStyle1 = document.createElement('style');
    badStyle1.id = 'bdmind-print-style';
    badStyle1.textContent = 'p { font-size: 99pt !important; }';
    document.head.appendChild(badStyle1);

    const badStyle2 = document.createElement('style');
    badStyle2.id = 'bdmind-print-core-styles';
    badStyle2.textContent = 'body { color: red !important; }';
    document.head.appendChild(badStyle2);

    const appStyle = document.createElement('style');
    appStyle.id = 'app-theme-style';
    appStyle.textContent = '.card { border: 1px solid #000; } @media print { body > *:not(#print-overlay) { display: none !important; } }';
    document.head.appendChild(appStyle);

    const p1 = document.createElement('div');
    p1.className = 'worksheet-page';
    p1.innerHTML = '<div class="card">Sayfa 1</div>';
    const p2 = document.createElement('div');
    p2.className = 'worksheet-page';
    p2.innerHTML = '<div class="card">Sayfa 2</div>';
    document.body.appendChild(p1);
    document.body.appendChild(p2);

    const origCreateElement = document.createElement.bind(document);
    let capturedPrintSpy: ReturnType<typeof vi.fn> | null = null;
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreateElement(tag);
      if (tag.toLowerCase() === 'iframe') {
        const printSpy = vi.fn();
        capturedPrintSpy = printSpy;
        Object.defineProperty(el, 'contentWindow', {
          configurable: true,
          get: () => {
            if (!el.isConnected) return null;
            const doc = el.contentDocument;
            return {
              document: doc,
              focus: vi.fn(),
              print: printSpy,
              addEventListener: window.addEventListener.bind(window),
              removeEventListener: window.removeEventListener.bind(window),
            };
          },
        });
      }
      return el;
    });

    const ok = await printInIsolatedIframe('.worksheet-page', {
      paperSize: 'A4',
      title: 'Test Etkinlik',
      showPageNumbers: true,
    });

    expect(ok).toBe(true);
    expect(capturedPrintSpy).toHaveBeenCalledTimes(1);

    const iframe = document.getElementById('bdmind-isolated-print-iframe') as HTMLIFrameElement;
    expect(iframe).not.toBeNull();
    const iframeDoc = iframe.contentDocument!;
    expect(iframeDoc.getElementById('bdmind-print-style')).toBeNull();
    expect(iframeDoc.getElementById('bdmind-print-core-styles')).toBeNull();
    expect(iframeDoc.getElementById('app-theme-style')).not.toBeNull();
    expect(iframeDoc.getElementById('app-theme-style')!.textContent).not.toContain('not(#print-overlay)');
    expect(iframeDoc.querySelectorAll('.bdmind-iso-page')).toHaveLength(2);
    expect(iframeDoc.querySelectorAll('.bdmind-iso-page-footer')).toHaveLength(2);

    // afterprint sonrası iframe temizlenmeli
    window.dispatchEvent(new Event('afterprint'));
    expect(document.getElementById('bdmind-isolated-print-iframe')).toBeNull();
  });

  it('executeUnifiedPrint üzerinden isolated-iframe motorunu çalıştırır', async () => {
    const p1 = document.createElement('div');
    p1.className = 'worksheet-page';
    p1.textContent = 'Tek sayfa';
    document.body.appendChild(p1);

    await expect(
      executeUnifiedPrint(
        { selector: '.worksheet-page', title: 'Unified Iframe Test', action: 'print' },
        { engine: 'isolated-iframe', paperSize: 'A4' }
      )
    ).resolves.toBeNull();
  });
});
