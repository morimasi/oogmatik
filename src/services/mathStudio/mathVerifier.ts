import { evaluate } from 'mathjs';
import nerdamer from 'nerdamer';
import { AppError } from '../../utils/AppError';

/**
 * AI veya şablon tarafından üretilen matematiksel ifadeyi ve beklenen cevabı
 * deterministik (mathjs + nerdamer CAS) olarak doğrular.
 * Uyuşmazlık durumunda `AppError('MATH_VERIFICATION_FAILED')` fırlatır.
 */
export function verifyNumericOrSymbolic(
  expression: string,
  expectedAnswer: string
): { valid: boolean; computed: string } {
  try {
    const computedVal: unknown = evaluate(expression);
    const expectedVal: unknown = evaluate(expectedAnswer);
    if (
      typeof computedVal === 'number' &&
      typeof expectedVal === 'number' &&
      Number.isFinite(computedVal) &&
      Number.isFinite(expectedVal) &&
      Math.abs(computedVal - expectedVal) < 1e-6
    ) {
      return { valid: true, computed: String(computedVal) };
    }
    if (String(computedVal) === String(expectedVal)) {
      return { valid: true, computed: String(computedVal) };
    }
  } catch {
    try {
      const diff = nerdamer(`simplify((${expression}) - (${expectedAnswer}))`).text();
      if (diff === '0') {
        return { valid: true, computed: expectedAnswer };
      }
    } catch {
      // Sembolik doğrulama da başarısız
    }
  }

  throw new AppError(
    'Üretilen matematiksel ifade doğrulanamadı.',
    'MATH_VERIFICATION_FAILED',
    422,
    { expression, expectedAnswer },
    true
  );
}
