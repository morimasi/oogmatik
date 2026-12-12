import { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { useStudentStore } from '../../../store/useStudentStore';
import { SavedAssessment, SavedWorksheet, Student, User, Curriculum } from '../../../types';
import { assessmentService } from '../../../services/assessmentService';
import { worksheetService } from '../../../services/worksheetService';
import { curriculumService } from '../../../services/curriculumService';
import { AppError } from '../../../utils/AppError';
import { logError } from '../../../utils/errorHandler';
import { ProfileData } from '../../../types/profile';

const calculateStreak = (activityLogs: unknown[]): number => {
  if (!activityLogs.length) return 0;
  const sorted = [...activityLogs]
    .map(log => {
      const l = log as Record<string, unknown>;
      const ts = l['timestamp'] as { toDate?: () => Date } | string | undefined;
      const raw = typeof ts === 'object' && ts?.toDate ? ts.toDate() : (ts ?? l['createdAt']);
      return new Date(raw as string);
    })
    .sort((a, b) => b.getTime() - a.getTime());

  let streak = 1;
  const today = new Date();
  const oneDayMs = 86400000;

  const lastDate = sorted[0];
  const daysSinceLast = Math.floor((today.getTime() - lastDate.getTime()) / oneDayMs);
  if (daysSinceLast > 1) return 0;

  for (let i = 1; i < sorted.length; i++) {
    const diff = Math.abs(sorted[i - 1].getTime() - sorted[i].getTime());
    if (diff <= oneDayMs * 1.5) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
};

export const useProfileData = (targetUser?: User): ProfileData => {
  const { user: authUser } = useAuthStore();
  const { students } = useStudentStore();

  const user = targetUser || authUser;
  const isReadOnly = !!targetUser && targetUser.id !== authUser?.id;

  const [assessments, setAssessments] = useState<SavedAssessment[]>([]);
  const [worksheets, setWorksheets] = useState<SavedWorksheet[]>([]);
  const [curriculums, setCurriculums] = useState<Curriculum[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!user) {
      setAssessments([]);
      setWorksheets([]);
      setCurriculums([]);
      setLoading(false);
      return;
    }
    if (isReadOnly) {
      setAssessments([]);
      setWorksheets([]);
      setCurriculums([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [asData, wsResult, plData] = await Promise.all([
        assessmentService.getUserAssessments(user.id),
        worksheetService.getUserWorksheets(user.id, 0, 1000),
        curriculumService.getUserCurriculums(user.id),
      ]);
      setAssessments(asData);
      setWorksheets(wsResult.items);
      setCurriculums(plData);
    } catch (e) {
      const err = e instanceof AppError ? e : new AppError(String(e), 'LOAD_DATA_ERROR', 500);
      logError(err, { context: 'useProfileData.loadData' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [user?.id, isReadOnly]);

  const performanceTrends = useMemo(() => {
    if (assessments.length < 2) return null;
    return assessments
      .slice(0, 5)
      .reverse()
      .map((a: SavedAssessment) => ({
        date: a.createdAt,
        score: a.report.scores.attention || 0,
      }));
  }, [assessments]);

  const monthlyNewStudents = useMemo(() => {
    const now = new Date();
    return students.filter((s: Student) => {
      if (!s.createdAt) return false;
      const created = new Date(s.createdAt);
      return created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth();
    }).length;
  }, [students]);

  const avgScore = useMemo(() => {
    if (assessments.length === 0) return 0;
    const total = assessments.reduce(
      (sum: number, a: SavedAssessment) => sum + (a.report.scores.attention || 0),
      0
    );
    return Math.round(total / assessments.length);
  }, [assessments]);

  const stats = useMemo(() => ({
    totalStudents: isReadOnly ? 0 : students.length,
    totalMaterials: worksheets.length,
    totalAssessments: assessments.length,
    totalPlans: curriculums.length,
    avgScore,
    monthlyNewStudents: isReadOnly ? 0 : monthlyNewStudents,
    weeklyProduction: Math.round(worksheets.filter((w: SavedWorksheet) => {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return new Date(w.createdAt) > weekAgo;
    }).length),
    streak: calculateStreak(worksheets),
  }), [isReadOnly, students.length, worksheets.length, assessments.length, curriculums.length, avgScore, monthlyNewStudents, worksheets]);

  const refreshData = async () => {
    await loadData();
  };

  return {
    user,
    isReadOnly,
    assessments: assessments as unknown as Record<string, unknown>[],
    worksheets,
    curriculums: curriculums as unknown as Record<string, unknown>[],
    loading,
    stats,
    performanceTrends,
    refreshData,
  };
};