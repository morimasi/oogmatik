import { describe, it, expect } from 'vitest';
import { calculateNormativeScore, resolveAgeBand } from '../src/components/ScreeningAssessment/services/normativeScoring';
import { estimateAbilityEAP, selectNextItem, type CatItem } from '../src/components/ScreeningAssessment/services/adaptiveCatService';
import { analyzeKinematics } from '../src/components/ScreeningAssessment/services/kinematicAnalysis';
import { buildStudentProfileContext } from '../src/components/ScreeningAssessment/services/professionalAssessmentService';
import { evaluateReadingFluency } from '../src/components/ScreeningAssessment/services/FluencyAudioAnalyzer';
import { convertSubTestsToScreeningResult } from '../src/components/ScreeningAssessment/services/cognitiveBatteryAdapter';

describe('degerv2 — Bilişsel Değerlendirme v2 Servisleri', () => {
  it('yaş grubuna göre normatif z-skoru ve persentil hesaplar', () => {
    expect(resolveAgeBand(6)).toBe('5-7');
    expect(resolveAgeBand(9)).toBe('8-10');
    expect(resolveAgeBand(12)).toBe('11-13');
    expect(resolveAgeBand(15)).toBe('14+');

    const avgRes = calculateNormativeScore(70, 9, 'default');
    expect(avgRes.zScore).toBe(0);
    expect(avgRes.percentile).toBe(50);
    expect(avgRes.clinicalBand).toBe('average');

    const riskRes = calculateNormativeScore(35, 9, 'default');
    expect(riskRes.zScore).toBeLessThan(-1.5);
    expect(riskRes.clinicalBand).toBe('risk');
  });

  it('IRT/CAT motoru doğru/yanlış yanıtlara göre theta kestirir ve madde seçer', () => {
    const bank: CatItem[] = [
      { id: 'q1', discrimination: 1.2, difficulty: -1.0 },
      { id: 'q2', discrimination: 1.5, difficulty: 0.0 },
      { id: 'q3', discrimination: 1.3, difficulty: 1.2 },
    ];

    const next = selectNextItem(bank, new Set(['q1']), 0.1);
    expect(next?.id).toBe('q2');

    const state = estimateAbilityEAP([
      { item: bank[0], isCorrect: true },
      { item: bank[1], isCorrect: true },
      { item: bank[2], isCorrect: false },
    ]);
    expect(state.administeredCount).toBe(3);
    expect(state.theta).toBeGreaterThan(0);
    expect(state.seMeasurement).toBeGreaterThan(0);
  });

  it('kinematik analiz hız, basınç ve duraksama sayısını hesaplar', () => {
    const metrics = analyzeKinematics([
      { x: 0, y: 0, pressure: 0.4, timestamp: 1000 },
      { x: 30, y: 40, pressure: 0.8, timestamp: 1100 }, // mesafe=50, dt=100
      { x: 30, y: 40, pressure: 0.5, timestamp: 1600 }, // duraksama=500ms >= 350ms
    ]);

    expect(metrics.totalDurationMs).toBe(600);
    expect(metrics.totalDistancePx).toBe(50);
    expect(metrics.maxPressure).toBe(0.8);
    expect(metrics.pauseCount).toBe(1);
  });

  it('KVKK Madde 6: AI prompt bağlamında öğrenci adını anonimleştirir', () => {
    const ctx = buildStudentProfileContext({
      studentName: 'Ahmet Yılmaz',
      studentId: 'stu_123456',
      age: 9,
      grade: '3. Sınıf',
    });
    expect(ctx).not.toContain('Ahmet Yılmaz');
    expect(ctx).toContain('OGR-STU_12');
  });

  it('FluencyAudioAnalyzer WCPM ve doğruluk oranını hesaplar', () => {
    const res = evaluateReadingFluency('Ali topu tut ve koş', 'Ali topu tuttu ve koş', 30, 1);
    expect(res.totalWords).toBe(5);
    expect(res.correctWords).toBe(4);
    expect(res.wcpm).toBe(8);
    expect(res.accuracyRate).toBe(80);
    expect(res.errors).toHaveLength(1);
    expect(res.pauseCount).toBe(1);
  });

  it('cognitiveBatteryAdapter yaşa göre normatif persentil etiketi üretir', () => {
    const screening = convertSubTestsToScreeningResult(
      [
        {
          testId: 'selective_attention',
          name: 'Seçici Dikkat',
          score: 80,
          rawScore: 16,
          totalItems: 20,
          avgReactionTime: 450,
          accuracy: 80,
          status: 'completed',
          timestamp: Date.now(),
        },
      ],
      { studentName: 'Test Öğrenci', age: 9, grade: '3. Sınıf' }
    );
    expect(screening.categoryScores.attention.riskLabel).toContain('%');
  });
});
