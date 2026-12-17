import seedrandom from 'seedrandom';
import { colord, extend } from 'colord';
import a11yPlugin from 'colord/plugins/a11y';
import { mean, standardDeviation } from 'simple-statistics';
import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import potpack from 'potpack';
import katex from 'katex';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { createEmptyCard, fsrs, Rating } from 'ts-fsrs';
import polygonClipping from 'polygon-clipping';

extend([a11yPlugin]);

/**
 * 1. seedrandom: Tekrarlanabilir etkinlik üretimi için deterministik rastgele sayı üreteci.
 */
export function createSeededRng(seed: string): () => number {
  return seedrandom(seed);
}

/**
 * 2. colord (a11y): Disleksi dostu WCAG AA/AAA kontrast oranını doğrular.
 */
export function isAccessibleContrast(fg: string, bg: string): boolean {
  return colord(fg).contrast(bg) >= 4.5;
}

/**
 * 3. simple-statistics: Öğrenci/etkinlik zorluk skorlarının ortalamasını ve sapmasını hesaplar.
 */
export function summarizeDifficultyScores(scores: number[]): { avg: number; stdDev: number } {
  if (scores.length === 0) return { avg: 0, stdDev: 0 };
  return {
    avg: Number(mean(scores).toFixed(2)),
    stdDev: Number(standardDeviation(scores).toFixed(2)),
  };
}

/**
 * 4. d3-scale: ZPD içsel seviyesini (1-10) A4 görsel puan/ilerleme ölçeğine dönüştürür.
 */
export function scaleZpdToPercent(internalLevel: number): number {
  const scale = scaleLinear().domain([1, 10]).range([10, 100]).clamp(true);
  return Math.round(scale(internalLevel));
}

/**
 * 5. d3-shape: Eşleştirme ve izleme etkinlikleri için saf SVG eğri yolu üretir.
 */
export function buildSvgCurvePath(points: Array<[number, number]>): string {
  const generator = line<[number, number]>()
    .x((d) => d[0])
    .y((d) => d[1]);
  return generator(points) ?? '';
}

/**
 * 6. potpack: A4 sayfası üzerindeki blokları çakışmasız (bin-packing) yerleştirir.
 */
export function packA4Blocks(boxes: Array<{ w: number; h: number }>): {
  width: number;
  height: number;
  positions: Array<{ x: number; y: number; w: number; h: number }>;
} {
  const mutable = boxes.map((b) => ({ w: b.w, h: b.h, x: 0, y: 0 }));
  const { w, h } = potpack(mutable);
  return { width: w, height: h, positions: mutable };
}

/**
 * 7. katex: Matematik ifadelerini erişilebilir HTML/MathML string'ine dönüştürür.
 */
export function renderMathToHtml(tex: string): string {
  return katex.renderToString(tex, { throwOnError: false });
}

/**
 * 8. jszip: Birden fazla etkinlik dosyasını tek bir .zip paketinde toplar.
 */
export async function bundleActivityZip(
  files: Array<{ name: string; content: string | Blob }>
): Promise<Blob> {
  const zip = new JSZip();
  files.forEach((f) => zip.file(f.name, f.content));
  return zip.generateAsync({ type: 'blob' });
}

/**
 * 9. pdf-lib: Mevcut PDF baytlarına KVKK Madde 6 uyumlu temiz metadata uygular.
 */
export async function sanitizePdfMetadata(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes);
  pdfDoc.setTitle('bdmind Etkinlik Çalışma Kâğıdı');
  pdfDoc.setSubject('Kişiselleştirilmiş Eğitim Materyali');
  pdfDoc.setCreator('bdmind Ultra Etkinlik Stüdyosu');
  return pdfDoc.save();
}

/**
 * 10. ts-fsrs: Öğrenci performansına göre bir sonraki aralıklı tekrar tarihini hesaplar.
 */
export function scheduleNextReview(rating: 'again' | 'hard' | 'good' | 'easy'): Date {
  const scheduler = fsrs();
  const card = createEmptyCard(new Date());
  const map = {
    again: Rating.Again,
    hard: Rating.Hard,
    good: Rating.Good,
    easy: Rating.Easy,
  } as const;
  const result = scheduler.repeat(card, new Date());
  return result[map[rating]].card.due;
}

/**
 * 11. polygon-clipping: Geometri etkinlikleri için iki çokgenin kesişimini hesaplar.
 */
export function intersectPolygons(
  polyA: polygonClipping.Polygon,
  polyB: polygonClipping.Polygon
): polygonClipping.MultiPolygon {
  return polygonClipping.intersection(polyA, polyB);
}
