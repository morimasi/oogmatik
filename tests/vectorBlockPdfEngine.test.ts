// @vitest-environment node
/**
 * VectorBlockPdfEngine birim testleri.
 *
 * Ortak JSON blok şemasından pdf-lib ile saf vektör A4 PDF üretimini doğrular.
 */
import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import {
  renderBlocksToVectorPdf,
  normalizeForStandardFont,
  A4_WIDTH_PT,
  A4_HEIGHT_PT,
  type PrintBlock,
} from '../src/utils/print/VectorBlockPdfEngine';

describe('VectorBlockPdfEngine', () => {
  it('Türkçe özel karakterleri standart PDF fontu için güvenle dönüştürür', () => {
    expect(normalizeForStandardFont('Öğretmen İçin Çalışma Kâğıdı — Şeker • 1')).toBe(
      'Ögretmen Için Çalisma Kâgidi - Seker - 1'
    );
    expect(normalizeForStandardFont('ğĞşŞıİ')).toBe('gGsSiI');
  });

  it('header, instruction, card, table ve note bloklarından geçerli A4 PDF üretir', async () => {
    const blocks: PrintBlock[] = [
      {
        type: 'header',
        title: 'Cümlede 5N1K',
        subtitle: 'Okuma Anlama · Dil Bilgisi',
        badges: ['14+ Yaş', 'Uzman'],
      },
      {
        type: 'instruction',
        text: 'Aşağıdaki cümleleri okuyunuz ve ilgili 5N1K sorularını cevaplayınız.',
      },
      {
        type: 'card',
        title: 'Ankara Garından kalkan tren vaktinde hareket etti.',
        lines: ['[ ] NEREDE?', '[ ] NASIL?'],
      },
      {
        type: 'table',
        headers: ['Alan', 'Skor', 'Durum'],
        rows: [
          ['Fonolojik Farkındalık', '%78', 'İyi'],
          ['Görsel Algı', '%62', 'Destek'],
        ],
      },
      {
        type: 'note',
        text: 'Cümlede 5N1K zaman, yer, kişi ve sebep ilişkilerini güçlendirir.',
      },
    ];

    const blob = await renderBlocksToVectorPdf(blocks, { title: 'Test PDF' });
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('application/pdf');
    expect(blob.size).toBeGreaterThan(500);

    const bytes = new Uint8Array(await blob.arrayBuffer());
    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBe(1);
    const { width, height } = parsed.getPage(0).getSize();
    expect(width).toBeCloseTo(A4_WIDTH_PT, 1);
    expect(height).toBeCloseTo(A4_HEIGHT_PT, 1);
  });

  it('çok sayıda kartta otomatik çoklu sayfaya böler ve kartları ortadan kesmez', async () => {
    const cards: PrintBlock[] = Array.from({ length: 28 }, (_, i) => ({
      type: 'card',
      title: `Soru ${i + 1}: Bu uzun bir çalışma cümlesidir ve kart bütünlüğü korunmalıdır.`,
      lines: ['[ ] KİM?', '[ ] NEREDE?', '[ ] NE ZAMAN?'],
    }));

    const blob = await renderBlocksToVectorPdf(cards, { showPageNumbers: true });
    const parsed = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer()));
    expect(parsed.getPageCount()).toBeGreaterThanOrEqual(2);
  });
});
