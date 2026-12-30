/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { IEPGoalsPanel } from '../src/components/Student/modules/bep/IEPGoalsPanel';
import { IEPGoal } from '../src/types/student-advanced';
import { createSmartGoal } from '../src/services/smartGoalGenerator';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const makeGoal = (title = 'Dakikada okunan doğru kelime sayısını artırma'): IEPGoal =>
  createSmartGoal({ title, baselineValue: 40, targetValue: 70 });

describe('IEPGoalsPanel — hedef ekle/düzenle/sil ve senkron', () => {
  it('hedef ekler, düzenler ve onaylı siler', async () => {
    const onPersist = vi.fn().mockResolvedValue(undefined);
    render(<IEPGoalsPanel goals={[]} onPersist={onPersist} />);

    const titleInput = screen.getByPlaceholderText(/Dakikada okunan/);
    fireEvent.change(titleInput, { target: { value: 'Okuma akıcılığı geliştirme hedefi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Hedef Ekle' }));

    await waitFor(() => expect(onPersist).toHaveBeenCalledTimes(1));
    const addedGoals = onPersist.mock.calls[0][0] as IEPGoal[];
    expect(addedGoals).toHaveLength(1);
    expect(addedGoals[0].title).toBe('Okuma akıcılığı geliştirme hedefi');

    fireEvent.click(screen.getByRole('button', { name: /Okuma akıcılığı geliştirme hedefi hedefini düzenle/ }));
    expect(screen.getByText('Hedefi Düzenle')).toBeTruthy();

    const dialog = screen.getByRole('dialog');
    const editTitleInput = within(dialog).getByLabelText('Başlık');
    fireEvent.change(editTitleInput, { target: { value: 'Güncellenmiş okuma akıcılığı hedefi' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Kaydet' }));

    await waitFor(() => expect(onPersist).toHaveBeenCalledTimes(2));
    const editedGoals = onPersist.mock.calls[1][0] as IEPGoal[];
    expect(editedGoals[0].title).toBe('Güncellenmiş okuma akıcılığı hedefi');

    fireEvent.click(screen.getByRole('button', { name: /Güncellenmiş okuma akıcılığı hedefi hedefini sil/ }));
    expect(screen.getByText('Hedefi Sil')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sil' }));

    await waitFor(() => expect(onPersist).toHaveBeenCalledTimes(3));
    expect(onPersist.mock.calls[2][0]).toEqual([]);
  });

  it('prop değişince hedefleri ekrana yansıtır', () => {
    const first = makeGoal('İlk okuma hedefi başlığı');
    const second = makeGoal('Senkronize edilen yeni hedef başlığı');
    const { rerender } = render(<IEPGoalsPanel goals={[first]} onPersist={vi.fn()} />);
    expect(screen.getByText('İlk okuma hedefi başlığı')).toBeTruthy();

    rerender(<IEPGoalsPanel goals={[second]} onPersist={vi.fn()} />);
    expect(screen.getByText('Senkronize edilen yeni hedef başlığı')).toBeTruthy();
  });
});

describe('IEPGoalsPanel — slider debounce ve hata geri alma', () => {
  it('slider sürüklenirken tek yazma yapar', async () => {
    vi.useFakeTimers();
    const goal = makeGoal();
    const onPersist = vi.fn().mockResolvedValue(undefined);
    render(<IEPGoalsPanel goals={[goal]} onPersist={onPersist} />);

    const slider = screen.getByRole('slider', { name: new RegExp(goal.title) });
    fireEvent.change(slider, { target: { value: '55' } });
    fireEvent.change(slider, { target: { value: '75' } });
    fireEvent.change(slider, { target: { value: '100' } });

    expect(onPersist).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(600);
      await Promise.resolve();
    });

    expect(onPersist).toHaveBeenCalledTimes(1);
    const savedGoals = onPersist.mock.calls[0][0] as IEPGoal[];
    expect(savedGoals[0].progress).toBe(100);
  });

  it('yazma başarısız olursa önceki ilerlemeye geri döner', async () => {
    vi.useFakeTimers();
    const goal = makeGoal();
    const onPersist = vi.fn().mockRejectedValue(new Error('firestore down'));
    render(<IEPGoalsPanel goals={[goal]} onPersist={onPersist} />);

    const slider = screen.getByRole('slider', { name: new RegExp(goal.title) });
    fireEvent.change(slider, { target: { value: '80' } });

    await act(async () => {
      vi.advanceTimersByTime(600);
      await Promise.resolve();
    });

    expect(onPersist).toHaveBeenCalledTimes(1);
    expect(screen.getByText('%0')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('önceki değere dönüldü');
  });
});
