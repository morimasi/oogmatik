import { describe, it, expect } from 'vitest';
import { verifyNumericOrSymbolic } from '../src/services/mathStudio/mathVerifier';
import { breakdownMathSteps } from '../src/services/mathStudio/stepBreakdown';
import { AppError } from '../src/utils/AppError';

describe('M2: Matematik Doğrulayıcı & Adım Kırılımı', () => {
  it('sayısal ifadeleri ve ondalıklı işlemleri toleranslı doğrular', () => {
    const res = verifyNumericOrSymbolic('0.1 + 0.2', '0.3');
    expect(res.valid).toBe(true);
  });

  it('birim dönüşümlerini mathjs ile doğrular', () => {
    const res = verifyNumericOrSymbolic('2 * 100 + 50', '250');
    expect(res.valid).toBe(true);
    expect(res.computed).toBe('250');
  });

  it('sembolik cebirsel eşitlikleri nerdamer ile doğrular', () => {
    const res = verifyNumericOrSymbolic('(x + 2)^2', 'x^2 + 4*x + 4');
    expect(res.valid).toBe(true);
  });

  it('hatalı AI cevabında AppError(MATH_VERIFICATION_FAILED) fırlatır', () => {
    expect(() => verifyNumericOrSymbolic('12 * 4', '45')).toThrow(AppError);
  });

  it('mathsteps ile denklem çözümünü adım adım kırar', () => {
    const steps = breakdownMathSteps('2x + 4 = 10');
    expect(steps.length).toBeGreaterThan(0);
  });
});
