import { describe, expect, it } from 'vitest';
import { sanitizeAssessmentForSharing } from '../src/services/assessmentShareUtils';
import type { SavedAssessment } from '../src/types';

describe('sanitizeAssessmentForSharing', () => {
  it('removes student identifiers and redacts the student name throughout the shared report', () => {
    const assessment: SavedAssessment = {
      id: 'assessment-1',
      userId: 'owner-1',
      studentId: 'student-1',
      studentName: 'Ada Yılmaz',
      gender: 'Kız',
      age: 9,
      grade: '3. Sınıf',
      createdAt: '2026-01-01T00:00:00.000Z',
      report: {
        overallSummary: 'Ada Yılmaz için dönem değerlendirmesi.',
        scores: { attention: 78 },
        chartData: [{ label: 'Dikkat', value: 78, fullMark: 100 }],
        analysis: {
          strengths: ['Ada Yılmaz yönergeleri izledi.'],
          weaknesses: ['ada yılmaz için ek tekrar önerilir.'],
          errorAnalysis: [],
        },
        roadmap: [{ activityId: 'reading', reason: 'Ada Yılmaz için', frequency: 'weekly' }],
      },
    };

    const shared = sanitizeAssessmentForSharing(assessment);

    expect(shared.studentName).toBe('Anonim Öğrenci');
    expect(shared).not.toHaveProperty('studentId');
    expect(shared.report.overallSummary).not.toContain('Ada Yılmaz');
    expect(shared.report.analysis.strengths[0]).not.toContain('Ada Yılmaz');
    expect(shared.report.analysis.weaknesses[0]).not.toContain('ada yılmaz');
    expect(shared.report.roadmap[0].reason).toContain('Anonim Öğrenci');
    expect(shared.report.scores).toEqual({ attention: 78 });
  });
});
