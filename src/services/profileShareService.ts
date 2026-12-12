import { db } from './firebaseClient';
import { collection, addDoc, query, where, getDocs, doc, deleteDoc, updateDoc, onSnapshot, Timestamp, type Unsubscribe } from 'firebase/firestore';
import { logError } from '../utils/logger';

import type { SharedModuleType, SharedProfileSnapshot } from '../types/profile';

export type { SharedModuleType, SharedProfileSnapshot } from '../types/profile';
export type SharePermission = 'view';
type StoredSharePermission = SharePermission | 'edit';

export interface SharedContent {
  id?: string;
  ownerId: string;
  ownerName: string;
  recipientId: string;
  moduleType: SharedModuleType;
  contentId?: string;
  permission: StoredSharePermission;
  snapshot?: SharedProfileSnapshot;
  message?: string;
  createdAt: string;
  readAt?: string;
}

const COLLECTION = 'shared_profile_content';

export const profileShareService = {
  async shareModule(data: Omit<SharedContent, 'id' | 'createdAt' | 'permission' | 'snapshot'> & {
    permission: SharePermission;
    snapshot: SharedProfileSnapshot;
  }): Promise<string | null> {
    try {
      const docRef = await addDoc(collection(db, COLLECTION), {
        ...data,
        createdAt: Timestamp.now().toDate().toISOString(),
      });
      return docRef.id;
    } catch (e) {
      logError('Paylaşım oluşturulamadı', { error: e instanceof Error ? e.message : String(e), context: 'shareModule' });
      return null;
    }
  },

  async getSharedWithMe(userId: string): Promise<SharedContent[]> {
    try {
      const q = query(collection(db, COLLECTION), where('recipientId', '==', userId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SharedContent))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      logError('Paylaşılan içerikler okunamadı', { error: e instanceof Error ? e.message : String(e), context: 'getSharedWithMe' });
      return [];
    }
  },

  /**
   * Realtime onSnapshot tabanlı abonelik — yeni paylaşımlar anlık gelir.
   * Dönen fonksiyon çağrıldığında abonelik iptal edilir (cleanup).
   */
  subscribeToSharedWithMe(
    userId: string,
    onUpdate: (items: SharedContent[]) => void,
  ): Unsubscribe {
    const q = query(collection(db, COLLECTION), where('recipientId', '==', userId));
    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs
        .map(d => ({ id: d.id, ...d.data() } as SharedContent))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onUpdate(items);
    }, (err) => {
      logError('Paylaşım aboneliği hatası', { error: err.message, context: 'subscribeToSharedWithMe' });
    });
  },

  async getMySharedContent(ownerId: string): Promise<SharedContent[]> {
    try {
      const q = query(collection(db, COLLECTION), where('ownerId', '==', ownerId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SharedContent))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (e) {
      logError('Paylaşılan içerikler okunamadı', { error: e instanceof Error ? e.message : String(e), context: 'getMySharedContent' });
      return [];
    }
  },

  async removeShare(shareId: string): Promise<boolean> {
    try {
      await deleteDoc(doc(db, COLLECTION, shareId));
      return true;
    } catch (e) {
      logError('Paylaşım silinemedi', { error: e instanceof Error ? e.message : String(e), context: 'removeShare' });
      return false;
    }
  },

  async markAsRead(shareId: string): Promise<boolean> {
    try {
      await updateDoc(doc(db, COLLECTION, shareId), {
        readAt: Timestamp.now().toDate().toISOString(),
      });
      return true;
    } catch (e) {
      logError('Okundu bilgisi güncellenemedi', { error: e instanceof Error ? e.message : String(e), context: 'markAsRead' });
      return false;
    }
  },
};

