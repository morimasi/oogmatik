import { describe, expect, it } from 'vitest';
import {
  buildCurriculumShareSnapshot,
  buildProfileShareSnapshot,
} from '../src/components/Profile/utils/profileShareUtils';

const stats = {
  totalStudents: 4,
  totalMaterials: 12,
  totalAssessments: 7,
  totalPlans: 3,
  avgScore: 82,
  monthlyNewStudents: 1,
  weeklyProduction: 2,
  streak: 5,
};

describe('buildProfileShareSnapshot', () => {
  it('creates an overview snapshot from aggregate counts only', () => {
    expect(buildProfileShareSnapshot('overview', stats)).toEqual({
      title: 'Profil Özeti',
      summary: 'Profil alanındaki genel içerik sayıları.',
      metrics: {
        totalStudents: 4,
        totalMaterials: 12,
        totalAssessments: 7,
        totalPlans: 3,
      },
    });
  });

  it('shares only aggregate analysis values without student records', () => {
    expect(buildProfileShareSnapshot('analysis', stats)).toEqual({
      title: 'Analiz Özeti',
      summary: 'Değerlendirmelerin toplu dikkat skoru özeti.',
      metrics: {
        totalAssessments: 7,
        averageAttention: 82,
      },
    });
  });

  it('does not expose plan or report records in module snapshots', () => {
    expect(buildProfileShareSnapshot('plans', stats).metrics).toEqual({ totalPlans: 3 });
    expect(buildProfileShareSnapshot('reports', stats).metrics).toEqual({
      totalAssessments: 7,
      averageAttention: 82,
    });
  });

  it('creates a curriculum share snapshot without student identifiers', () => {
    expect(buildCurriculumShareSnapshot(3)).toEqual({
      title: 'Eğitim Planı Özeti',
      summary: 'Seçilen planda 3 hedef bulunuyor.',
      metrics: { totalPlans: 1, totalGoals: 3 },
    });
  });
});
