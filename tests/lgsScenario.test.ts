import { describe, it, expect } from 'vitest';
import { MathSeedEngine } from '../src/services/mathStudio/mathSeedEngine';
import { lgsScenarioSchema } from '../src/services/mathStudio/lgsScenarioSchema';
import { buildMathBarChartSpecs } from '../src/services/hybridStudio/strategies/buildMathCharts';

describe('M1 & M4 & M5: Seed Motoru, LGS Şeması ve Grafikler', () => {
  it('aynı seed ile birebir aynı sayı dizisini üretir', () => {
    const e1 = new MathSeedEngine('LGS-2026-A');
    const e2 = new MathSeedEngine('LGS-2026-A');
    const seq1 = [e1.int(1, 100), e1.int(1, 100), e1.int(1, 100)];
    const seq2 = [e2.int(1, 100), e2.int(1, 100), e2.int(1, 100)];
    expect(seq1).toEqual(seq2);
  });

  it('A ve B grubu varyantları için farklı tohumlar üretir', () => {
    const a = MathSeedEngine.createVariantSeed('LGS-101', 'A');
    const b = MathSeedEngine.createVariantSeed('LGS-101', 'B');
    expect(a).not.toBe(b);
  });

  it('lgsScenarioSchema geçerli bir MEB senaryosunu onaylar', () => {
    const parsed = lgsScenarioSchema.safeParse({
      mebCode: 'M.8.1.2.1',
      difficulty: 'LGS_Yeni_Nesil',
      title: 'Kütüphane Kitap Dağılımı',
      storyText: 'Bir okul kütüphanesinde 240 adet roman ve 160 adet bilim kitabı bulunmaktadır.',
      questionText: 'Tüm kitapların yüzde kaçı bilim kitabıdır?',
      verifiedAnswer: '40',
      hints: ['Toplam kitap sayısını bul.', 'Bilim kitaplarını toplama böl.', 'Sonucu 100 ile çarp.'],
      solutionSteps: ['Toplam = 240 + 160 = 400', 'Oran = 160 / 400 = 0.40 (%40)'],
      rubric: [{ stepNumber: 1, description: 'Toplam kitap sayısını doğru hesaplar', points: 5 }],
      pedagogicalNote: 'Yüzde ve oran-orantı ilişkisini günlük yaşam bağlamında ölçer.',
    });
    expect(parsed.success).toBe(true);
  });

  it('buildMathBarChartSpecs lokal koordinatlı ve strokeUniform: true çubuklar üretir', () => {
    const specs = buildMathBarChartSpecs({
      idPrefix: 'bc1',
      left: 80,
      top: 120,
      width: 300,
      height: 180,
      data: [
        { label: 'Roman', value: 240 },
        { label: 'Bilim', value: 160 },
      ],
      meta: {
        activityType: 'MATH_PROBLEM',
        signature: 'sig_bc',
        strategy: 'math-visual',
        updatedAt: '2026-12-06T00:00:00.000Z',
      },
    });
    const bars = specs.filter((s) => s.hxKind === 'chart-bar');
    expect(bars).toHaveLength(2);
    expect(bars.every((b) => b.strokeUniform === true)).toBe(true);
  });
});
