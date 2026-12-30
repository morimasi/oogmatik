import { describe, expect, it } from 'vitest';
import { Curriculum, CurriculumDay } from '../src/types';
import {
  appendPlanRevision,
  calculatePlanProgress,
  createPlanRevision,
  evaluatePlanCompliance,
  isDayCompleted,
} from '../src/services/academicPlanService';

const makeDay = (day: number, status: 'pending' | 'completed', withActivity = true): CurriculumDay => ({
  day,
  focus: `Gün ${day} odağı`,
  isCompleted: false,
  activities: withActivity
    ? [
        {
          id: `act-${day}`,
          activityId: 'ACT-1',
          title: 'Aktivite',
          duration: 15,
          goal: 'Hedef',
          difficultyLevel: 'Orta',
          status,
        },
      ]
    : [],
});

const makePlan = (overrides: Partial<Curriculum> = {}): Curriculum => ({
  id: 'plan-1',
  studentId: 'student-1',
  studentName: 'Öğrenci',
  grade: '3',
  startDate: '2026-12-01T00:00:00.000Z',
  durationDays: 2,
  goals: ['Okuma akıcılığı hedefi'],
  schedule: [makeDay(1, 'completed'), makeDay(2, 'pending')],
  note: '',
  interests: [],
  weaknesses: [],
  ...overrides,
});

describe('academicPlanService — Sprint 2 güvenlik ve revizyon', () => {
  it('boş aktiviteli gün tamamlanmış sayılmaz', () => {
    expect(isDayCompleted(makeDay(1, 'pending', false))).toBe(false);
    expect(isDayCompleted(makeDay(1, 'completed', false))).toBe(false);
    expect(isDayCompleted(makeDay(1, 'completed', true))).toBe(true);
  });

  it('takvim boşsa ilerleme NaN değil 0 döner', () => {
    expect(calculatePlanProgress([])).toBe(0);
    expect(calculatePlanProgress(undefined)).toBe(0);
    expect(calculatePlanProgress([makeDay(1, 'completed'), makeDay(2, 'pending')])).toBe(50);
  });

  it('uyum denetimi eksik planı işaretler, tam planı uyumlu bulur', () => {
    const missingGoals = evaluatePlanCompliance(makePlan({ goals: [] }));
    expect(missingGoals.compliant).toBe(false);
    expect(missingGoals.issues.some((issue) => issue.includes('hedef'))).toBe(true);

    const emptySchedule = evaluatePlanCompliance(makePlan({ schedule: [] }));
    expect(emptySchedule.compliant).toBe(false);

    const emptyActivityDay = evaluatePlanCompliance(
      makePlan({ schedule: [makeDay(1, 'pending'), makeDay(2, 'pending', false)] })
    );
    expect(emptyActivityDay.compliant).toBe(false);
    expect(emptyActivityDay.issues.some((issue) => issue.includes('Aktivitesi olmayan'))).toBe(true);

    const complete = evaluatePlanCompliance(makePlan());
    expect(complete.compliant).toBe(true);
    expect(complete.issues).toEqual([]);
  });

  it('revizyon kaydı üretir ve eski kayıtları koruyarak ekler', () => {
    const first = createPlanRevision({
      changeDescription: 'Gün 1 düzenlendi',
      previousValue: 'Eski odak',
      newValue: 'Yeni odak',
    });
    expect(first.id).toBeTruthy();
    expect(first.author).toBe('Öğretmen');
    expect(first.date).toBeTruthy();

    const list = appendPlanRevision([first], { ...first, id: 'rev-2', changeDescription: 'İkinci' });
    expect(list).toHaveLength(2);
    expect(list[0].id).toBe(first.id);
    expect(list[1].id).toBe('rev-2');

    const capped = appendPlanRevision(list, { ...first, id: 'rev-3' }, 2);
    expect(capped).toHaveLength(2);
    expect(capped.map((item) => item.id)).toEqual(['rev-2', 'rev-3']);
  });
});
