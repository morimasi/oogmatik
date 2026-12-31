import { create } from 'zustand';
import { db } from '../services/firebaseClient';
import {
  collection,
  query,
  where,
  onSnapshot,
  QuerySnapshot,
  QueryDocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { 
  ActivityAssignment, 
  CreateAssignmentPayload, 
  AssignmentUpdatePayload 
} from '../types/assignment';
import { assignmentService } from '../services/assignmentService';
import { useToastStore } from './useToastStore';

import { toAppError } from '../utils/AppError.js';
import { logError } from '../utils/logger.js';
interface AssignmentState {
  assignments: ActivityAssignment[];
  isLoading: boolean;
  
  // UI State for Modal
  isAssignModalOpen: boolean;
  activeWorksheetId: string | null;

  // Actions
  setIsAssignModalOpen: (isOpen: boolean, worksheetId?: string) => void;
  fetchTeacherAssignments: (teacherId: string) => () => void;
  fetchStudentAssignments: (studentId: string) => () => void;
  createAssignment: (payload: CreateAssignmentPayload, assignedBy: string) => Promise<boolean>;
  updateAssignment: (id: string, updates: AssignmentUpdatePayload) => Promise<boolean>;
  deleteAssignment: (id: string) => Promise<boolean>;
}

export const useAssignmentStore = create<AssignmentState>()((set) => ({
  assignments: [],
  isLoading: false,
  isAssignModalOpen: false,
  activeWorksheetId: null,

  setIsAssignModalOpen: (isOpen: boolean, worksheetId?: string) => {
    set({ 
      isAssignModalOpen: isOpen, 
      activeWorksheetId: isOpen && worksheetId ? worksheetId : null 
    });
  },

  fetchTeacherAssignments: (teacherId: string) => {
    set({ isLoading: true });
    
    const q = query(
      collection(db, 'assignments'),
      where('assignedBy', '==', teacherId)
    );

    return onSnapshot(q, (snapshot: QuerySnapshot<DocumentData>) => {
      const assignmentList: ActivityAssignment[] = [];
      snapshot.forEach((docSnap: QueryDocumentSnapshot<DocumentData>) => {
        assignmentList.push({ id: docSnap.id, ...docSnap.data() } as ActivityAssignment);
      });
      set({ assignments: assignmentList, isLoading: false });
    }, (error: Error) => {
      logError(toAppError(error), { context: 'fetchTeacherAssignments listener' });
      set({ isLoading: false });
    });
  },

  fetchStudentAssignments: (studentId: string) => {
    set({ isLoading: true });
    
    const q = query(
      collection(db, 'assignments'),
      where('studentId', '==', studentId)
    );

    return onSnapshot(q, (snapshot: QuerySnapshot<DocumentData>) => {
      const assignmentList: ActivityAssignment[] = [];
      snapshot.forEach((docSnap: QueryDocumentSnapshot<DocumentData>) => {
        assignmentList.push({ id: docSnap.id, ...docSnap.data() } as ActivityAssignment);
      });
      set({ assignments: assignmentList, isLoading: false });
    }, (error: Error) => {
      logError(toAppError(error), { context: 'fetchStudentAssignments listener' });
      set({ isLoading: false });
    });
  },

  createAssignment: async (payload: CreateAssignmentPayload, assignedBy: string) => {
    set({ isLoading: true });
    try {
      await assignmentService.createAssignments(payload, assignedBy);
      useToastStore.getState().success("Atama başarıyla tamamlandı.");
      set({ isLoading: false });
      return true;
    } catch (error: unknown) {
      set({ isLoading: false });
      const appError = toAppError(error, 'Atama oluşturulamadı', 'ASSIGNMENT_CREATE_ERROR');
      logError(appError, { context: 'createAssignment' });
      useToastStore.getState().error(appError.userMessage || "Atama sırasında bir hata oluştu.");
      return false;
    }
  },

  updateAssignment: async (id: string, updates: AssignmentUpdatePayload) => {
    set({ isLoading: true });
    try {
      await assignmentService.updateAssignment(id, updates);
      set({ isLoading: false });
      return true;
    } catch (error: unknown) {
      set({ isLoading: false });
      const appError = toAppError(error, 'Atama güncellenemedi', 'ASSIGNMENT_UPDATE_ERROR');
      logError(appError, { context: 'updateAssignment' });
      useToastStore.getState().error(appError.userMessage || "Güncelleme sırasında bir hata oluştu.");
      return false;
    }
  },
  
  deleteAssignment: async (id: string) => {
    set({ isLoading: true });
    try {
      await assignmentService.deleteAssignment(id);
      set({ isLoading: false });
      return true;
    } catch (error: unknown) {
      set({ isLoading: false });
      const appError = toAppError(error, 'Atama silinemedi', 'DELETE_ASSIGNMENT_ERROR');
      logError(appError, { context: 'deleteAssignment' });
      useToastStore.getState().error(appError.userMessage || "Atama silinirken bir hata oluştu.");
      return false;
    }
  },
}));

