/**
 * BDMIND - İlerleme özeti (snapshot) saf hesaplama yardımcıları
 * Hem istemci `progressService` hem sunucu `progressAdminService` tarafından kullanılır.
 */

import type { ActivityCompletion, StudentProgressSnapshot } from '../types/progress.js';
import { achievementService } from './achievementService.js';

export function buildUpdatedProgressSnapshot(
  current: StudentProgressSnapshot | null,
  studentId: string,
  latestCompletion: ActivityCompletion
): StudentProgressSnapshot {
  const nowIso = new Date().toISOString();

  if (!current) {
    const initialSnapshot: StudentProgressSnapshot = {
      studentId,
      overallScore: latestCompletion.score,
      totalTimeSpent: latestCompletion.duration / 3600,
      activitiesCompleted: 1,
      skillDistribution: [
        {
          category: latestCompletion.activityType,
          score: latestCompletion.score,
          totalActivities: 1,
          lastTested: latestCompletion.timestamp,
          trend: 'stable',
        },
      ],
      weeklyActivity: [],
      recentActivities: [latestCompletion],
      achievements: [],
      lastUpdated: nowIso,
    };

    const initialBadges = achievementService.checkAndAwardAchievements(initialSnapshot);
    return { ...initialSnapshot, achievements: initialBadges };
  }

  const existingBadges = current.achievements || [];
  const newlyAwardedBadges = achievementService.checkAndAwardAchievements(current);
  const activitiesCompleted = current.activitiesCompleted + 1;

  const skillDistribution = (current.skillDistribution || []).map((skill) => ({ ...skill }));
  const activityCategory = latestCompletion.activityType;
  const skillIndex = skillDistribution.findIndex((s) => s.category === activityCategory);

  if (skillIndex > -1) {
    const skill = skillDistribution[skillIndex];
    skill.score = Math.round(
      (skill.score * skill.totalActivities + latestCompletion.score) / (skill.totalActivities + 1)
    );
    skill.totalActivities += 1;
    skill.lastTested = latestCompletion.timestamp;
    skill.trend = latestCompletion.score >= skill.score ? 'up' : 'down';
  } else {
    skillDistribution.push({
      category: activityCategory,
      score: latestCompletion.score,
      totalActivities: 1,
      lastTested: latestCompletion.timestamp,
      trend: 'stable',
    });
  }

  return {
    ...current,
    overallScore: Math.round(
      (current.overallScore * current.activitiesCompleted + latestCompletion.score) /
        activitiesCompleted
    ),
    totalTimeSpent: current.totalTimeSpent + latestCompletion.duration / 3600,
    activitiesCompleted,
    lastUpdated: nowIso,
    achievements: [...existingBadges, ...newlyAwardedBadges],
    recentActivities: [latestCompletion, ...(current.recentActivities || []).slice(0, 4)],
    skillDistribution,
  };
}
