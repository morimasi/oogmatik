/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Curriculum } from '../src/types';

const { updateCurriculum } = vi.hoisted(() => ({
  updateCurriculum: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../src/services/curriculumService', () => ({
  curriculumService: {
    updateCurriculum,
  },
}));

import { AcademicPlanModule } from '../src/components/Student/modules/AcademicPlanModule';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const makePlan = (): Curriculum =>
  ({
    id: 'plan-1',
    studentId: 'student-1',
    studentName: 'Öğrenci',
    startDate: '2026-12-01T00:00:00.000Z',
    durationDays: 2,
    goals: ['Okuma akıcılığını artırma hedefi'],
    note: 'Öğretmen notu',
    createdAt: '2026-12-01T00:00:00.000Z',
    schedule: [
      {
        day: 1,
        focus: 'Ses farkındalığı',
        isCompleted: false,
        activities: [
          {
            id: 'act-1',
            activityId: 'reading-1',
            title: 'Okuma çalışması',
            duration: 15,
            status: 'pending',
          },
        ],
      },
    ],
  }) as unknown as Curriculum;

describe('AcademicPlanModule — gün odak düzenleme', () => {
  it('gün odak içeriğini düzenler, hedefler değişmez ve revizyon yazılır', async () => {
    render(<AcademicPlanModule studentId="student-1" curriculums={[makePlan()]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Takvim Akışı' }));
    const editButton = screen.getByRole('button', { name: 'Gün 1 odak düzenle' });
    fireEvent.click(editButton);

    const input = document.querySelector('input[type="text"]') as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.value).toBe('Ses farkındalığı');

    fireEvent.change(input, { target: { value: 'Yeni gün odağı' } });
    fireEvent.blur(input);

    await waitFor(() => expect(updateCurriculum).toHaveBeenCalledTimes(1));
    const [planId, payload] = updateCurriculum.mock.calls[0];
    expect(planId).toBe('plan-1');
    const updates = payload as {
      schedule: Array<{ day: number; focus: string }>;
      goals?: string[];
      revisions?: Array<{ changeDescription: string; newValue: string }>;
    };
    expect(updates.schedule[0].focus).toBe('Yeni gün odağı');
    expect(updates.goals).toBeUndefined();
    expect(updates.revisions).toHaveLength(1);
    expect(updates.revisions?.[0].changeDescription).toContain('Gün 1 odak içeriği düzenlendi');
    expect(updates.revisions?.[0].newValue).toBe('Yeni gün odağı');
  });
});
