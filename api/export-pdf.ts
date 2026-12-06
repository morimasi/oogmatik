import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { AppError } from '../src/utils/AppError';
import { PDFDocument, StandardFonts } from 'pdf-lib';

const ExportPdfRequestSchema = z.object({
  title: z.string().min(1).max(200).default('EduMind_Etkinlik'),
  paperSize: z.enum(['A4', 'Letter', 'Legal', 'Extreme_Yatay', 'Extreme_Dikey']).default('A4'),
  pages: z.array(z.string()).min(1).max(50).optional(),
  html: z.string().min(1).optional(),
}).refine((data) => Boolean(data.html || (data.pages && data.pages.length > 0)), {
  message: 'html veya pages alanlarından en az biri gereklidir.',
});

/**
 * POST /api/export-pdf
 * Ağır çoklu sayfa PDF üretimi için serverless endpoint.
 * KVKK Madde 6: Metadata'da öğrenci kimliği/tanı bilgisi tutulmaz.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({
      success: false,
      error: { message: 'Yalnızca POST isteği desteklenir.', code: 'METHOD_NOT_ALLOWED' },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  try {
    const parsed = ExportPdfRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(
        'Geçersiz PDF dışa aktarma isteği.',
        'VALIDATION_ERROR',
        400,
        { issues: parsed.error.issues },
        false
      );
    }

    const { title, pages = [] } = parsed.data;
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    pdfDoc.setTitle(title);
    pdfDoc.setCreator('bdmind Serverless PDF Engine');
    pdfDoc.setProducer('bdmind Print Engine v5.0 (pdf-lib)');
    pdfDoc.setCreationDate(new Date());

    for (const pageText of pages) {
      const page = pdfDoc.addPage([595.28, 841.89]); // A4
      page.drawText(pageText.slice(0, 2000), {
        x: 40,
        y: 780,
        size: 11,
        font,
        maxWidth: 515,
        lineHeight: 16,
      });
    }

    const pdfBytes = await pdfDoc.save();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${title.replace(/[^a-z0-9_-]/gi, '_')}.pdf"`);
    res.status(200).send(Buffer.from(pdfBytes));
  } catch (error) {
    const appErr =
      error instanceof AppError
        ? error
        : new AppError('PDF üretimi sırasında sunucu hatası oluştu.', 'SERVER_PDF_ERROR', 500, undefined, true);

    res.status(appErr.httpStatus).json({
      success: false,
      error: { message: appErr.userMessage, code: appErr.code },
      timestamp: new Date().toISOString(),
    });
  }
}
