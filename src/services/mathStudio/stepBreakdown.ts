import * as mathsteps from 'mathsteps';

/**
 * Cebirsel ifade veya denklemi `google/mathsteps` kullanarak
 * öğrenci/öğretmen için adım adım çözüm basamaklarına ayırır.
 */
export function breakdownMathSteps(input: string): string[] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  if (trimmed.includes('=')) {
    const steps = mathsteps.solveEquation(trimmed);
    return steps
      .map((s, idx) => {
        const expr = s.newEquation?.ascii() ?? s.oldEquation?.ascii() ?? '';
        return expr ? `${idx + 1}. Adım (${s.changeType}): ${expr}` : '';
      })
      .filter(Boolean);
  }

  const steps = mathsteps.simplifyExpression(trimmed);
  return steps
    .map((s, idx) => {
      const expr = s.newNode?.toString() ?? s.oldNode?.toString() ?? '';
      return expr ? `${idx + 1}. Adım (${s.changeType}): ${expr}` : '';
    })
    .filter(Boolean);
}
