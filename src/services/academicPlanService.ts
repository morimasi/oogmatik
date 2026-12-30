/**
 * Akademik Plan modülü saf yardımcıları:
 * ilerleme hesabı, gün tamamlama, revizyon kaydı ve gerçek uyum denetimi.
 */

import { Curriculum, CurriculumDay, CurriculumRevision } from '../types';

/** Boş aktiviteli gün tamamlanmış sayılmaz. */
export const isDayCompleted = (day: CurriculumDay): boolean => {
  const activities = day.activities ?? [];
  if (day.isCompleted) return true;
  return activities.length > 0 && activities.every((activity) => activity.status === 'completed');
};

/** Takvim boşsa NaN değil 0 döner. */
export const calculatePlanProgress = (schedule: CurriculumDay[] | undefined): number => {
  if (!schedule || schedule.length === 0) return 0;
  const completed = schedule.filter(isDayCompleted).length;
  return Math.round((completed / schedule.length) * 100);
};

export interface PlanCompliance {
  compliant: boolean;
  issues: string[];
}

/**
 * Sabit "MEB Uyumlu" rozeti yerine planın kendi verisinden gerçek denetim.
 */
export const evaluatePlanCompliance = (
  plan: Pick<Curriculum, 'goals' | 'schedule' | 'startDate' | 'durationDays' | 'studentId'>
): PlanCompliance => {
  const issues: string[] = [];
  if (!plan.studentId) issues.push('Plan bir öğrenciye bağlı değil.');
  if (!plan.goals || plan.goals.length === 0) issues.push('En az bir öğrenme hedefi eklenmeli.');
  if (!plan.schedule || plan.schedule.length === 0) {
    issues.push('Takvim akışında gün bulunmuyor.');
  } else {
    if (plan.durationDays > 0 && plan.schedule.length < plan.durationDays) {
      issues.push(`Takvimde ${plan.durationDays} günün ${plan.schedule.length} tanesi tanımlı.`);
    }
    if (plan.schedule.some((day) => (day.activities ?? []).length === 0)) {
      issues.push('Aktivitesi olmayan günler var.');
    }
  }
  if (!plan.startDate || Number.isNaN(new Date(plan.startDate).getTime())) {
    issues.push('Başlangıç tarihi geçersiz.');
  }
  return { compliant: issues.length === 0, issues };
};

export interface RevisionInput {
  changeDescription: string;
  previousValue: string;
  newValue: string;
  author?: string;
}

export const createPlanRevision = ({
  changeDescription,
  previousValue,
  newValue,
  author = 'Öğretmen',
}: RevisionInput): CurriculumRevision => {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `rev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    date: new Date().toISOString(),
    author,
    changeDescription,
    previousValue,
    newValue,
  };
};

export const appendPlanRevision = (
  existing: CurriculumRevision[] | undefined,
  revision: CurriculumRevision,
  max = 50
): CurriculumRevision[] => {
  const next = [...(existing ?? []), revision];
  return next.length > max ? next.slice(next.length - max) : next;
};
