// @vitest-environment jsdom
/**
 * PdfBlobPrinter birim testleri.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { printPdfBlobInIframe } from '../src/utils/print/PdfBlobPrinter';

describe('printPdfBlobInIframe', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock-pdf-url'),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('boş Blob verildiğinde güvenli hata döner', async () => {
    const res = await printPdfBlobInIframe(new Blob([], { type: 'application/pdf' }));
    expect(res.success).toBe(false);
    expect(res.error).toBeDefined();
  });

  it('PDF Blob ile iframe açıp print() çağırır ve afterprint sonrası temizler', async () => {
    const printSpy = vi.fn();
    const focusSpy = vi.fn();
    let afterPrintHandler: (() => void) | null = null;

    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreate(tag);
      if (tag.toLowerCase() === 'iframe') {
        Object.defineProperty(el, 'contentWindow', {
          configurable: true,
          get: () => ({
            focus: focusSpy,
            print: printSpy,
            addEventListener: (_evt: string, cb: () => void) => {
              afterPrintHandler = cb;
            },
            removeEventListener: vi.fn(),
          }),
        });
        setTimeout(() => {
          el.onload?.(new Event('load'));
        }, 0);
      }
      return el;
    });

    const blob = new Blob(['%PDF-1.4 fake'], { type: 'application/pdf' });
    const res = await printPdfBlobInIframe(blob);

    expect(res.success).toBe(true);
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(document.getElementById('bdmind-pdf-blob-print-iframe')).not.toBeNull();

    afterPrintHandler?.();
    expect(document.getElementById('bdmind-pdf-blob-print-iframe')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-pdf-url');
  });
});
