import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useToastStore } from '../store/useToastStore';
import { worksheetService } from '../services/worksheetService';
import { logError } from '../utils/logger';
import type { SavedWorksheet } from '../types';

/**
 * `?share=<id>` bağlantısını bir kez işler.
 * Erişim varsa materyali açar; yoksa dostça bir uyarı gösterip parametreyi temizler.
 */
export const useSharedLinkLoader = (
  onOpen: (worksheet: SavedWorksheet) => void,
  enabled = true
): void => {
  const { user } = useAuthStore();
  const { info, error: showError } = useToastStore();
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || !user?.id) return;

    const params = new URLSearchParams(window.location.search);
    const shareId = params.get('share')?.trim();
    if (!shareId || handledRef.current === shareId) return;
    handledRef.current = shareId;

    const cleanUrl = (): void => {
      const url = new URL(window.location.href);
      url.searchParams.delete('share');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    };

    info('Paylaşılan içerik hazırlanıyor...');
    worksheetService
      .getWorksheetById(shareId, user.id)
      .then((worksheet) => {
        onOpen(worksheet);
        cleanUrl();
        info(`"${worksheet.name}" paylaşım bağlantısından açıldı.`);
      })
      .catch((error: unknown) => {
        cleanUrl();
        logError(error instanceof Error ? error : String(error), { context: 'useSharedLinkLoader' });
        showError('Bu paylaşım bağlantısına erişiminiz yok veya içerik kaldırılmış.');
      });
  }, [enabled, user?.id, onOpen, info, showError]);
};
