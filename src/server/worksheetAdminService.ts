/**
 * BDMIND - Çalışma Kâğıdı Servisi (sunucu / Firebase Admin)
 *
 * `api/worksheets.ts` tarafından kullanılan CRUD + paylaşım işlemlerinin
 * Admin SDK karşılığı. İstemci güvenlik kuralları sunucuyu engellemez.
 */

import { FieldValue, type CollectionReference, type Firestore } from 'firebase-admin/firestore';
import { ActivityType } from '../types/activity.js';
import type { SavedWorksheet, SingleWorksheetData } from '../types/core.js';
import type { StyleSettings } from '../types/common.js';
import type { StudentProfile } from '../types/student.js';
import {
  AuthorizationError,
  InternalServerError,
  NotFoundError,
  toAppError,
} from '../utils/AppError.js';
import { logError, logWarn } from '../utils/logger.js';
import { getAdminDb } from './firebaseAdmin.js';
import {
  mapDbToWorksheet,
  serializeData,
  worksheetMatchesArchiveCategory,
} from '../services/worksheetService.js';

const MAX_ARCHIVE_ROWS = 2800;

const requireDb = (): Firestore => {
  const db = getAdminDb();
  if (!db) {
    throw new InternalServerError('Sunucu veritabanı yapılandırılmadı');
  }
  return db;
};

const sortByCreatedAtDesc = (items: SavedWorksheet[]): void => {
  items.sort((a, b) => {
    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return dateB - dateA;
  });
};

const readAllRows = async (
  col: CollectionReference,
  userId: string
): Promise<SavedWorksheet[]> => {
  const rows: SavedWorksheet[] = [];
  let snapshot;
  try {
    snapshot = await col.where('userId', '==', userId).orderBy('createdAt', 'desc').get();
  } catch (error: unknown) {
    logWarn('getUserWorksheets orderBy başarısız; sıralamasız sorguya düşülüyor', { error });
    snapshot = await col.where('userId', '==', userId).get();
  }
  snapshot.forEach((docSnap) => {
    rows.push(mapDbToWorksheet(docSnap.data(), docSnap.id));
  });
  return rows;
};

export const worksheetAdminService = {
  saveWorksheet: async (
    userId: string,
    name: string,
    activityType: ActivityType,
    data: SingleWorksheetData[],
    icon: string,
    category: { id: string; title: string },
    styleSettings?: StyleSettings,
    studentProfile?: StudentProfile,
    studentId?: string,
    studentName?: string
  ): Promise<SavedWorksheet> => {
    try {
      const db = requireDb();
      const payload: Record<string, unknown> = {
        userId,
        studentId: studentId || null,
        studentName: studentName || null,
        name: name || 'Adsız Etkinlik',
        activityType,
        worksheetData: serializeData(data),
        icon: icon || 'fa-solid fa-file',
        category: category || { id: 'uncategorized', title: 'Kategorisiz' },
        createdAt: new Date().toISOString(),
      };

      if (styleSettings) payload.styleSettings = styleSettings;
      if (studentProfile) payload.studentProfile = studentProfile;

      const docRef = await db.collection('saved_worksheets').add(payload);

      try {
        await db.doc(`users/${userId}`).update({
          worksheetCount: FieldValue.increment(1),
        });
      } catch (countError: unknown) {
        logWarn('worksheetCount güncellenemedi', { error: countError });
      }

      return {
        ...mapDbToWorksheet(payload, docRef.id),
        worksheetData: data,
      };
    } catch (error: unknown) {
      logError('Çalışma sayfası kaydedilemedi (admin)', { error });
      throw error;
    }
  },

  getUserWorksheets: async (
    userId: string,
    page: number,
    pageSize: number,
    categoryId?: string
  ): Promise<{ items: SavedWorksheet[]; total: number; count: number | null }> => {
    try {
      const db = requireDb();
      const rows = await readAllRows(db.collection('saved_worksheets'), userId);
      sortByCreatedAtDesc(rows);

      let pool = rows;
      if (rows.length > MAX_ARCHIVE_ROWS) {
        logWarn('Arşiv satır üst limiti kesildi', { userId, n: rows.length, cap: MAX_ARCHIVE_ROWS });
        pool = rows.slice(0, MAX_ARCHIVE_ROWS);
      }

      const filtered =
        categoryId && categoryId !== 'all'
          ? pool.filter((s) => worksheetMatchesArchiveCategory(s, categoryId))
          : pool;

      const total = filtered.length;
      const sliced = filtered.slice(page * pageSize, (page + 1) * pageSize);
      return { items: sliced, total, count: total };
    } catch (error: unknown) {
      logError(toAppError(error), { context: 'worksheetAdminService.getUserWorksheets' });
      throw error;
    }
  },

  getSharedWithMe: async (
    userId: string,
    page: number,
    pageSize: number
  ): Promise<{ items: SavedWorksheet[]; count: number | null }> => {
    try {
      const db = requireDb();
      const col = db.collection('saved_worksheets');
      const allItems: SavedWorksheet[] = [];
      try {
        const snapshot = await col
          .where('sharedWith', 'array-contains', userId)
          .orderBy('createdAt', 'desc')
          .limit(200)
          .get();
        snapshot.forEach((docSnap) => allItems.push(mapDbToWorksheet(docSnap.data(), docSnap.id)));
      } catch (error: unknown) {
        logWarn('getSharedWithMe sorgusu başarısız; bellek içi filtreye düşülüyor', { error });
        const snapshot = await col.get();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const sharedWith = data.sharedWith as string | string[] | undefined;
          if (sharedWith === userId || (Array.isArray(sharedWith) && sharedWith.includes(userId))) {
            allItems.push(mapDbToWorksheet(data, docSnap.id));
          }
        });
        sortByCreatedAtDesc(allItems);
      }
      return {
        items: allItems.slice(page * pageSize, (page + 1) * pageSize),
        count: allItems.length,
      };
    } catch (error: unknown) {
      logError(toAppError(error), { context: 'worksheetAdminService.getSharedWithMe' });
      throw error;
    }
  },

  getWorksheetById: async (worksheetId: string, userId: string): Promise<SavedWorksheet> => {
    try {
      const db = requireDb();
      const docSnap = await db.collection('saved_worksheets').doc(worksheetId).get();
      if (!docSnap.exists) {
        throw new NotFoundError('Çalışma sayfası bulunamadı');
      }
      const worksheet = mapDbToWorksheet(docSnap.data() ?? {}, docSnap.id);
      const isOwner = worksheet.userId === userId;
      const isShared =
        worksheet.sharedWith === userId ||
        (Array.isArray(worksheet.sharedWith) && worksheet.sharedWith.includes(userId));
      if (!isOwner && !isShared) {
        throw new AuthorizationError('Bu çalışma sayfasına erişim izniniz yok');
      }
      return worksheet;
    } catch (error: unknown) {
      if (error instanceof NotFoundError || error instanceof AuthorizationError) throw error;
      logError(toAppError(error), { context: 'worksheetAdminService.getWorksheetById', worksheetId, userId });
      throw error;
    }
  },

  updateWorksheet: async (
    worksheetId: string,
    userId: string,
    updateData: Partial<SavedWorksheet>
  ): Promise<SavedWorksheet> => {
    try {
      const db = requireDb();
      const ref = db.collection('saved_worksheets').doc(worksheetId);
      const docSnap = await ref.get();
      if (!docSnap.exists) {
        throw new NotFoundError('Çalışma sayfası bulunamadı');
      }
      const data = docSnap.data() ?? {};
      if (data.userId !== userId) {
        throw new AuthorizationError('Bu çalışmayı düzenleme izniniz yok');
      }

      const payload: Record<string, unknown> = { ...updateData };
      delete payload.id;
      delete payload.userId;
      delete payload.createdAt;
      payload.updatedAt = new Date().toISOString();
      if (payload.worksheetData && Array.isArray(payload.worksheetData)) {
        payload.worksheetData = serializeData(payload.worksheetData);
      }

      await ref.update(payload);
      return mapDbToWorksheet({ ...data, ...payload }, worksheetId);
    } catch (error: unknown) {
      if (error instanceof NotFoundError || error instanceof AuthorizationError) throw error;
      logError(toAppError(error), { context: 'worksheetAdminService.updateWorksheet', worksheetId, userId });
      throw error;
    }
  },

  deleteWorksheet: async (worksheetId: string, userId: string): Promise<void> => {
    try {
      const db = requireDb();
      const ref = db.collection('saved_worksheets').doc(worksheetId);
      const docSnap = await ref.get();
      if (!docSnap.exists) {
        throw new NotFoundError('Çalışma sayfası bulunamadı');
      }
      const data = docSnap.data() ?? {};
      if (data.userId !== userId) {
        throw new AuthorizationError('Bu çalışmayı silme izniniz yok');
      }
      await ref.delete();
    } catch (error: unknown) {
      if (error instanceof NotFoundError || error instanceof AuthorizationError) throw error;
      logError(toAppError(error), { context: 'worksheetAdminService.deleteWorksheet', worksheetId, userId });
      throw error;
    }
  },

  shareWorksheet: async (
    worksheetId: string,
    senderId: string,
    senderName: string,
    receiverIds: string | string[],
    message?: string
  ): Promise<void> => {
    const db = requireDb();
    const ref = db.collection('saved_worksheets').doc(worksheetId);
    const docSnap = await ref.get();
    if (!docSnap.exists) {
      throw new NotFoundError('Paylaşılacak çalışma sayfası bulunamadı');
    }
    const data = docSnap.data() ?? {};
    if (typeof data.userId === 'string' && data.userId !== senderId) {
      throw new AuthorizationError('Yalnızca kendi materyalinizi paylaşabilirsiniz');
    }

    const currentSharedWith = (data.sharedWith ?? []) as string | string[];
    const receivers = (Array.isArray(receiverIds) ? receiverIds : [receiverIds]).filter(
      (id): id is string => typeof id === 'string' && id.length > 0 && id !== senderId
    );
    if (receivers.length === 0) {
      throw new AuthorizationError('Geçerli bir alıcı seçin');
    }

    const updatedSharedWith = Array.isArray(currentSharedWith)
      ? [...new Set([...currentSharedWith, ...receivers])]
      : [...new Set([currentSharedWith, ...receivers])].filter((id) => Boolean(id));

    const payload: Record<string, unknown> = {
      sharedWith: updatedSharedWith,
      sharedBy: senderId,
      sharedByName: senderName,
      updatedAt: new Date().toISOString(),
    };
    const trimmedMessage = message?.trim();
    if (trimmedMessage) payload.sharedMessage = trimmedMessage;

    await ref.update(payload);
  },
};
