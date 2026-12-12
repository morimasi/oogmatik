import { useCallback } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { profileShareService } from '../../../services/profileShareService';
import type { SharedModuleType, SharedProfileSnapshot } from '../../../types/profile';

interface UseProfileShareReturn {
  shareModule: (
    recipientId: string,
    moduleType: SharedModuleType,
    snapshot: SharedProfileSnapshot,
    message?: string
  ) => Promise<boolean>;
}

export const useProfileShare = (): UseProfileShareReturn => {
  const { user } = useAuthStore();

  const shareModule = useCallback(async (
    recipientId: string,
    moduleType: SharedModuleType,
    snapshot: SharedProfileSnapshot,
    message?: string
  ): Promise<boolean> => {
    if (!user?.id || !recipientId || recipientId === user.id) return false;

    const id = await profileShareService.shareModule({
      ownerId: user.id,
      ownerName: user.name || 'Bilinmiyor',
      recipientId,
      moduleType,
      permission: 'view',
      snapshot,
      message,
    });
    return id !== null;
  }, [user]);

  return { shareModule };
};
