import { 
  db, 
  collection, 
  doc, 
  getDocs, 
  getDoc,
  query, 
  where, 
  updateDoc, 
  deleteDoc,
  writeBatch 
} from './firebaseClient';
import { 
  ActivityAssignment, 
  CreateAssignmentPayload, 
  AssignmentUpdatePayload 
} from '../types/assignment';
import { deleteField } from 'firebase/firestore';
import { DatabaseError, ValidationError } from '../utils/AppError';
import { wrapAsync } from '../utils/errorHandler';

const COLLECTION_NAME = 'assignments';

export const assignmentService = {
  /**
   * Yeni bir atama (veya toplu atama) oluşturur.
   */
  createAssignments: wrapAsync(
    (async (payload: CreateAssignmentPayload, assignedBy: string): Promise<ActivityAssignment[]> => {
      if (!payload.studentIds || payload.studentIds.length === 0) {
        throw new ValidationError("En az bir öğrenci seçmelisiniz.");
      }
      if (!payload.worksheetId) {
        throw new ValidationError("Atanacak çalışma kağıdı ID'si eksik.");
      }

      const batch = writeBatch(db);
      const assignments: ActivityAssignment[] = [];
      const now = new Date().toISOString();

      const assignmentsRef = collection(db, COLLECTION_NAME);

      for (const studentId of payload.studentIds) {
        const newDocRef = doc(assignmentsRef);
        const assignment: ActivityAssignment = {
          id: newDocRef.id,
          worksheetId: payload.worksheetId,
          studentId,
          assignedBy,
          assignedAt: now,
          status: 'pending',
          statusUpdatedAt: now,
          dueDate: payload.dueDate,
        };

        batch.set(newDocRef, assignment);
        assignments.push(assignment);
      }

      await batch.commit().catch((err: unknown) => {
        throw new DatabaseError("Atamalar kaydedilirken bir hata oluştu.", err instanceof Error ? err : undefined);
      });

      return assignments;
    }) as (...args: unknown[]) => Promise<unknown>,
    'Atama oluşturma başarısız',
    'CREATE_ASSIGNMENT_ERROR'
  ),

  /**
   * Bir öğretmenin atadığı tüm görevleri getirir.
   */
  getAssignmentsByTeacher: wrapAsync(
    (async (teacherId: string): Promise<ActivityAssignment[]> => {
      const q = query(
        collection(db, COLLECTION_NAME),
        where("assignedBy", "==", teacherId)
      );
      
      const querySnapshot = await getDocs(q).catch((err: unknown) => {
        throw new DatabaseError("Atamalar yüklenirken hata oluştu.", err instanceof Error ? err : undefined);
      });

      return querySnapshot.docs.map((doc) => doc.data() as ActivityAssignment);
    }) as (...args: unknown[]) => Promise<unknown>,
    'Atamalar getirilemedi',
    'FETCH_TEACHER_ASSIGNMENTS_ERROR'
  ),

  /**
   * Bir öğrenciye ait atamaları getirir.
   */
  getAssignmentsByStudent: wrapAsync(
    (async (studentId: string): Promise<ActivityAssignment[]> => {
      const q = query(
        collection(db, COLLECTION_NAME),
        where("studentId", "==", studentId)
      );
      
      const querySnapshot = await getDocs(q).catch((err: unknown) => {
        throw new DatabaseError("Atamalar yüklenirken hata oluştu.", err instanceof Error ? err : undefined);
      });

      return querySnapshot.docs.map((doc) => doc.data() as ActivityAssignment);
    }) as (...args: unknown[]) => Promise<unknown>,
    'Atamalar getirilemedi',
    'FETCH_STUDENT_ASSIGNMENTS_ERROR'
  ),

  /**
   * Atamanın durumunu vs günceller.
   */
  updateAssignment: wrapAsync(
    (async (assignmentId: string, payload: AssignmentUpdatePayload): Promise<void> => {
      if (!assignmentId) {
        throw new ValidationError("Atama ID'si eksik.");
      }

      const docRef = doc(db, COLLECTION_NAME, assignmentId);
      
      // Belgenin var olup olmadığını kontrol et
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        throw new DatabaseError(`Atama bulunamadı: ${assignmentId}`);
      }

      const scoreCleared = Object.prototype.hasOwnProperty.call(payload, 'score') && payload.score === undefined;
      const updateData: Partial<ActivityAssignment> = {
        ...payload,
        statusUpdatedAt: new Date().toISOString()
      };

      // Undefined değerleri temizleyelim (Firestore hata vermesin)
      Object.keys(updateData).forEach(key => {
        if (updateData[key as keyof ActivityAssignment] === undefined) {
          delete updateData[key as keyof ActivityAssignment];
        }
      });

      const firestoreUpdate: Record<string, unknown> = { ...updateData };
      if (scoreCleared) firestoreUpdate.score = deleteField();

      await updateDoc(docRef, firestoreUpdate).catch((err: unknown) => {
         throw new DatabaseError("Atama güncellenirken bir veritabanı hatası oluştu.", err instanceof Error ? err : undefined);
      });
    }) as (...args: unknown[]) => Promise<unknown>,
    'Atama güncellenemedi',
    'UPDATE_ASSIGNMENT_ERROR'
  ),

  /**
   * Atamayı siler.
   */
  deleteAssignment: wrapAsync(
    (async (assignmentId: string): Promise<void> => {
      if (!assignmentId) {
        throw new ValidationError("Atama ID'si eksik.");
      }
      
      const docRef = doc(db, COLLECTION_NAME, assignmentId);
      await deleteDoc(docRef).catch((err: unknown) => {
        throw new DatabaseError("Atama silinirken bir donanım/veritabanı hatası oluştu", err instanceof Error ? err : undefined);
      });
    }) as (...args: unknown[]) => Promise<unknown>,
    'Atama silinemedi',
    'DELETE_ASSIGNMENT_ERROR'
  )
};
