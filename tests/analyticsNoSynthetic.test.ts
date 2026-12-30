import { describe, expect, it } from 'vitest';
import { SavedAssessment } from '../src/types';
import {
  buildAnalyticsReportHtml,
  buildAnonymizedAnalyticsExport,
  buildTrendSeries,
  filterAssessmentsByPeriod,
  normalizeAssessment,
} from '../src/services/studentAnalyticsService';

const makeAssessment = (
  id: string,
  createdAt: string,
  scores: Record<string, number>,
  extra: Partial<SavedAssessment> = {}
): SavedAssessment =>
  ({
    id,
    userId: 'teacher-1',
    studentId: 'student-secret-id',
    studentName: 'Gizli Öğrenci Adı',
    gender: 'Kız',
    age: 9,
    grade: '3',
    createdAt,
    report: {
      overallSummary: `${id} özeti`,
      scores,
      chartData: [{ label: 'Dikkat', value: scores.attention ?? 0, fullMark: 100 }],
      analysis: { strengths: ['Güçlü yön'], weaknesses: ['Destek alanı'], errorAnalysis: [] },
      roadmap: [{ activityId: 'ACT-1', reason: 'Neden', frequency: 'Haftada 2' }],
    },
    ...extra,
  }) as SavedAssessment;

describe('studentAnalyticsService — gerçek veri, sahte metrik yok', () => {
  it('eksik/bozuk rapor alanlarında çökmeden normalize eder', () => {
    const broken = {
      id: 'broken-1',
      createdAt: 'not-a-date',
      studentName: 'Ad',
      report: { scores: { attention: 40, memory: 'bozuk' } },
    } as unknown as SavedAssessment;

    const normalized = normalizeAssessment(broken);
    expect(normalized.id).toBe('broken-1');
    expect(normalized.scores).toEqual({ attention: 40 });
    expect(normalized.overallSummary).toBe('');
    expect(normalized.strengths).toEqual([]);
    expect(normalized.roadmap).toEqual([]);
    expect(normalized.chartData).toEqual([]);
  });

  it('trend serisi yalnızca gerçek puanlardan ortalamayı hesaplar; sahte accuracy eklemez', () => {
    const first = makeAssessment('a1', '2026-11-01T10:00:00.000Z', { attention: 40, memory: 60 });
    const second = makeAssessment('a2', '2026-12-01T10:00:00.000Z', { attention: 80, memory: 80 });

    const trend = buildTrendSeries([second, first]);
    expect(trend.keys.sort()).toEqual(['attention', 'memory']);
    expect(trend.keys).not.toContain('accuracy');
    expect(trend.points.map((point) => point.average)).toEqual([50, 80]);
    expect(trend.points[0].scores).toEqual({ attention: 40, memory: 60 });
    expect(trend.points[1].scores).toEqual({ attention: 80, memory: 80 });
  });

  it('dönem filtresi son 30 gün ve tümünü doğru ayırır', () => {
    const now = new Date('2026-12-30T12:00:00.000Z');
    const recent = makeAssessment('recent', '2026-12-20T12:00:00.000Z', { attention: 50 });
    const old = makeAssessment('old', '2026-01-01T12:00:00.000Z', { attention: 30 });

    expect(filterAssessmentsByPeriod([recent, old], '30d', now).map((item) => item.id)).toEqual(['recent']);
    expect(filterAssessmentsByPeriod([recent, old], 'all', now)).toHaveLength(2);
  });

  it('anonim dışa aktarma öğrenci adı ve ID içermez, OGR- referansı ve KVKK notu içerir', () => {
    const assessment = makeAssessment('a1', '2026-12-01T10:00:00.000Z', { attention: 55 });
    const payload = buildAnonymizedAnalyticsExport([assessment], 'student-secret-id', 'all');
    const serialized = JSON.stringify(payload);

    expect(payload.studentRef.startsWith('OGR-')).toBe(true);
    expect(payload.kvkk.anonymized).toBe(true);
    expect(payload.kvkk.note).toContain('KVKK');
    expect(serialized).not.toContain('Gizli Öğrenci Adı');
    expect(serialized).not.toContain('student-secret-id');
  });

  it('HTML rapor anonimdir ve KVKK notu içerir', () => {
    const assessment = makeAssessment('a1', '2026-12-01T10:00:00.000Z', { attention: 55 });
    const payload = buildAnonymizedAnalyticsExport([assessment], 'student-secret-id', 'all');
    const html = buildAnalyticsReportHtml(payload);

    expect(html).toContain('Analiz Raporu');
    expect(html).toContain(payload.studentRef);
    expect(html).toContain('KVKK');
    expect(html).not.toContain('Gizli Öğrenci Adı');
    expect(html).not.toContain('student-secret-id');
  });
});
