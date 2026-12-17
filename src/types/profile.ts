import type { SavedWorksheet, User } from '../types';

export interface ProfileData {
  user: User | null;
  isReadOnly: boolean;
  assessments: Record<string, unknown>[];
  worksheets: SavedWorksheet[];
  curriculums: Record<string, unknown>[];
  loading: boolean;
  stats: {
    totalStudents: number;
    totalMaterials: number;
    totalAssessments: number;
    totalPlans: number;
    avgScore: number;
    monthlyNewStudents: number;
    weeklyProduction: number;
    streak: number;
  };
  performanceTrends: Record<string, unknown>[] | null;
  refreshData: () => Promise<void>;
}

export type SharedModuleType = 'overview' | 'reports' | 'analysis' | 'plans';

export type SharedProfileMetric =
  | 'totalStudents'
  | 'totalMaterials'
  | 'totalAssessments'
  | 'totalPlans'
  | 'totalGoals'
  | 'averageAttention';

export interface SharedProfileSnapshot {
  title: string;
  summary: string;
  metrics: Partial<Record<SharedProfileMetric, number>>;
}