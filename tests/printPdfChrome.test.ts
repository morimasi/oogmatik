/**
 * bdmind Print Engine — PDF chrome & metin güvenliği testleri
 *
 * Kapsam: WinAnsi Türkçe dönüşümü, KVKK uyumlu metadata, marka alt bilgisi
 * yardımcıları, görüntü kodlama seçimi, kağıt yerleşimi ve bellek koruması.
 */
import { describe, it, expect } from 'vitest';
import {
  BDMIND_PDF_AUTHOR,
  clampCaptureScale,
  clampFooterTitle,
  fitImageInBox,
  footerReservePx,
  formatPdfDate,
  pdfSafeText,
  resolveImageEncoding,
  buildSafePdfMetadata,
  PDF_FOOTER_BAND_MM,
} from '../src/utils/print/pdfChrome';

describe('pdfSafeText — WinAnsi Türkçe güvenliği', () => {
  it('Ç, Ö, Ü korunur (eskiden ASCII\'ye düşürülüyordu)', () => {
    expect(pdfSafeText('ÇÖZÜM ALANI')).toBe('ÇÖZÜM ALANI');
    expect(pdfSafeText('öğrenci çalışması')).toBe('ögrenci çalismasi');
  });

  it('WinAnsi dışı harfleri dönüştürür (Ğ, Ş, İ, ı)', () => {
    expect(pdfSafeText('ŞİMDİ')).toBe('SIMDI');
    expect(pdfSafeText('Iğdır')).toBe('Igdir');
  });

  it('tipografik tırnak, tire ve üç noktayı sadeleştirir', () => {
    expect(pdfSafeText('“Merhaba” – deneme…')).toBe('"Merhaba" - deneme...');
  });

  it('emoji ve sıfır genişlikli karakterleri temizler', () => {
    expect(pdfSafeText('Disleksi 🧩 test\u200B')).toBe('Disleksi test');
  });

  it('boş / tanımsız girdide güvenli davranır', () => {
    expect(pdfSafeText('')).toBe('');
    expect(pdfSafeText(undefined as unknown as string)).toBe('');
  });
});

describe('buildSafePdfMetadata — KVKK Madde 6', () => {
  it('yalnızca beyaz listedeki alanları üretir', () => {
    const meta = buildSafePdfMetadata({ title: 'Hızlı Okuma Çalışması' });
    expect(Object.keys(meta).sort()).toEqual(
      ['author', 'creationDate', 'creator', 'keywords', 'subject', 'title'].sort()
    );
  });

  it('öğrenci kimliği veya tanı bilgisi taşımaz', () => {
    const meta = buildSafePdfMetadata({ title: 'Materyal' });
    const serialized = JSON.stringify(meta).toLowerCase();
    expect(serialized).not.toContain('disleksi tanisi');
    expect(serialized).not.toContain('dehb');
    expect(serialized).not.toContain('destek profili');
    expect(meta.subject).toBe('Ozel egitim destek materyali');
    expect(meta.author).toBe(BDMIND_PDF_AUTHOR);
  });

  it('başlık yoksa güvenli varsayılan kullanır ve Türkçe metni sadeleştirir', () => {
    const meta = buildSafePdfMetadata({ title: '  Ğ ile Ş  ' });
    expect(meta.title).toBe('G ile S');
    expect(buildSafePdfMetadata({ title: '   ' }).title).toBe('bdmind Calisma Kagidi');
  });

  it('tarih damgası ISO biçimindedir', () => {
    const meta = buildSafePdfMetadata({ title: 'X', createdAt: new Date('2026-11-29T10:00:00Z') });
    expect(meta.creationDate).toBe('2026-11-29T10:00:00.000Z');
  });
});

describe('Alt bilgi yardımcıları', () => {
  it('footer bandı piksel karşılığı 6mm', () => {
    expect(PDF_FOOTER_BAND_MM).toBe(6);
    expect(footerReservePx(96 / 25.4)).toBe(23);
  });

  it('uzun başlığı kelime sınırında kısaltır ve ASCII üç nokta kullanır', () => {
    const title = clampFooterTitle(
      'Disleksi Destekli Hızlı Okuma ve Anlama Çalışma Kâğıdı Seti İkinci Bölüm',
      40
    );
    expect(title.length).toBeLessThanOrEqual(40);
    expect(title.endsWith('...')).toBe(true);
    expect(title).not.toContain('…');
  });

  it('kısa başlığı değiştirmez', () => {
    expect(clampFooterTitle('Kısa Başlık', 40)).toBe('Kisa Baslik');
  });

  it('tarihi gg.aa.yyyy biçiminde üretir', () => {
    expect(formatPdfDate(new Date(2026, 10, 29))).toBe('29.11.2026');
  });
});

describe('resolveImageEncoding — dosya boyutu dengesi', () => {
  it('yalnızca baskı kalitesi kayıpsız PNG üretir', () => {
    expect(resolveImageEncoding('print').format).toBe('PNG');
    expect(resolveImageEncoding('high').format).toBe('JPEG');
    expect(resolveImageEncoding('standard').format).toBe('JPEG');
  });

  it('yüksek kalite JPEG %90 üzerinde kalite kullanır', () => {
    expect(resolveImageEncoding('high').quality).toBeGreaterThanOrEqual(0.9);
    expect(resolveImageEncoding('standard').quality).toBeLessThan(
      resolveImageEncoding('high').quality
    );
  });
});

describe('fitImageInBox — kırpmasız yerleşim', () => {
  it('geniş görseli kutu genişliğine sığdırır (yatay oran korunur)', () => {
    const fitted = fitImageInBox({ width: 1000, height: 500 }, { widthMm: 180, heightMm: 200 });
    expect(fitted.widthMm).toBeCloseTo(180);
    expect(fitted.heightMm).toBeCloseTo(90);
    expect(fitted.xMm).toBeCloseTo(0);
    expect(fitted.yMm).toBeCloseTo(55);
  });

  it('uzun görseli kutu yüksekliğine sığdırır ve yatayda ortalar', () => {
    const fitted = fitImageInBox({ width: 500, height: 2000 }, { widthMm: 180, heightMm: 100 });
    expect(fitted.heightMm).toBeCloseTo(100);
    expect(fitted.widthMm).toBeCloseTo(25);
    expect(fitted.xMm).toBeCloseTo(77.5);
    expect(fitted.yMm).toBeCloseTo(0);
  });

  it('kutu ofsetini korur (kenar boşluğu)', () => {
    const fitted = fitImageInBox(
      { width: 100, height: 100 },
      { widthMm: 100, heightMm: 100, xMm: 8, yMm: 8 }
    );
    expect(fitted.xMm).toBeCloseTo(8);
    expect(fitted.yMm).toBeCloseTo(8);
  });

  it('bozuk kaynak ölçüsünde çökmez', () => {
    const fitted = fitImageInBox({ width: 0, height: 0 }, { widthMm: 100, heightMm: 100 });
    expect(fitted.widthMm).toBeCloseTo(100);
    expect(Number.isFinite(fitted.heightMm)).toBe(true);
  });
});

describe('clampCaptureScale — bellek koruması', () => {
  it('küçük sayfada istenen ölçeği korur', () => {
    expect(clampCaptureScale(100, 100, 3, 4_000_000)).toBe(3);
  });

  it('aşırı büyük sayfada ölçeği düşürür', () => {
    expect(clampCaptureScale(1000, 1000, 3, 4_000_000)).toBeCloseTo(2);
  });

  it('ölçek asla 1x altına inmez', () => {
    expect(clampCaptureScale(5000, 5000, 3, 4_000_000)).toBe(1);
  });

  it('geçersiz ölçek isteğinde 1x kullanır', () => {
    expect(clampCaptureScale(100, 100, 0, 4_000_000)).toBe(1);
    expect(clampCaptureScale(100, 100, Number.NaN, 4_000_000)).toBe(1);
  });
});
