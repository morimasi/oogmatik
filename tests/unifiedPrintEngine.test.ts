import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  executeUnifiedPrint,
  WORKSHEET_PRINT_PROFILE,
  EXAM_PRINT_PROFILE,
  FASCICLE_PRINT_PROFILE,
  STUDIO_PRINT_PROFILE,
} from '../src/utils/print/UnifiedPrintEngine';

const mockPrint = vi.fn().mockResolvedValue(undefined);
const mockGenerateRealPdf = vi.fn().mockResolvedValue(new Blob(['pdf'], { type: 'application/pdf' }));

vi.mock('../src/utils/print/OverlayPrinter', () => ({
  print: (...args: unknown[]) => mockPrint(...args),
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

  it('action="print" iken OverlayPrinter.print çağırmalı', async () => {
    const result = await executeUnifiedPrint(
      { selector: '.worksheet-page', title: 'Yazdir_Test', action: 'print' },
      WORKSHEET_PRINT_PROFILE
    );

    expect(mockPrint).toHaveBeenCalledTimes(1);
    expect(result).toBeNull();
  });
});
