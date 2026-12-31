/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const h = vi.hoisted(() => {
  const store: { notes: Array<Record<string, unknown>>; listener: null | ((snap: unknown) => void) } = {
    notes: [],
    listener: null,
  };
  const emit = () => {
    if (!store.listener) return;
    store.listener({
      docs: store.notes.map((note) => ({ id: String(note.id), data: () => ({ ...note }) })),
    });
  };
  return { store, emit };
});

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db: unknown, name: string) => ({ name })),
  query: vi.fn((col: unknown) => col),
  where: vi.fn((field: string, op: string, value: unknown) => ({ field, op, value })),
  onSnapshot: vi.fn((_q: unknown, cb: (snap: unknown) => void) => {
    h.store.listener = cb;
    h.emit();
    return vi.fn();
  }),
  addDoc: vi.fn(async (_col: unknown, data: Record<string, unknown>) => {
    const id = `new-${h.store.notes.length + 1}`;
    h.store.notes.push({ id, ...data });
    h.emit();
    return { id };
  }),
  updateDoc: vi.fn(async (docRef: { id: string }, data: Record<string, unknown>) => {
    const target = h.store.notes.find((note) => note.id === docRef.id);
    if (target) Object.assign(target, data);
    h.emit();
  }),
  deleteDoc: vi.fn(async (docRef: { id: string }) => {
    h.store.notes = h.store.notes.filter((note) => note.id !== docRef.id);
    h.emit();
  }),
  doc: vi.fn((_db: unknown, _col: string, id: string) => ({ id })),
  Timestamp: { now: vi.fn(() => ({ toDate: () => new Date('2026-12-30T10:00:00.000Z') })) },
}));

vi.mock('../src/services/firebaseClient', () => ({ db: {} }));

vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => ({ user: { id: 'teacher-1', name: 'Test Öğretmen', email: 't@example.com' } }),
}));

import { ClinicalNotesModule } from '../src/components/Student/modules/ClinicalNotesModule';
import * as firestore from 'firebase/firestore';

const seed = () => {
  h.store.notes = [
    {
      id: 'note-1',
      studentId: 'student-1',
      category: 'progress',
      date: { toDate: () => new Date('2026-12-20T09:00:00.000Z') },
      title: 'İlk gözlem notu',
      content: 'Öğrenci okuma sırasında parmak takibi kullandı.',
      author: 'Test Öğretmen',
      tags: ['okuma'],
      priority: 'medium',
    },
    {
      id: 'note-2',
      studentId: 'student-1',
      category: 'bilinmeyen-kategori',
      date: '2026-12-21T09:00:00.000Z',
      title: 'Bozuk kategori notu',
      content: 'Eski şemadan gelen not.',
      author: 'Test Öğretmen',
      tags: [],
      priority: 'tanimsiz-oncelik',
    },
  ];
};

beforeEach(() => {
  vi.clearAllMocks();
  h.store.listener = null;
  seed();
});

afterEach(() => {
  cleanup();
});

describe('ClinicalNotesModule — ekle, düzenle, sil ve güvenli normalizasyon', () => {
  it('bilinmeyen kategori/öncelikli notu çökmeden gösterir', async () => {
    render(<ClinicalNotesModule studentId="student-1" studentName="Öğrenci" />);
    expect(await screen.findByText('Bozuk kategori notu')).toBeTruthy();
    expect(screen.getByText('İlk gözlem notu')).toBeTruthy();
    expect(screen.getAllByText('Orta').length).toBeGreaterThan(0);
  });

  it('yeni not ekler', async () => {
    render(<ClinicalNotesModule studentId="student-1" studentName="Öğrenci" />);
    await screen.findByText('İlk gözlem notu');

    fireEvent.click(screen.getByRole('button', { name: /Yeni Not/ }));
    fireEvent.change(screen.getByLabelText('Başlık'), { target: { value: 'Yeni gözlem' } });
    fireEvent.change(screen.getByLabelText('İçerik'), { target: { value: 'Dikkat süresi arttı.' } });
    fireEvent.click(screen.getByRole('button', { name: /Kaydet/ }));

    await waitFor(() => expect(firestore.addDoc).toHaveBeenCalledTimes(1));
    const saved = vi.mocked(firestore.addDoc).mock.calls[0][1] as Record<string, unknown>;
    expect(saved.title).toBe('Yeni gözlem');
    expect(saved.studentId).toBe('student-1');
    expect(saved.author).toBe('Test Öğretmen');
  });

  it('var olan notu düzenler ve updatedAt/updatedBy yazar', async () => {
    render(<ClinicalNotesModule studentId="student-1" studentName="Öğrenci" />);
    fireEvent.click(await screen.findByText('İlk gözlem notu'));

    fireEvent.click(screen.getByRole('button', { name: /Düzenle/ }));
    fireEvent.change(screen.getByLabelText('Başlık'), { target: { value: 'Güncellenmiş gözlem' } });
    fireEvent.click(screen.getByRole('button', { name: /Güncelle/ }));

    await waitFor(() => expect(firestore.updateDoc).toHaveBeenCalledTimes(1));
    const [docRef, data] = vi.mocked(firestore.updateDoc).mock.calls[0];
    expect((docRef as { id: string }).id).toBe('note-1');
    const payload = data as unknown as Record<string, unknown>;
    expect(payload.title).toBe('Güncellenmiş gözlem');
    expect(payload.updatedBy).toBe('Test Öğretmen');
    expect(typeof payload.updatedAt).toBe('string');
  });

  it('notu onaylı siler', async () => {
    render(<ClinicalNotesModule studentId="student-1" studentName="Öğrenci" />);
    fireEvent.click(await screen.findByText('İlk gözlem notu'));

    fireEvent.click(screen.getByRole('button', { name: 'Sil' }));
    const dialogs = screen.getAllByRole('dialog');
    const confirmDialog = dialogs[dialogs.length - 1];
    const buttons = confirmDialog.querySelectorAll('button');
    const confirmButton = Array.from(buttons).find((b) => b.textContent?.trim() === 'Sil');
    expect(confirmButton).toBeTruthy();
    fireEvent.click(confirmButton as HTMLButtonElement);

    await waitFor(() => expect(firestore.deleteDoc).toHaveBeenCalledTimes(1));
    expect((vi.mocked(firestore.deleteDoc).mock.calls[0][0] as { id: string }).id).toBe('note-1');
  });
});
