/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import type { Student } from '../src/types';
import { createAdvancedStudent } from '../src/types/student-advanced';

vi.mock('firebase/firestore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return {
    ...actual,
    collection: vi.fn(() => ({})),
    query: vi.fn(() => ({})),
    where: vi.fn(() => ({})),
    onSnapshot: vi.fn(() => vi.fn()),
    addDoc: vi.fn().mockResolvedValue({ id: 'x' }),
    updateDoc: vi.fn().mockResolvedValue(undefined),
    deleteDoc: vi.fn().mockResolvedValue(undefined),
    setDoc: vi.fn().mockResolvedValue(undefined),
    getDoc: vi.fn().mockResolvedValue({ exists: () => false, data: () => undefined }),
    getDocs: vi.fn().mockResolvedValue({ docs: [], empty: true, size: 0, forEach: () => undefined }),
    doc: vi.fn(() => ({ id: 'x', path: 'x' })),
    Timestamp: { now: vi.fn(() => ({ toDate: () => new Date() })) },
  };
});

vi.mock('../src/services/firebaseClient', () => ({ db: {} }));

vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => ({
    user: { id: 'teacher-1', name: 'Test Öğretmen', email: 't@example.com', materialFavorites: [] },
    updateUser: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock('../src/store/useAssignmentStore', () => ({
  useAssignmentStore: () => ({
    createAssignment: vi.fn().mockResolvedValue(true),
    deleteAssignment: vi.fn().mockResolvedValue(undefined),
    isLoading: false,
  }),
}));

vi.mock('../src/store/useStudentStore', () => ({
  useStudentStore: () => ({ students: [] }),
}));

vi.mock('../src/services/worksheetService', () => ({
  worksheetService: {
    getWorksheetById: vi.fn().mockResolvedValue(null),
    getUserWorksheets: vi.fn().mockResolvedValue({ items: [] }),
  },
}));

import { DashboardModule } from '../src/components/Student/modules/DashboardModule';
import { AssignmentsModule } from '../src/components/Student/modules/AssignmentsModule';
import { MaterialsModule } from '../src/components/Student/modules/MaterialsModule';
import { AnalyticsModule } from '../src/components/Student/modules/AnalyticsModule';
import { AcademicPlanModule } from '../src/components/Student/modules/AcademicPlanModule';
import { IEPModule } from '../src/components/Student/modules/IEPModule';
import { BEPModule } from '../src/components/Student/modules/BEPModule';
import { ClinicalNotesModule } from '../src/components/Student/modules/ClinicalNotesModule';

afterEach(() => {
  cleanup();
});

const baseStudent: Student = {
  id: 'student-1',
  teacherId: 'teacher-1',
  name: 'Öğrenci Bir',
  age: 9,
  grade: '3. Sınıf',
  avatar: '',
  diagnosis: ['Disleksi'],
  interests: [],
  strengths: [],
  weaknesses: [],
  learningStyle: 'Karma',
  createdAt: '2026-12-01T00:00:00.000Z',
};

const advancedStudent = createAdvancedStudent(baseStudent);

const noopAsync = async () => undefined;

describe('Öğrenci modülleri — boş veriyle güvenli render', () => {
  it('DashboardModule boş veride çökmez', () => {
    render(
      <DashboardModule
        student={advancedStudent}
        assignments={[]}
        worksheets={[]}
        assessments={[]}
        curriculums={[]}
      />
    );
    expect(screen.getByText('Genel Bakış')).toBeTruthy();
  });

  it('AssignmentsModule boş veride çökmez', () => {
    render(<AssignmentsModule studentId="student-1" assignments={[]} />);
    expect(screen.getByText('Atamalar')).toBeTruthy();
  });

  it('MaterialsModule boş veride boş durum gösterir', () => {
    render(<MaterialsModule studentId="student-1" worksheets={[]} assessments={[]} />);
    expect(screen.getByText('Materyal bulunamadı')).toBeTruthy();
  });

  it('AnalyticsModule boş veride boş durum gösterir', () => {
    render(<AnalyticsModule studentId="student-1" assessments={[]} goals={[]} />);
    expect(screen.getByText('Analiz')).toBeTruthy();
  });

  it('AcademicPlanModule boş veride çökmez', () => {
    render(<AcademicPlanModule studentId="student-1" curriculums={[]} />);
    expect(screen.getByText('Öğrenci Eğitim Planı')).toBeTruthy();
  });

  it('IEPModule boş veride çökmez', () => {
    render(
      <IEPModule student={advancedStudent} onUpdate={noopAsync} onSaveAIInsight={noopAsync} />
    );
    expect(screen.getAllByText('BEP Paneli').length).toBeGreaterThan(0);
  });

  it('BEPModule boş veride çökmez', () => {
    render(<BEPModule student={advancedStudent} onUpdate={noopAsync} />);
    expect(screen.getByText('BEP Raporu')).toBeTruthy();
  });

  it('ClinicalNotesModule boş veride boş durum gösterir', () => {
    render(<ClinicalNotesModule studentId="student-1" studentName="Öğrenci Bir" />);
    expect(screen.getByText(/Klinik Notlar/)).toBeTruthy();
  });
});
