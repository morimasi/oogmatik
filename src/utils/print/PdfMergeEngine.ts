/**
 * bdmind Print Engine — Çoklu PDF Birleştirme & Damgalama Motoru (pdf-lib)
 *
 * Farklı adaptörlerden (ör. @react-pdf/renderer, html2canvas-pro, jsPDF)
 * üretilen PDF Blob'larını tek bir A4 fasikül/kitapçık PDF'inde birleştirir.
 * KVKK Madde 6: Metadata'da öğrenci kimliği/tanı bilgisi bulunmaz.
 */

import { PDFDocument } from 'pdf-lib';
import { AppError } from '../../utils/AppError';
import { logError } from '../../utils/logger.js';

export interface MergePdfOptions {
  /** PDF başlığı (güvenli metadata için) */
  title?: string;
  /** Üretici bilgisi */
  creator?: string;
}

/**
 * Birden fazla PDF Blob'unu tek bir PDF Blob'unda birleştirir.
 */
export async function mergePdfBlobs(
  blobs: Blob[],
  options?: MergePdfOptions
): Promise<Blob> {
  if (!blobs || blobs.length === 0) {
    throw new AppError(
      'Birleştirilecek PDF dosyası bulunamadı.',
      'PDF_MERGE_EMPTY',
      400,
      undefined,
      false
    );
  }

  try {
    const mergedPdf = await PDFDocument.create();

    for (const blob of blobs) {
      const arrayBuffer = await blob.arrayBuffer();
      const sourcePdf = await PDFDocument.load(arrayBuffer);
      const copiedPages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
      copiedPages.forEach((page) => {
        // MediaBox uyumsuzluğunu (Letter vs A4) önlemek için standart A4'e normalize et
        page.setSize(595.28, 841.89);
        mergedPdf.addPage(page);
      });
    }

    // KVKK Madde 6 uyumlu güvenli metadata
    mergedPdf.setTitle(options?.title ?? 'EduMind Etkinlik Fasikülü');
    mergedPdf.setCreator(options?.creator ?? 'bdmind UnifiedPrintEngine');
    mergedPdf.setProducer('bdmind Print Engine v5.0 (pdf-lib)');
    mergedPdf.setCreationDate(new Date());

    const mergedBytes = await mergedPdf.save();
    return new Blob([mergedBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  } catch (error) {
    const details =
      typeof error === 'object' && error !== null && !Array.isArray(error)
        ? (error as Record<string, unknown>)
        : { message: String(error) };
    logError('[PdfMergeEngine] PDF birleştirme hatası:', details);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      'PDF sayfaları birleştirilirken bir hata oluştu.',
      'PDF_MERGE_ERROR',
      500,
      details,
      true
    );
  }
}
