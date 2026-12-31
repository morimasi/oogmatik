import { describe, it, expect } from 'vitest';
import { buildUpdatedProgressSnapshot } from '../src/services/progressSnapshot.js';
import type { ActivityCompletion, StudentProgressSnapshot } from '../src/types/progress.js';
import { ActivityType } from '../src/types/activity.js';

const completion = (score: number, overrides: Partial<ActivityCompletion> = {}): ActivityCompletion => ({
  id: 'c-1',
  studentId: 'student-1',
  activityType: ActivityType.DYSLEXIA_SYLLABLE_BREAK,
  timestamp: '2026-01-01T00:00:00.000Z',
  duration: 3600,
  score,
  difficulty: 'Orta',
  errors: [],
  targetSkills: [],
  ...overrides,
});

describe('buildUpdatedProgressSnapshot', () => {
  it('creates the initial snapshot for a new student', () => {
    const snapshot = buildUpdatedProgressSnapshot(null, 'student-1', completion(80));

    expect(snapshot.studentId).toBe('student-1');
    expect(snapshot.overallScore).toBe(80);
    expect(snapshot.activitiesCompleted).toBe(1);
    expect(snapshot.totalTimeSpent).toBe(1);
    expect(snapshot.skillDistribution).toHaveLength(1);
    expect(snapshot.recentActivities[0].id).toBe('c-1');
  });

  it('updates an existing snapshot without mutating the input', () => {
    const existing: StudentProgressSnapshot = {
      studentId: 'student-1',
      overallScore: 80,
      totalTimeSpent: 1,
      activitiesCompleted: 1,
      skillDistribution: [
        {
          category: ActivityType.DYSLEXIA_SYLLABLE_BREAK,
          score: 80,
          totalActivities: 1,
          lastTested: '2026-01-01T00:00:00.000Z',
          trend: 'stable',
        },
      ],
      weeklyActivity: [],
      recentActivities: [completion(80)],
      achievements: [],
      lastUpdated: '2026-01-01T00:00:00.000Z',
    };

    const updated = buildUpdatedProgressSnapshot(existing, 'student-1', completion(60, { id: 'c-2' }));

    expect(updated.overallScore).toBe(70);
    expect(updated.activitiesCompleted).toBe(2);
    expect(updated.totalTimeSpent).toBe(2);
    expect(updated.skillDistribution[0].score).toBe(70);
    expect(updated.skillDistribution[0].totalActivities).toBe(2);
    expect(updated.recentActivities).toHaveLength(2);
    expect(existing.activitiesCompleted).toBe(1);
    expect(existing.skillDistribution[0].score).toBe(80);
  });

  it('adds a new skill bucket for a new activity type', () => {
    const existing: StudentProgressSnapshot = {
      studentId: 'student-1',
      overallScore: 80,
      totalTimeSpent: 1,
      activitiesCompleted: 1,
      skillDistribution: [
        {
          category: ActivityType.DYSLEXIA_SYLLABLE_BREAK,
          score: 80,
          totalActivities: 1,
          lastTested: '2026-01-01T00:00:00.000Z',
          trend: 'stable',
        },
      ],
      weeklyActivity: [],
      recentActivities: [],
      achievements: [],
      lastUpdated: '2026-01-01T00:00:00.000Z',
    };

    const updated = buildUpdatedProgressSnapshot(
      existing,
      'student-1',
      completion(50, { activityType: ActivityType.SHORT_ANSWER })
    );

    expect(updated.skillDistribution).toHaveLength(2);
    expect(updated.skillDistribution[1].category).toBe(ActivityType.SHORT_ANSWER);
    expect(updated.skillDistribution[1].score).toBe(50);
  });
});
