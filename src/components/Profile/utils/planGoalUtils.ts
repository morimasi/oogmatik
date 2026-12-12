import type { CurriculumBepGoal } from '../../../types/core';

export interface SmartBepGoalDraft {
  objective: string;
  measurableIndicator: string;
  supportStrategies: string;
  relevance: string;
  targetDate: string;
}

export const isSmartBepGoalComplete = (goal: CurriculumBepGoal): boolean =>
  !!goal.objective.trim() &&
  !!goal.measurableIndicator.trim() &&
  goal.supportStrategies.some(strategy => !!strategy.trim()) &&
  !!goal.relevance.trim() &&
  isValidDate(goal.targetDate);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isValidDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export const createSmartBepGoal = (draft: SmartBepGoalDraft): CurriculumBepGoal | null => {
  const objective = draft.objective.trim();
  const measurableIndicator = draft.measurableIndicator.trim();
  const relevance = draft.relevance.trim();
  const targetDate = draft.targetDate.trim();
  const supportStrategies = draft.supportStrategies
    .split(/\r?\n/)
    .map(strategy => strategy.trim())
    .filter(Boolean);

  const goal: CurriculumBepGoal = {
    objective,
    measurableIndicator,
    supportStrategies,
    relevance,
    targetDate,
    progress: 'not_started',
  };
  return isSmartBepGoalComplete(goal) ? goal : null;
};

export const normalizeCurriculumBepGoals = (value: unknown): CurriculumBepGoal[] => {
  if (!Array.isArray(value)) return [];

  return value.flatMap((goal): CurriculumBepGoal[] => {
    if (typeof goal === 'string') {
      return [{
        objective: goal,
        measurableIndicator: '',
        supportStrategies: [],
        relevance: '',
        targetDate: '',
        progress: 'not_started',
      }];
    }

    if (!isRecord(goal)) return [];

    const rawProgress = goal.progress;
    const progress: CurriculumBepGoal['progress'] =
      rawProgress === 'achieved' || rawProgress === 'completed'
        ? 'achieved'
        : rawProgress === 'in_progress'
          ? 'in_progress'
          : 'not_started';
    const rawStrategies = goal.supportStrategies;
    const supportStrategies = Array.isArray(rawStrategies)
      ? rawStrategies.filter((strategy): strategy is string => typeof strategy === 'string' && !!strategy.trim())
      : typeof rawStrategies === 'string'
        ? rawStrategies.split(/\r?\n/).map(strategy => strategy.trim()).filter(Boolean)
        : [];

    return [{
      objective: typeof goal.objective === 'string' ? goal.objective : '',
      measurableIndicator: typeof goal.measurableIndicator === 'string' ? goal.measurableIndicator : '',
      supportStrategies,
      relevance: typeof goal.relevance === 'string' ? goal.relevance : '',
      targetDate: typeof goal.targetDate === 'string' ? goal.targetDate : '',
      progress,
    }];
  });
};
