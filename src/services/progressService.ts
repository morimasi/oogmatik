import { 
  collection, 
  doc, 
  getDoc, 
  setDoc,
  db
} from './firebaseClient.js';
import { 
  ActivityCompletion, 
  StudentProgressSnapshot 
} from '../types/progress.js';
import { AppError } from '../utils/AppError.js';
import { logError } from '../utils/errorHandler.js';
import { buildUpdatedProgressSnapshot } from './progressSnapshot.js';

/**
 * Öğrenci İlerleme Servisi (Faz 4.1)
 * Elif Yıldız: Pedagojik gelişim takibi
 * Selin Arslan: AI tabanlı analiz entegrasyonu
 */
export const progressService = {
  /**
   * Bir aktivite tamamlandığında veriyi kaydeder
   */
  logActivityCompletion: async (completion: ActivityCompletion): Promise<void> => {
    try {
      const studentId = completion.studentId;
      const completionId = completion.id || doc(collection(db, 'temp')).id;
      
      // 1. Aktiviteyi geçmişe ekle
      const historyRef = doc(db, 'students', studentId, 'progress_history', completionId);
      await setDoc(historyRef, {
        ...completion,
        timestamp: completion.timestamp || new Date().toISOString()
      });

      // 2. Snapshot'ı tetikle veya güncelle (burada asenkron olarak basitleştirdik)
      await progressService.updateProgressSnapshot(studentId, completion);
    } catch (error) {
      logError(new AppError('İlerleme kaydedilemedi', 'PROGRESS_SAVE_ERROR'), { context: 'logActivityCompletion', error });
      throw error;
    }
  },

  /**
   * Öğrencinin ilerleme özetini (snapshot) günceller
   */
  updateProgressSnapshot: async (studentId: string, latestCompletion: ActivityCompletion): Promise<void> => {
    try {
      const snapshotRef = doc(db, 'students', studentId, 'progress_summary', 'current');
      const snapshotDoc = await getDoc(snapshotRef);
      const current = snapshotDoc.exists() ? (snapshotDoc.data() as StudentProgressSnapshot) : null;
      const snapshot = buildUpdatedProgressSnapshot(current, studentId, latestCompletion);
      await setDoc(snapshotRef, snapshot);
    } catch (error) {
      logError(new AppError('Snapshot güncellenemedi', 'SNAPSHOT_UPDATE_ERROR'), { context: 'updateProgressSnapshot', error });
    }
  },

  /**
   * Dashboard için hazır veriyi döner
   */
  getStudentProgress: async (studentId: string): Promise<StudentProgressSnapshot | null> => {
    try {
      const snapshotRef = doc(db, 'students', studentId, 'progress_summary', 'current');
      const snapshotDoc = await getDoc(snapshotRef);
      
      if (snapshotDoc.exists()) {
        return snapshotDoc.data() as StudentProgressSnapshot;
      }
      
      return null;
    } catch (error) {
      logError(new AppError('İlerleme verisi alınamadı', 'PROGRESS_FETCH_ERROR'), { context: 'getStudentProgress', error });
      return null;
    }
  }
};
