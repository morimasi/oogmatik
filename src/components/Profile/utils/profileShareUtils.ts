import type { SharedModuleType, SharedProfileSnapshot } from '../../../types/profile';

interface ProfileShareStats {
  totalStudents: number;
  totalMaterials: number;
  totalAssessments: number;
  totalPlans: number;
  avgScore: number;
}

export const buildProfileShareSnapshot = (
  moduleType: SharedModuleType,
  stats: ProfileShareStats,
): SharedProfileSnapshot => {
  switch (moduleType) {
    case 'overview':
      return {
        title: 'Profil Özeti',
        summary: 'Profil alanındaki genel içerik sayıları.',
        metrics: {
          totalStudents: stats.totalStudents,
          totalMaterials: stats.totalMaterials,
          totalAssessments: stats.totalAssessments,
          totalPlans: stats.totalPlans,
        },
      };
    case 'analysis':
      return {
        title: 'Analiz Özeti',
        summary: 'Değerlendirmelerin toplu dikkat skoru özeti.',
        metrics: {
          totalAssessments: stats.totalAssessments,
          averageAttention: stats.avgScore,
        },
      };
    case 'plans':
      return {
        title: 'Plan Özeti',
        summary: 'Kayıtlı eğitim planlarının toplamı.',
        metrics: { totalPlans: stats.totalPlans },
      };
    case 'reports':
      return {
        title: 'Rapor Özeti',
        summary: 'Kayıtlı değerlendirme raporlarının toplu özeti.',
        metrics: {
          totalAssessments: stats.totalAssessments,
          averageAttention: stats.avgScore,
        },
      };
  }
};

export const buildCurriculumShareSnapshot = (goalCount: number): SharedProfileSnapshot => {
  const safeGoalCount = Number.isFinite(goalCount) ? Math.max(0, Math.floor(goalCount)) : 0;
  return {
    title: 'Eğitim Planı Özeti',
    summary: `Seçilen planda ${safeGoalCount} hedef bulunuyor.`,
    metrics: { totalPlans: 1, totalGoals: safeGoalCount },
  };
};
