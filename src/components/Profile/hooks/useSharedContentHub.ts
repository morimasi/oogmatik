import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { profileShareService, SharedContent } from '../../../services/profileShareService';
import { worksheetService } from '../../../services/worksheetService';
import { assessmentService } from '../../../services/assessmentService';
import { SavedWorksheet, SavedAssessment } from '../../../types';
import { useToastStore } from '../../../store/useToastStore';
import { logError } from '../../../utils/logger';
import {
  isSharedRead,
  loadSharedReadState,
  saveSharedReadState,
  sharedReadEntryKey,
  withSharedRead,
} from '../../sharedStudio/sharedReadState';

export interface UnifiedSharedItem {
  id: string;
  type: 'module' | 'worksheet' | 'assessment';
  title: string;
  subtitle: string;
  senderName: string;
  senderId?: string;
  createdAt: string;
  readAt?: string;
  permission: 'view' | 'edit';
  message?: string;
  originalItem: SharedContent | SavedWorksheet | SavedAssessment;
  moduleType?: SharedContent['moduleType'];
  contentId?: string;
}

export const useSharedContentHub = () => {
  const { user } = useAuthStore();
  const { info, success, error: toastError } = useToastStore();

  const [moduleItems, setModuleItems] = useState<SharedContent[]>([]);
  const [sentItems, setSentItems] = useState<SharedContent[]>([]);
  const [worksheets, setWorksheets] = useState<SavedWorksheet[]>([]);
  const [assessments, setAssessments] = useState<SavedAssessment[]>([]);
  const [loading, setLoading] = useState(true);
  const [readState, setReadState] = useState<Record<string, string>>(() => loadSharedReadState(user?.id));
  const prevUnreadCountRef = useRef<number | null>(null);

  useEffect(() => {
    setReadState(loadSharedReadState(user?.id));
  }, [user?.id]);

  // 1. Modül Paylaşımları (Realtime onSnapshot)
  useEffect(() => {
    if (!user?.id) {
      setModuleItems([]);
      setLoading(false);
      return;
    }

    const unsub = profileShareService.subscribeToSharedWithMe(user.id, (items) => {
      setModuleItems(items);

      const unreadCount = items.filter(i => !i.readAt).length;
      if (prevUnreadCountRef.current !== null && unreadCount > prevUnreadCountRef.current) {
        const newest = items.find(i => !i.readAt);
        if (newest) {
          info(`📩 ${newest.ownerName} sizinle yeni bir profil içerik paylaşımında bulundu.`);
        }
      }
      prevUnreadCountRef.current = unreadCount;
    });

    return () => unsub();
  }, [user?.id, info]);

  // 2. Materyal, Değerlendirme & Giden Paylaşımları Yükle
  const fetchSharedResources = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [wsRes, assRes, mySent] = await Promise.all([
        worksheetService.getSharedWithMe(user.id, 0, 100),
        assessmentService.getSharedAssessments(user.id),
        profileShareService.getMySharedContent(user.id),
      ]);
      setWorksheets(wsRes.items || []);
      setAssessments(assRes || []);
      setSentItems(mySent || []);
    } catch (e) {
      logError('Paylaşılan kaynaklar yüklenemedi', { error: e });
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchSharedResources();
  }, [fetchSharedResources]);

  // 3. Tüm Paylaşımları Bütünleşik / Birleşik Dizide Birleştir
  const unifiedItems: UnifiedSharedItem[] = [
    // Modül Paylaşımları
    ...moduleItems.map((m): UnifiedSharedItem => ({
      id: m.id || `mod_${m.ownerId}_${m.moduleType}_${m.createdAt}`,
      type: 'module',
      title: m.moduleType === 'analysis' ? 'Bilişsel Analiz Raporu' :
             m.moduleType === 'reports' ? 'Özel Eğitim Raporu' :
             m.moduleType === 'plans' ? 'Eğitim Planı (BEP)' : 'Profil Özeti',
      subtitle: m.moduleType.toUpperCase() + ' Modülü',
      senderName: m.ownerName,
      senderId: m.ownerId,
      createdAt: m.createdAt,
      readAt: m.readAt,
      permission: m.permission,
      message: m.message,
      originalItem: m,
      moduleType: m.moduleType,
      contentId: m.contentId,
    })),

    // Materyal Paylaşımları (Worksheets) — okundu durumu kullanıcı bazlı localStorage'da
    ...worksheets.map((w): UnifiedSharedItem => {
      const isFascicle = w.category?.id === 'fascicle' || w.name?.toLowerCase().includes('fasikül');
      return {
        id: w.id,
        type: 'worksheet',
        title: w.name || 'Adsız Eğitim Materyali',
        subtitle: isFascicle ? 'Özel Eğitim Fasikülü' : (w.category?.title || 'Çalışma Kâğıdı'),
        senderName: w.sharedByName || 'Öğretmen',
        senderId: w.sharedBy,
        createdAt: w.createdAt,
        readAt: readState[sharedReadEntryKey('worksheet', w.id)],
        permission: 'view',
        originalItem: w,
      };
    }),

    // Değerlendirme Raporu Paylaşımları (Assessments)
    ...assessments.map((a): UnifiedSharedItem => ({
      id: a.id,
      type: 'assessment',
      title: `${a.studentName} — Bilişsel Değerlendirme`,
      subtitle: `${a.grade} · ${a.age} Yaş`,
      senderName: a.sharedByName || 'Uzman',
      senderId: a.sharedBy,
      createdAt: a.createdAt,
      readAt: readState[sharedReadEntryKey('assessment', a.id)],
      permission: 'view',
      originalItem: a,
      contentId: a.id,
    }))
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unreadCount = unifiedItems.filter(i => !i.readAt).length;

  const markLocalRead = useCallback((type: 'worksheet' | 'assessment', id: string) => {
    if (!user?.id) return;
    setReadState(prev => {
      if (isSharedRead(prev, type, id)) return prev;
      const next = withSharedRead(prev, type, id, new Date().toISOString());
      saveSharedReadState(user.id, next);
      return next;
    });
  }, [user?.id]);

  const markAsRead = useCallback(async (id: string, type: UnifiedSharedItem['type']) => {
    if (type === 'module') {
      await profileShareService.markAsRead(id);
      setModuleItems(prev => prev.map(m => m.id === id ? { ...m, readAt: new Date().toISOString() } : m));
    } else {
      markLocalRead(type, id);
    }
  }, [markLocalRead]);

  const markAllAsRead = useCallback(async () => {
    const now = new Date().toISOString();
    const unreadModules = moduleItems.filter(m => !m.readAt && m.id);
    const unreadWorksheets = worksheets.filter(w => !isSharedRead(readState, 'worksheet', w.id));
    const unreadAssessments = assessments.filter(a => !isSharedRead(readState, 'assessment', a.id));
    if (unreadModules.length === 0 && unreadWorksheets.length === 0 && unreadAssessments.length === 0) return;

    await Promise.all(unreadModules.map(m => profileShareService.markAsRead(m.id!)));
    if (unreadModules.length > 0) {
      setModuleItems(prev => prev.map(m => m.readAt ? m : { ...m, readAt: now }));
    }
    if (user?.id && (unreadWorksheets.length > 0 || unreadAssessments.length > 0)) {
      setReadState(prev => {
        let next = prev;
        for (const w of unreadWorksheets) next = withSharedRead(next, 'worksheet', w.id, now);
        for (const a of unreadAssessments) next = withSharedRead(next, 'assessment', a.id, now);
        saveSharedReadState(user.id, next);
        return next;
      });
    }
    success('Tüm okunmamış paylaşımlar okundu olarak işaretlendi.');
  }, [moduleItems, worksheets, assessments, readState, user?.id, success]);

  const removeShare = useCallback(async (id: string, type: UnifiedSharedItem['type']): Promise<boolean> => {
    if (type === 'module') {
      const ok = await profileShareService.removeShare(id);
      if (ok) {
        setModuleItems(prev => prev.filter(m => m.id !== id));
        success('Paylaşım kaldırıldı.');
      } else {
        toastError('Paylaşım kaldırılamadı.');
      }
      return !!ok;
    } else if (type === 'worksheet' && user?.id) {
      const ok = await worksheetService.unshareWorksheet(id, user.id);
      if (ok) {
        setWorksheets(prev => prev.filter(w => w.id !== id));
        success('Materyal paylaşımı listenizden kaldırıldı.');
      } else {
        toastError('Materyal paylaşımı kaldırılamadı.');
      }
      return ok;
    } else if (type === 'assessment' && user?.id) {
      await assessmentService.removeSharedAssessment(id, user.id);
      setAssessments(prev => prev.filter(a => a.id !== id));
      success('Değerlendirme raporu paylaşımı kaldırıldı.');
      return true;
    }
    return false;
  }, [user?.id, success, toastError]);

  const revokeSentShare = useCallback(async (id: string): Promise<boolean> => {
    const ok = await profileShareService.removeShare(id);
    if (ok) {
      setSentItems(prev => prev.filter(s => s.id !== id));
      success('Gönderilen paylaşım iptal edildi.');
    } else {
      toastError('Paylaşım iptal edilemedi.');
    }
    return ok;
  }, [success, toastError]);

  const archiveWorksheet = useCallback(async (item: SavedWorksheet): Promise<boolean> => {
    if (!user?.id) return false;
    try {
      await worksheetService.saveWorksheet(
        user.id,
        `${item.name} (Arşiv)`,
        item.activityType,
        item.worksheetData,
        item.icon,
        { id: 'archived', title: 'Arşivlenmiş' },
        item.styleSettings,
        item.studentProfile,
        item.studentId
      );
      success('Materyal kişisel arşivinize kopyalandı.');
      return true;
    } catch (e) {
      logError('Materyal arşivlenemedi', { error: e });
      toastError('Arşivleme sırasında bir hata oluştu.');
      return false;
    }
  }, [user?.id, success, toastError]);

  return {
    unifiedItems,
    moduleItems,
    sentItems,
    worksheets,
    assessments,
    loading,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeShare,
    revokeSentShare,
    archiveWorksheet,
    refresh: fetchSharedResources,
  };
};
