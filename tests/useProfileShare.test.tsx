// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useProfileShare } from '../src/components/Profile/hooks/useProfileShare';

const mocks = vi.hoisted(() => ({
  shareModule: vi.fn(),
  subscribeToSharedWithMe: vi.fn(),
}));

vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => ({ user: { id: 'owner-1', name: 'Öğretmen' } }),
}));

vi.mock('../src/services/profileShareService', () => ({
  profileShareService: {
    shareModule: mocks.shareModule,
    subscribeToSharedWithMe: mocks.subscribeToSharedWithMe,
  },
}));

describe('useProfileShare', () => {
  afterEach(() => vi.clearAllMocks());

  it('creates view-only snapshot shares without opening a second realtime subscription', async () => {
    mocks.shareModule.mockResolvedValue('share-1');
    const snapshot = {
      title: 'Profil Özeti',
      summary: 'Toplu içerik sayıları.',
      metrics: { totalStudents: 2 },
    };
    const { result } = renderHook(() => useProfileShare());
    let shared = false;

    await act(async () => {
      shared = await result.current.shareModule('recipient-1', 'overview', snapshot, 'Not');
    });

    expect(shared).toBe(true);
    expect(mocks.shareModule).toHaveBeenCalledWith({
      ownerId: 'owner-1',
      ownerName: 'Öğretmen',
      recipientId: 'recipient-1',
      moduleType: 'overview',
      permission: 'view',
      snapshot,
      message: 'Not',
    });
    expect(mocks.subscribeToSharedWithMe).not.toHaveBeenCalled();
  });
});
