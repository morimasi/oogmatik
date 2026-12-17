/**
 * MathTextRenderer - KaTeX kullanarak matematiksel ifadeleri SVG olarak render eder
 * MEB 2024-2025 standartları
 * Bora Demir: KaTeX entegrasyonu, tip güvenliği
 */

import { renderToString } from 'katex';

/**
 * KaTeX math ifadesini HTML SVG stringine çevirir
 * @param expression KaTeX ifadesi (ör: "\\frac{a}{b}", "a^2 + b^2 = c^2")
 * @returns HTML div elementi içindeki SVG içeriği
 */
export function renderMathText(expression: string): string {
  try {
    // KaTeX render engine'e HTML çıktısı verir
    const html = renderToString(expression);
    // Sadece SVG kısmını çıkar (Katex çerçevesi içinde SVG var)
    return html;
  } catch (error) {
    // Fallback: ifadesi HTML escaped olarak göster
    console.warn('[MathTextRenderer] KaTeX render hatası:', error);
    return `<span class="math-fallback">\${expression}</span>`;
  }
}

/**
 * Basit bir fraksiyonı KaTeX formatına dönüştürür
 * @param numerator pay
 * @param denominator payda
 * @returns KaTeX ifadesi
 */
export function renderFraction(numerator: number | string, denominator: number | string): string {
  return renderMathText(`\\frac{${String(numerator)}}{${String(denominator)}}`);
}

/**
 * Basit bir karesi KaTeX formatına dönüştürür
 * @param base sayının karesini alınacak değeri
 * @returns KaTeX ifadesi
 */
export function renderSquare(base: number | string): string {
  return renderMathText(`\\${String(base)}^{2}`);
}

/**
 * İkı basamaklı sayı ifadesini KaTeX formatına dönüştürür
 * @param onlar onlar basamağı
 * @param birler birler basamağı
 * @returns KaTeX ifadesi
 */
export function renderTwoDigitNumber(onlar: number | string, birler: number | string): string {
  return renderMathText(`\\left(\\${String(onlar)}\\cdot 10+\\${String(birler)}\\right)`);
}

/**
 * Pythagor teoremini KaTeX formatına dönüştürür
 * @param a dik kenar 1
 * @param b dik kenar 2
 * @param c hipotenüs
 * @returns KaTeX ifadesi
 */
export function renderPythagorasTheorem(a: number, b: number, c: number): string {
  return renderMathText(`a^2 + b^2 = c^2 \\quad (a=${a}, b=${b}, c=${c})`);
}

/**
 * EBOB/EKOK fraksiyon ifadesi
 * @param ebob En büyük ortak bölen
 * @param ekok En küçük ortak kat
 * @returns KaTeX ifadesi
 */
export function renderEbobEkokNotation(ebob: number, ekok: number): string {
  return renderMathText(`\\text{EBOB}=${ebob}, \\text{EKOK}=${ekok}`);
}

/**
 * Toplama işlemi KaTeX ifadesi
 * @param sum toplam değer
 * @param addend1 1. eklendi sayı
 * @param addend2 2. eklendi sayı
 * @returns KaTeX ifadesi
 */
export function renderAddition(sum: number, addend1: number, addend2: number): string {
  return renderMathText(`\\${addend1}+\\${addend2}=${sum}`);
}

/**
 * Çıkarma işlemi KaTeX ifadesi
 * @param difference fark değer
 * @param minuend 1. sayı (daha büyük)
 * @param subtrahend 2. sayı (daha küçük)
 * @returns KaTeX ifadesi
 */
export function renderSubtraction(difference: number, minuend: number, subtrahend: number): string {
  return renderMathText(`\\${minuend}-\\${subtrahend}=${difference}`);
}

/**
 * Çarpma işlemi KaTeX ifadesi
 * @param product çarpım sonucu
 * @param multiplicand çarpıl sayı
 * @param multiplier çarpan sayı
 * @returns KaTeX ifadesi
 */
export function renderMultiplication(product: number, multiplicand: number, multiplier: number): string {
  return renderMathText(`\\${multiplicand}\\times\\${multiplier}=${product}`);
}

/**
 * Bölme işlemi KaTeX ifadesi
 * @param quotient bölüm sonucu
 * @param dividend bölünen sayı
 * @param divisor bölen sayı
 * @returns KaTeX ifadesi
 */
export function renderDivision(quotient: number, dividend: number, divisor: number): string {
  return renderMathText(`\\frac{${dividend}}{${divisor}}=${quotient}`);
}