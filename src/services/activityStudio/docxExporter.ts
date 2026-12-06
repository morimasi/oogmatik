import { Document, Packer, Paragraph, TextRun } from 'docx';
import type { ContentBlock } from '../../types/activityStudio';

/**
 * Etkinlik bloklarını Lexend font standardında düzenlenebilir Word (.docx) belgesine dönüştürür.
 * KVKK Madde 6: Öğrenci adı, tanı ve skor metadata'ya eklenmez.
 */
export async function buildStudioDocxBlob(
  title: string,
  blocks: ContentBlock[],
  pedagogicalNote?: string
): Promise<Blob> {
  const children: Paragraph[] = [
    new Paragraph({
      children: [
        new TextRun({
          text: title || 'Çalışma Kâğıdı',
          bold: true,
          size: 32,
          font: 'Lexend',
        }),
      ],
      spacing: { after: 240 },
    }),
  ];

  blocks.forEach((block, index) => {
    const text =
      typeof block.content === 'string' ? block.content : `Etkinlik Bloğu ${index + 1}`;
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text,
            size: block.type === 'title' ? 28 : 22,
            bold: block.type === 'title',
            font: 'Lexend',
          }),
        ],
        spacing: { after: 160 },
      })
    );
  });

  if (pedagogicalNote) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `Öğretmen Notu: ${pedagogicalNote}`,
            italics: true,
            size: 18,
            font: 'Lexend',
          }),
        ],
        spacing: { before: 240 },
      })
    );
  }

  const doc = new Document({
    title: 'bdmind Etkinlik Çalışma Kâğıdı',
    description: 'Kişiselleştirilmiş Eğitim Materyali',
    sections: [{ children }],
  });

  return Packer.toBlob(doc);
}
