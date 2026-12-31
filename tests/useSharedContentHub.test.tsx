// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

const authUser = { id: 'user-1' };
vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => ({ user: authUser }),
}));

const toast = { info: vi.fn(), success: vi.fn(), error: vi.fn() };
vi.mock('../src/store/useToastStore', () => ({
  useToastStore: () => toast,
}));

vi.mock('../src/services/profileShareService', () => ({
  profileShareService: {
    subscribeToSharedWithMe: (_userId: string, onUpdate: (items: unknown[]) => void) => {
      onUpdate([]);
      return () => {};
    },
    getMySharedContent: async () => [],
    markAsRead: vi.fn().mockResolvedValue(true),
  },
}));

vi.mock('../src/services/worksheetService', () => ({
  worksheetService: {
    getSharedWithMe: async () => ({
      items: [
        { id: 'ws-1', name: 'Materyal', createdAt: '2026-01-01T00:00:00.000Z', sharedByName: 'Öğretmen', sharedBy: 'owner-1' } as unknown as import('../src/types').SavedWorksheet,
      ],
      count: 1,
    }),
    unshareWorksheet: vi.fn().mockResolvedValue(true),
    saveWorksheet: vi.fn(),
  },
}));

vi.mock('../src/services/assessmentService', () => ({
  assessmentService: {
    getSharedAssessments: async () => [
      { id: 'as-1', studentName: 'Ada', age: 9, grade: '3', createdAt: '2026-01-02T00:00:00.000Z', sharedByName: 'Uzman', sharedBy: 'owner-2', report: { scores: {} } } as unknown as import('../src/types').SavedAssessment,
    ],
    removeSharedAssessment: vi.fn(),
  },
}));

import { useSharedContentHub } from '../src/components/Profile/hooks/useSharedContentHub';

describe('useSharedContentHub', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('materyal ve değerlendirme okundu durumunu kullanıcı anahtarından okur', async () => {
    localStorage.setItem('bdmind_shared_read_user-1', JSON.stringify({ 'worksheet:ws-1': '2026-01-03T00:00:00.000Z' }));

    const { result } = renderHook(() => useSharedContentHub());

    await waitFor(() => expect(result.current.loading).toBe(false));

    const worksheet = result.current.unifiedItems.find((item) => item.id === 'ws-1');
    const assessment = result.current.unifiedItems.find((item) => item.id === 'as-1');
    expect(worksheet?.readAt).toBe('2026-01-03T00:00:00.000Z');
    expect(assessment?.readAt).toBeUndefined();
    expect(result.current.unreadCount).toBe(1);
  });

  it('markAsRead materyal için localStorage durumunu günceller', async () => {
    const { result } = renderHook(() => useSharedContentHub());

    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.markAsRead('ws-1', 'worksheet');
    });

    const parsed = JSON.parse(localStorage.getItem('bdmind_shared_read_user-1') || '{}');
    expect(parsed['worksheet:ws-1']).toBeTruthy();
    const worksheet = result.current.unifiedItems.find((item) => item.id === 'ws-1');
    expect(worksheet?.readAt).toBeTruthy();
  });
});