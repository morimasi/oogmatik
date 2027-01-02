import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import {
  executeUnifiedPrint,
  generateVerificationQrSvg,
  applySinglePageFit,
  applyEcoPrintMode,
  WORKSHEET_PRINT_PROFILE,
  EXAM_PRINT_PROFILE,
  FASCICLE_PRINT_PROFILE,
  STUDIO_PRINT_PROFILE,
} from '../src/utils/print/UnifiedPrintEngine';
import { mergePdfBlobs } from '../src/utils/print/PdfMergeEngine';
import { capturePageAsPngWithHtmlToImage } from '../src/utils/print/CaptureEngine';

vi.mock('html-to-image', () => ({
  toPng: vi.fn().mockResolvedValue('data:image/png;base64,iVBORw0KGgo='),
}));

const mockPrint = vi.fn().mockResolvedValue(undefined);
const mockPrintIsolated = vi.fn().mockResolvedValue(true);
const mockGenerateRealPdf = vi.fn().mockResolvedValue(new Blob(['pdf'], { type: 'application/pdf' }));

vi.mock('../src/utils/print/OverlayPrinter', () => ({
  print: (...args: unknown[]) => mockPrint(...args),
}));

vi.mock('../src/utils/print/IsolatedIframePrinter', () => ({
  printInIsolatedIframe: (...args: unknown[]) => mockPrintIsolated(...args),
}));

vi.mock('../src/utils/print/PDFGenerator', () => ({
  generateRealPdf: (...args: unknown[]) => mockGenerateRealPdf(...args),
}));

describe('UnifiedPrintEngine', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('varsayılan ve özelleştirilmiş profilleri doğru tanımlamalı', () => {
    expect(WORKSHEET_PRINT_PROFILE.id).toBe('worksheet');
    expect(EXAM_PRINT_PROFILE.grayscale).toBe(true);
    expect(FASCICLE_PRINT_PROFILE.bookmarks).toBe(true);
    expect(STUDIO_PRINT_PROFILE.showPageNumbers).toBe(false);
  });

  it('action="download" iken generateRealPdf çağırmalı ve kancaları çalıştırmalı', async () => {
    const beforeCapture = vi.fn();
    const afterComplete = vi.fn();

    const blob = await executeUnifiedPrint(
      { selector: '.worksheet-page', title: 'Test_Etkinlik', action: 'download' },
      { ...EXAM_PRINT_PROFILE, beforeCapture, afterComplete }
    );

    expect(beforeCapture).toHaveBeenCalledWith('.worksheet-page');
    expect(mockGenerateRealPdf).toHaveBeenCalledTimes(1);
    expect(afterComplete).toHaveBeenCalledWith(blob);
    expect(blob).toBeInstanceOf(Blob);
  });

  it('action="print" iken varsayılan olarak IsolatedIframePrinter çağırmalı', async () => {
    const result = await executeUnifiedPrint(
      { selector: '.worksheet-page', title: 'Yazdir_Test', action: 'print' },
      WORKSHEET_PRINT_PROFILE
    );

    expect(mockPrintIsolated).toHaveBeenCalledTimes(1);
    expect(mockPrint).toHaveBeenCalledTimes(0);
    expect(result).toBeNull();
  });

  it('mergePdfBlobs birden fazla PDF Blobunu tek bir PDFte birleştirmeli', async () => {
    const doc1 = await PDFDocument.create();
    doc1.addPage([595, 842]);
    const bytes1 = await doc1.save();

    const doc2 = await PDFDocument.create();
    doc2.addPage([595, 842]);
    doc2.addPage([595, 842]);
    const bytes2 = await doc2.save();

    const mergedBlob = await mergePdfBlobs(
      [
        new Blob([bytes1.buffer as ArrayBuffer], { type: 'application/pdf' }),
        new Blob([bytes2.buffer as ArrayBuffer], { type: 'application/pdf' }),
      ],
      { title: 'Birlesik_Fasikul' }
    );

    expect(mergedBlob).toBeInstanceOf(Blob);
    const mergedDoc = await PDFDocument.load(await mergedBlob.arrayBuffer());
    expect(mergedDoc.getPageCount()).toBe(3);
    expect(mergedDoc.getTitle()).toBe('Birlesik_Fasikul');
  });

  it('engine="vector-pdf" iken vectorRenderer çalıştırmalı', async () => {
    const vectorBlob = new Blob(['vector'], { type: 'application/pdf' });
    const vectorRenderer = vi.fn().mockResolvedValue(vectorBlob);

    const result = await executeUnifiedPrint(
      { selector: '.exam-page', title: 'Vektor_Sinav', action: 'download' },
      { ...EXAM_PRINT_PROFILE, engine: 'vector-pdf', vectorRenderer }
    );

    expect(vectorRenderer).toHaveBeenCalledTimes(1);
    expect(result).toBe(vectorBlob);
  });

  it('capturePageAsPngWithHtmlToImage PNG data URL döndürmeli', async () => {
    const el = {} as HTMLElement;
    const dataUrl = await capturePageAsPngWithHtmlToImage(el, 2);
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it('PdfMergeEngine farklı boyutlu sayfaları standart A4 (595.28 x 841.89) boyutuna normalize etmeli', async () => {
    const letterDoc = await PDFDocument.create();
    letterDoc.addPage([612, 792]); // Letter
    const letterBytes = await letterDoc.save();

    const mergedBlob = await mergePdfBlobs([
      new Blob([letterBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
    ]);

    const mergedDoc = await PDFDocument.load(await mergedBlob.arrayBuffer());
    const { width, height } = mergedDoc.getPage(0).getSize();
    expect(width).toBeCloseTo(595.28, 1);
    expect(height).toBeCloseTo(841.89, 1);
  });

  it('generateVerificationQrSvg geçerli SVG QR kodu üretmeli', async () => {
    const svg = await generateVerificationQrSvg('https://oogmatik.app/cevap/123');
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
  });

  it('applySinglePageFit ve applyEcoPrintMode enabled=false iken güvenli no-op döndürmeli', () => {
    const restoreFit = applySinglePageFit('.worksheet-page', false);
    const restoreEco = applyEcoPrintMode('.worksheet-page', false);
    expect(() => restoreFit()).not.toThrow();
    expect(() => restoreEco()).not.toThrow();
  });
});
