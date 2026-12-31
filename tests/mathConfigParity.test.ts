import { describe, it, expect } from 'vitest';
import { generateOfflineMathStudioProblems } from '../src/services/generators/mathStudio';
import type { MathProblemConfig } from '../src/types/math';

const baseConfig = {
  studentName: 'Ali',
  topic: 'Okul Kırtasiyesi',
  count: 4,
  numberRange: '1-20',
  selectedOperations: ['add', 'sub'],
  learningProfile: 'dyslexia',
  problemTypes: ['fill-in', 'true-false'],
  includeHints: true,
  includeVisuals: true,
};

describe('M3: MathStudio Config Parity Testleri', () => {
  it('problemTypes ayarını dinleyerek fill-in ve true-false üretir', () => {
    const res = generateOfflineMathStudioProblems(baseConfig as any);
    expect(res.problems).toHaveLength(4);
    expect(res.problems[0].type).toBe('fill-in');
    expect(res.problems[1].type).toBe('true-false');
    expect(res.problems[1].options).toEqual(['Doğru', 'Yanlış']);
  });

  it('includeHints: false ve includeVisuals: false olduğunda ipucu/SVG üretmez', () => {
    const res = generateOfflineMathStudioProblems({
      ...baseConfig,
      includeHints: false,
      includeVisuals: false,
    } as any);
    expect(res.problems.every((p) => p.operationHint === undefined)).toBe(true);
    expect(res.problems.every((p) => p.svgCode === undefined)).toBe(true);
  });

  it('üretilen SVG çıktılarında Lexend fontu kullanır', () => {
    const res = generateOfflineMathStudioProblems(baseConfig as any);
    expect(res.problems[0].svgCode).toContain('Lexend');
  });
});
