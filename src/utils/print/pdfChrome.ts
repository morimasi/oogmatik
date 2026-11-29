/**
 * bdmind Print Engine — PDF Chrome & Metin Güvenliği (v1.0)
 *
 * Tüm PDF üreticilerinin (PDFGenerator, sinavPdfGenerator, problemPdfGenerator)
 * paylaştığı premium katman:
 *  - WinAnsi güvenli Türkçe metin dönüşümü (jsPDF yerleşik Helvetica)
 *  - KVKK Madde 6 uyumlu, tanı/öğrenci kimliği içermeyen belge metadata'sı
 *  - Tek biçimli marka alt bilgisi (footer) + doğru "Sayfa x / y" numaralandırma
 *  - PDF yer imleri (outline) üretimi
 *  - Bitmap → kağıt yerleşimi ve bellek koruması için saf geometri yardımcıları
 *
 * Bu modül DOM'a ve ağa dokunmaz; test edilebilir saf fonksiyonlardan oluşur.
 */

import type { jsPDF } from 'jspdf';
import type { PdfQuality } from './types';

/** Marka / yazar bilgisi — öğrenciye ait hiçbir veri burada yer almaz. */
export const BDMIND_PDF_AUTHOR = 'bdmind - Bursa Disleksi EduMind';
export const BDMIND_PDF_CREATOR = 'bdmind AI Engine';
/** Alt bilgi bandı yüksekliği (mm). Mizanpaj bu kadar alanı footer'a ayırır. */
export const PDF_FOOTER_BAND_MM = 6;
/** Alt bilgide tek satırda gösterilecek maksimum başlık uzunluğu. */
export const PDF_FOOTER_TITLE_MAX = 58;

// ─── Metin Güvenliği ────────────────────────────────────────────────────────

/**
 * jsPDF yerleşik Helvetica (WinAnsi) yalnızca Latin-1 kümesini basabilir.
 * Ğ/Ş/İ/ı gibi harfler bozuk karaktere dönüşür; tipografik tırnak, tire ve
 * emoji ise PDF metninde çöp karakter üretir.
 *
 * NOT: Ç, Ö, Ü (ve küçükleri) WinAnsi'de GEÇERLİDİR ve korunur. Eskiden tüm
 * Türkçe harfler ASCII'ye düşürülüyordu; "Çözüm" → "Cozum" gibi kalite
 * kayıpları bu fonksiyonla giderilir.
 */
const WINANSI_MAP: ReadonlyArray<readonly [RegExp, string]> = [
  [/Ğ/g, 'G'],
  [/ğ/g, 'g'],
  [/Ş/g, 'S'],
  [/ş/g, 's'],
  [/İ/g, 'I'],
  [/ı/g, 'i'],
  [/[\u2018\u2019\u201A\u201B]/g, "'"],
  [/[\u201C\u201D\u201E\u201F]/g, '"'],
  [/[\u2013\u2014\u2212]/g, '-'],
  [/\u2026/g, '...'],
  [/[\u00A0\u2007\u202F\u2009\u200A]/g, ' '],
  [/[\u200B-\u200D\uFEFF]/g, ''],
  [/\u20BA/g, 'TL'],
  [/\u2192/g, '->'],
  [/\u2190/g, '<-'],
  [/\u2264/g, '<='],
  [/\u2265/g, '>='],
  [/\u00D7/g, 'x'],
  [/\u00B7/g, '-'],
  [/[\u2500-\u257F]/g, '-'],
];

/** Metni PDF'e güvenle basılabilecek hâle getirir. */
export const pdfSafeText = (input: string): string => {
  if (!input) return '';
  let out = String(input);
  for (const [pattern, replacement] of WINANSI_MAP) {
    out = out.replace(pattern, replacement);
  }
  // Latin-1 dışında kalan her şey (emoji, CJK, semboller) PDF metninde
  // bozuk kutu üretir; sessizce atılır.
  out = out.replace(/[^\u0000-\u00FF]/g, '');
  return out.replace(/[ \t]{2,}/g, ' ').trim();
};

/** Alt bilgi için başlığı kısaltır (kelime ortasından kesmez). */
export const clampFooterTitle = (input: string, max = PDF_FOOTER_TITLE_MAX): string => {
  const text = pdfSafeText(input);
  if (text.length <= max) return text;
  const sliced = text.slice(0, Math.max(1, max - 1));
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace > max * 0.5 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.trimEnd()}…`.replace('…', '...');
};

// ─── KVKK Uyumlu Metadata ───────────────────────────────────────────────────

export interface SafePdfMetadata {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  creationDate: string;
}

export interface SafePdfMetadataOptions {
  /** Kullanıcıya gösterilen materyal adı. Öğrenci kimliği buraya yazılmaz. */
  title?: string;
  /** Tarih damgası (test edilebilirlik için dışarıdan verilebilir). */
  createdAt?: Date;
}

/**
 * PDF metadata'sı üretir.
 *
 * KVKK Madde 6: öğrenci adı, tanısı ve skoru metadata'ya ASLA yazılmaz.
 * (Eski sürüm `activeStudent.diagnosis` uzunluğundan "destek profili"
 * türetip PDF konusuna yazıyordu — bu bir veri sızıntısıydı.)
 */
export const buildSafePdfMetadata = (options: SafePdfMetadataOptions = {}): SafePdfMetadata => {
  const rawTitle = (options.title ?? '').trim();
  const title = pdfSafeText(rawTitle || 'bdmind Calisma Kagidi').slice(0, 120);
  const createdAt = options.createdAt ?? new Date();
  return {
    title,
    author: BDMIND_PDF_AUTHOR,
    subject: 'Ozel egitim destek materyali',
    keywords: 'disleksi, ozel egitim, egitim materyali, bdmind',
    creator: BDMIND_PDF_CREATOR,
    creationDate: Number.isNaN(createdAt.getTime())
      ? new Date().toISOString()
      : createdAt.toISOString(),
  };
};

/** Metadata'yı jsPDF'e uygular. */
export const applySafePdfMetadata = (doc: jsPDF, metadata: SafePdfMetadata): void => {
  doc.setProperties({
    title: metadata.title,
    author: metadata.author,
    subject: metadata.subject,
    keywords: metadata.keywords,
    creator: metadata.creator,
  });
};

// ─── Ortak Alt Bilgi (Footer) ───────────────────────────────────────────────

export interface PdfChromeOptions {
  /** Materyal adı — alt bilginin ortasında görünür. */
  title?: string;
  /** Sol taraftaki marka/materyal notu. */
  footerNote?: string;
  /** "Sayfa x / y" gösterilsin mi? */
  pageNumbers?: boolean;
  /** Tarih damgası. `null` verilirse gösterilmez. */
  date?: Date | null;
  /** Sayfa kenar boşluğu (mm) — alt bilgi yerleşimi buna göre hesaplanır. */
  marginMm?: number;
  /** Mizanpajda footer için ayrılan bant (mm). 0 → kenar boşluğu içinde çizilir. */
  footerBandMm?: number;
}

export interface PdfChromeSummary {
  pages: number;
  /** Alt bilgi çizildi mi? */
  stamped: boolean;
}

const pad2 = (value: number): string => String(value).padStart(2, '0');

/** Türkçe kısa tarih — PDF metni için güvenli (gg.aa.yyyy). */
export const formatPdfDate = (date: Date): string =>
  `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.${date.getFullYear()}`;

/**
 * Tüm sayfalara tek biçimli marka alt bilgisi + doğru sayfa numarası basar.
 * İki geçişli üretim gerektirmez: jsPDF tüm sayfalar oluştuktan sonra gezilir,
 * böylece "Sayfa x / y" her zaman toplam sayfayı bilir.
 */
export const stampPdfChrome = (doc: jsPDF, options: PdfChromeOptions = {}): PdfChromeSummary => {
  const total = doc.getNumberOfPages();
  if (total < 1) return { pages: 0, stamped: false };

  const pageSize = doc.internal.pageSize;
  const pageW = pageSize.getWidth ? pageSize.getWidth() : pageSize.width;
  const pageH = pageSize.getHeight ? pageSize.getHeight() : pageSize.height;
  const marginMm = Math.max(2, options.marginMm ?? 8);
  const bandMm = Math.max(0, Math.min(options.footerBandMm ?? PDF_FOOTER_BAND_MM, marginMm + 6));
  const pageNumbers = options.pageNumbers ?? true;
  const footerNote = clampFooterTitle(options.footerNote ?? 'bdmind', 34);
  const title = clampFooterTitle(options.title ?? '');
  const showDate = options.date !== null;
  const dateText = showDate ? formatPdfDate(options.date ?? new Date()) : '';

  const bandBottom = pageH - marginMm;
  const hairlineY = bandMm > 0 ? bandBottom - bandMm + 0.4 : bandBottom - 0.4;
  const baselineY = bandMm > 0 ? hairlineY + 3.8 : bandBottom - 1.8;

  const left = pdfSafeText([footerNote, dateText].filter(Boolean).join(' - '));
  const center = title;

  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page);

    // İnce ayırıcı — içerik ile footer'ı görsel olarak böler.
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginMm, hairlineY, pageW - marginMm, hairlineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 132, 148);

    if (left) doc.text(left, marginMm, baselineY);
    if (center) doc.text(center, pageW / 2, baselineY, { align: 'center' });
    if (pageNumbers) {
      doc.text(pdfSafeText(`Sayfa ${page} / ${total}`), pageW - marginMm, baselineY, {
        align: 'right',
      });
    }
  }

  // Son sayfadan sonra imleci bırak (çağıran başka çizim yapmayacaksa önemsiz).
  doc.setPage(total);
  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(0, 0, 0);
  return { pages: total, stamped: true };
};

export interface PdfOutlineEntry {
  title: string;
  /** 1 tabanlı PDF sayfa numarası */
  page: number;
}

/** PDF yer imleri (okuyucu kenar çubuğu) ekler. */
export const addPdfOutlines = (doc: jsPDF, entries: PdfOutlineEntry[]): number => {
  if (!entries.length) return 0;
  const total = doc.getNumberOfPages();
  let added = 0;
  entries.forEach((entry) => {
    if (!Number.isFinite(entry.page) || entry.page < 1 || entry.page > total) return;
    const label = pdfSafeText(entry.title);
    if (!label) return;
    doc.outline.add(null, label.slice(0, 90), { pageNumber: entry.page });
    added += 1;
  });
  return added;
};

// ─── Geometri & Bellek Koruma ───────────────────────────────────────────────

export interface SourceBitmapSize {
  width: number;
  height: number;
}

export interface TargetBox {
  /** Kullanılabilir genişlik (mm) */
  widthMm: number;
  /** Kullanılabilir yükseklik (mm) */
  heightMm: number;
  /** Kutunun sol üst köşesi (mm) */
  xMm?: number;
  yMm?: number;
}

export interface FittedImage {
  widthMm: number;
  heightMm: number;
  xMm: number;
  yMm: number;
  /** Kaynak → hedef ölçek oranı (1 = birebir) */
  scale: number;
}

/**
 * Bitmap'i en-boy oranını KORUYARAK kutuya sığdırır ve ortalar.
 * İçerik asla kırpılmaz; taşma yerine küçültme yapılır.
 */
export const fitImageInBox = (source: SourceBitmapSize, box: TargetBox): FittedImage => {
  const boxW = Math.max(1, box.widthMm);
  const boxH = Math.max(1, box.heightMm);
  const x = box.xMm ?? 0;
  const y = box.yMm ?? 0;
  const srcW = Number.isFinite(source.width) && source.width > 0 ? source.width : 1;
  const srcH = Number.isFinite(source.height) && source.height > 0 ? source.height : 1;

  let widthMm = boxW;
  let heightMm = (srcH / srcW) * boxW;
  let scale = boxW / srcW;

  if (heightMm > boxH) {
    scale = boxH / srcH;
    heightMm = boxH;
    widthMm = srcW * scale;
  }

  return {
    widthMm,
    heightMm,
    xMm: x + (boxW - widthMm) / 2,
    yMm: y + (boxH - heightMm) / 2,
    scale,
  };
};

export interface PdfImageEncoding {
  format: 'PNG' | 'JPEG';
  /** JPEG kalitesi (0-1). PNG için 1. */
  quality: number;
  /** jsPDF sıkıştırma ipucu */
  compression: 'NONE' | 'FAST' | 'MEDIUM' | 'SLOW';
}

/**
 * Kalite → görüntü kodlaması.
 *
 * Eski davranış: `high` ve `print` PNG (kayıpsız) üretiyordu. 8 sayfalık bir
 * materyal 40–70 MB'a çıkıp tabletlerde indirmeyi kilitliyordu. Artık yalnızca
 * gerçek baskı kalitesi PNG; `high` yüksek kaliteli JPEG kullanır.
 */
export const resolveImageEncoding = (quality: PdfQuality): PdfImageEncoding => {
  if (quality === 'print') return { format: 'PNG', quality: 1, compression: 'MEDIUM' };
  if (quality === 'high') return { format: 'JPEG', quality: 0.94, compression: 'FAST' };
  return { format: 'JPEG', quality: 0.86, compression: 'FAST' };
};

/** Tek sayfa için izin verilen üst sınır (piksel). Aşımda yakalama ölçeği düşürülür. */
export const MAX_CAPTURE_PIXELS = 24_000_000;

/**
 * html2canvas ölçeğini bellek güvenli aralığa çeker.
 * Aşırı büyük canvas mobil Safari/Chrome'da sekme çökmesine yol açar.
 */
export const clampCaptureScale = (
  cssWidth: number,
  cssHeight: number,
  desiredScale: number,
  maxPixels: number = MAX_CAPTURE_PIXELS
): number => {
  const w = Math.max(1, cssWidth);
  const h = Math.max(1, cssHeight);
  const wanted = Number.isFinite(desiredScale) && desiredScale > 0 ? desiredScale : 1;
  const area = w * h;
  const maxScale = Math.sqrt(Math.max(1, maxPixels) / area);
  return Math.max(1, Math.min(wanted, Number.isFinite(maxScale) ? maxScale : wanted));
};

/** Footer bandı için piksel karşılığı (mizanpaj motoruna verilir). */
export const footerReservePx = (pxPerMm: number): number =>
  Math.round(PDF_FOOTER_BAND_MM * Math.max(1, pxPerMm));
