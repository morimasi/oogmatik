// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '../src/types';

const mocks = vi.hoisted(() => ({
  authUser: { id: 'viewer', name: 'Viewer' },
  students: [{ id: 'viewer-student' }],
  getUserAssessments: vi.fn(),
  getUserWorksheets: vi.fn(),
  getUserCurriculums: vi.fn(),
}));

vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => ({ user: mocks.authUser }),
}));
vi.mock('../src/store/useStudentStore', () => ({
  useStudentStore: () => ({ students: mocks.students }),
}));
vi.mock('../src/services/assessmentService', () => ({
  assessmentService: { getUserAssessments: mocks.getUserAssessments },
}));
vi.mock('../src/services/worksheetService', () => ({
  worksheetService: { getUserWorksheets: mocks.getUserWorksheets },
}));
vi.mock('../src/services/curriculumService', () => ({
  curriculumService: { getUserCurriculums: mocks.getUserCurriculums },
}));

import { useProfileData } from '../src/components/Profile/hooks/useProfileData';

describe('useProfileData read-only target', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUserAssessments.mockResolvedValue([]);
    mocks.getUserWorksheets.mockResolvedValue({ items: [] });
    mocks.getUserCurriculums.mockResolvedValue([]);
  });

  it('does not load or expose the viewer’s records when asked for another user’s profile', async () => {
    const targetUser: User = {
      id: 'target-user',
      name: 'Target',
      email: 'target@example.test',
      role: 'teacher',
      avatar: '',
      createdAt: '2025-01-01T00:00:00.000Z',
      lastLogin: '2025-01-01T00:00:00.000Z',
      worksheetCount: 0,
      status: 'active',
      subscriptionPlan: 'free',
      favorites: [],
    };
    const { result } = renderHook(() => useProfileData(targetUser));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isReadOnly).toBe(true);
    expect(result.current.user?.id).toBe('target-user');
    expect(result.current.assessments).toEqual([]);
    expect(result.current.worksheets).toEqual([]);
    expect(result.current.curriculums).toEqual([]);
    expect(result.current.stats.totalStudents).toBe(0);
    expect(mocks.getUserAssessments).not.toHaveBeenCalled();
    expect(mocks.getUserWorksheets).not.toHaveBeenCalled();
    expect(mocks.getUserCurriculums).not.toHaveBeenCalled();
  });
});
