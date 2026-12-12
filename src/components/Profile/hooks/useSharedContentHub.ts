import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { profileShareService, SharedContent } from '../../../services/profileShareService';
import { worksheetService } from '../../../services/worksheetService';
import { assessmentService } from '../../../services/assessmentService';
import { SavedWorksheet, SavedAssessment } from '../../../types';
import { useToastStore } from '../../../store/useToastStore';
import { logError } from '../../../utils/logger';
import {
  loadSharedReadState,
  saveSharedReadState,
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

// Okundu durumu Paylaşım Stüdyosu ile ortak yardımcılardan yönetilir.

export const useSharedContentHub = (enabled = true) => {
  const { user } = useAuthStore();
  const { info } = useToastStore();
  
  const [moduleItems, setModuleItems] = useState<SharedContent[]>([]);
  const [worksheets, setWorksheets] = useState<SavedWorksheet[]>([]);
  const [assessments, setAssessments] = useState<SavedAssessment[]>([]);
  const [readState, setReadState] = useState<Record<string, string>>(() => loadSharedReadState(user?.id));
  const [loading, setLoading] = useState(true);
  const prevUnreadCountRef = useRef<number | null>(null);

  useEffect(() => {
    setReadState(loadSharedReadState(user?.id));
  }, [user?.id]);

  // 1. Modül Paylaşımları (Realtime onSnapshot)
  useEffect(() => {
    if (!enabled || !user?.id) {
      setModuleItems([]);
      setWorksheets([]);
      setAssessments([]);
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
  }, [enabled, user?.id, info]);

  // 2. Materyal & Değerlendirme Paylaşımlarını Yükle
  const fetchSharedResources = useCallback(async () => {
    if (!enabled || !user?.id) {
      setWorksheets([]);
      setAssessments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [wsRes, assRes] = await Promise.all([
        worksheetService.getSharedWithMe(user.id, 0, 100),
        assessmentService.getSharedAssessments(user.id)
      ]);
      setWorksheets(wsRes.items || []);
      setAssessments(assRes || []);
    } catch (e) {
      logError('Paylaşılan kaynaklar yüklenemedi', { error: e });
    } finally {
      setLoading(false);
    }
  }, [enabled, user?.id]);

  useEffect(() => {
    fetchSharedResources();
  }, [fetchSharedResources]);

  // 3. Tüm Paylaşımları Bütünleşik / Birleşik Dizide Birleştir
  const unifiedItems: UnifiedSharedItem[] = [
    // Modül Paylaşımları
    ...moduleItems.map((m): UnifiedSharedItem => {
      const itemId = m.id || ['mod', m.ownerId, m.moduleType, m.createdAt].join('_');
      return {
        id: itemId,
        type: 'module',
        title: m.moduleType === 'analysis' ? 'Bilişsel Analiz Raporu' :
               m.moduleType === 'reports' ? 'Özel Eğitim Raporu' :
               m.moduleType === 'plans' ? 'Eğitim Planı (BEP)' : 'Profil Özeti',
        subtitle: m.moduleType.toUpperCase() + ' Modülü',
        senderName: m.ownerName,
        senderId: m.ownerId,
        createdAt: m.createdAt,
        readAt: m.readAt ?? readState[`module:${itemId}`],
        permission: m.permission,
        message: m.message,
        originalItem: m,
        moduleType: m.moduleType,
        contentId: m.contentId,
      };
    }),

    // Materyal Paylaşımları (Worksheets)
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
        readAt: readState[`worksheet:${w.id}`],
        permission: 'view',
        message: w.sharedMessage,
        originalItem: w,
      };
    }),

    // Değerlendirme Raporu Paylaşımları (Assessments)
    ...assessments.map((a): UnifiedSharedItem => ({
      id: a.id,
      type: 'assessment',
      title: 'Anonim Öğrenci — Bilişsel Değerlendirme',
      subtitle: `${a.grade} · ${a.age} Yaş`,
      senderName: a.sharedByName || 'Uzman',
      senderId: a.sharedBy,
      createdAt: a.createdAt,
      readAt: readState[`assessment:${a.id}`],
      permission: 'view',
      message: a.sharedMessage,
      originalItem: a,
      contentId: a.id,
    }))
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const unreadCount = unifiedItems.filter(i => !i.readAt).length;

  const markAsRead = useCallback(async (id: string, type: UnifiedSharedItem['type']) => {
    if (!user?.id) return;
    const readAt = new Date().toISOString();
    setReadState(prev => {
      const next = withSharedRead(prev, type, id, readAt);
      saveSharedReadState(user.id, next);
      return next;
    });
    if (type === 'module') {
      await profileShareService.markAsRead(id);
      setModuleItems(prev => prev.map(m => (m.id === id ? { ...m, readAt } : m)));
    }
  }, [user?.id]);

  const removeShare = useCallback(async (id: string, type: UnifiedSharedItem['type']): Promise<boolean> => {
    if (!user?.id) return false;
    try {
      if (type === 'module') {
        const ok = await profileShareService.removeShare(id);
        if (ok) setModuleItems(prev => prev.filter(m => m.id !== id));
        return !!ok;
      }
      if (type === 'worksheet') {
        // Alıcı kaydı silemez; yalnız kendisini sharedWith listesinden çıkarır.
        await worksheetService.removeFromSharedWithMe(id, user.id);
        setWorksheets(prev => prev.filter(w => w.id !== id));
        return true;
      }
      if (type === 'assessment') {
        await assessmentService.removeSharedAssessment(id, user.id);
        setAssessments(prev => prev.filter(assessment => assessment.id !== id));
        return true;
      }
      return false;
    } catch (e) {
      logError('Paylaşım kaldırılamadı', { error: e, context: 'useSharedContentHub.removeShare' });
      return false;
    }
  }, [user?.id]);

  return {
    unifiedItems,
    moduleItems,
    worksheets,
    assessments,
    loading,
    unreadCount,
    markAsRead,
    removeShare,
    refresh: fetchSharedResources,
  };
};
