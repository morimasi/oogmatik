/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ActivityAssignment } from '../src/types/assignment';

const { getWorksheetById, getUserWorksheets, createAssignment, deleteAssignment } = vi.hoisted(() => ({
  getWorksheetById: vi.fn(),
  getUserWorksheets: vi.fn(),
  createAssignment: vi.fn(),
  deleteAssignment: vi.fn(),
}));

vi.mock('../src/services/worksheetService', () => ({
  worksheetService: {
    getWorksheetById,
    getUserWorksheets,
  },
}));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(() => ({ id: 'doc' })),
  updateDoc: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../src/services/firebaseClient', () => ({ db: {} }));

vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => ({ user: { id: 'teacher-1', name: 'Test Öğretmen' } }),
}));

vi.mock('../src/store/useAssignmentStore', () => ({
  useAssignmentStore: () => ({ createAssignment, deleteAssignment, isLoading: false }),
}));

vi.mock('../src/store/useStudentStore', () => ({
  useStudentStore: () => ({ students: [] }),
}));

import { AssignmentsModule } from '../src/components/Student/modules/AssignmentsModule';

beforeEach(() => {
  vi.clearAllMocks();
  getWorksheetById.mockImplementation(async (id: string) => ({
    id,
    name: `Materyal ${id}`,
    activityType: 'reading',
    worksheetData: [{ title: 'Sayfa 1' }],
  }));
  createAssignment.mockResolvedValue(true);
});

afterEach(() => {
  cleanup();
});

const assignments: ActivityAssignment[] = [
  {
    id: 'a1',
    studentId: 'student-1',
    worksheetId: 'w1',
    assignedAt: '2026-12-01T00:00:00.000Z',
    status: 'pending',
  },
  {
    id: 'a2',
    studentId: 'student-1',
    worksheetId: 'w2',
    assignedAt: '2026-12-02T00:00:00.000Z',
    status: 'completed',
    score: 80,
  },
] as unknown as ActivityAssignment[];

describe('AssignmentsModule — zenginleştirme döngüsü ve boş materyal koruması', () => {
  it('worksheet zenginleştirme her materyal için bir kez çalışır', async () => {
    render(
      <AssignmentsModule
        studentId="student-1"
        studentName="Öğrenci"
        assignments={assignments}
      />
    );

    await waitFor(() => expect(getWorksheetById).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getAllByText('Materyal w1').length).toBeGreaterThan(0));

    // Cache dolduktan sonra aynı liste ile yeniden render yeni istek üretmez.
    expect(getWorksheetById).toHaveBeenCalledTimes(2);
    expect(getWorksheetById).toHaveBeenCalledWith('w1', 'teacher-1');
    expect(getWorksheetById).toHaveBeenCalledWith('w2', 'teacher-1');
  });

  it('içeriği boş materyal atanamaz', async () => {
    getUserWorksheets.mockResolvedValue({
      items: [
        {
          id: 'empty-ws',
          name: 'Boş Materyal',
          activityType: 'reading',
          worksheetData: [],
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    });

    render(
      <AssignmentsModule
        studentId="student-1"
        studentName="Öğrenci"
        assignments={[]}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Yeni Ata/ }));
    const emptyItem = await screen.findByText('Boş Materyal');
    fireEvent.click(emptyItem);

    const assignButton = screen.getByRole('button', { name: /^Ata$/ });
    expect((assignButton as HTMLButtonElement).disabled).toBe(true);
    expect(createAssignment).not.toHaveBeenCalled();
  });
});
