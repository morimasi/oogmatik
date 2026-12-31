/**
 * BDMIND - Öğrenci İlerleme Servisi (sunucu / Firebase Admin)
 *
 * API endpoint'leri Firestore'a istemci SDK'sıyla değil Admin SDK ile erişir;
 * böylece istemci güvenlik kuralları sunucu işlemlerini engellemez.
 */

import type { Firestore } from 'firebase-admin/firestore';
import type { ActivityCompletion, StudentProgressSnapshot } from '../types/progress.js';
import { InternalServerError, toAppError } from '../utils/AppError.js';
import { logError } from '../utils/logger.js';
import { getAdminDb } from './firebaseAdmin.js';
import { buildUpdatedProgressSnapshot } from '../services/progressSnapshot.js';

const requireDb = (): Firestore => {
  const db = getAdminDb();
  if (!db) {
    throw new InternalServerError('Sunucu veritabanı yapılandırılmadı');
  }
  return db;
};

export const progressAdminService = {
  logActivityCompletion: async (completion: ActivityCompletion): Promise<void> => {
    try {
      const db = requireDb();
      const studentId = completion.studentId;
      const studentRef = db.collection('students').doc(studentId);
      const historyCol = studentRef.collection('progress_history');
      const completionId = completion.id || historyCol.doc().id;

      await historyCol.doc(completionId).set({
        ...completion,
        timestamp: completion.timestamp || new Date().toISOString(),
      });

      const snapshotRef = studentRef.collection('progress_summary').doc('current');
      const snapshotDoc = await snapshotRef.get();
      const current = snapshotDoc.exists
        ? (snapshotDoc.data() as StudentProgressSnapshot)
        : null;
      const snapshot = buildUpdatedProgressSnapshot(current, studentId, completion);
      await snapshotRef.set(snapshot);
    } catch (error: unknown) {
      logError(toAppError(error), { context: 'progressAdminService.logActivityCompletion' });
      throw error;
    }
  },

  getStudentProgress: async (studentId: string): Promise<StudentProgressSnapshot | null> => {
    try {
      const db = requireDb();
      const snapshotDoc = await db
        .collection('students')
        .doc(studentId)
        .collection('progress_summary')
        .doc('current')
        .get();
      if (snapshotDoc.exists) {
        return snapshotDoc.data() as StudentProgressSnapshot;
      }
      return null;
    } catch (error: unknown) {
      logError(toAppError(error), { context: 'progressAdminService.getStudentProgress' });
      throw error;
    }
  },
};
