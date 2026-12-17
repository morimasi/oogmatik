// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ProfileSettingsProvider } from '../src/components/Profile/modules/settings/ProfileSettingsProvider';
import { useProfileSettings } from '../src/components/Profile/hooks/useProfileSettings';

const mocks = vi.hoisted(() => ({
  updateUser: vi.fn(),
  user: {
    id: 'user-1',
    name: 'Öğretmen',
    email: 'teacher@example.test',
    role: 'teacher',
    avatar: '',
    createdAt: '',
    lastLogin: '',
    worksheetCount: 0,
    status: 'active',
    subscriptionPlan: 'free',
    favorites: [],
  },
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => ({ user: mocks.user, updateUser: mocks.updateUser }),
}));

vi.mock('../src/store/useToastStore', () => ({
  useToastStore: { getState: () => ({ success: mocks.success, error: mocks.error }) },
}));

const SettingsEditor = ({ showInput }: { showInput: boolean }) => {
  const { profileFields, setProfileFields, debouncedSave } = useProfileSettings();
  return showInput ? (
    <button
      type="button"
      onClick={() => {
        setProfileFields((previous) => ({ ...previous, name: 'Güncel Öğretmen' }));
        debouncedSave();
      }}
    >
      {profileFields.name}
    </button>
  ) : (
    <p>{profileFields.name}</p>
  );
};

const SettingsHarness = () => {
  const [showInput, setShowInput] = useState(true);
  return (
    <ProfileSettingsProvider>
      <button type="button" onClick={() => setShowInput((value) => !value)}>Kategori değiştir</button>
      <SettingsEditor showInput={showInput} />
    </ProfileSettingsProvider>
  );
};

describe('useProfileSettings', () => {
  it('keeps unsaved state across category unmounts and flushes pending changes on provider unmount', async () => {
    mocks.updateUser.mockResolvedValue(undefined);
    const view = render(<SettingsHarness />);

    fireEvent.click(screen.getByText('Öğretmen'));
    fireEvent.click(screen.getByText('Kategori değiştir'));
    expect(screen.getByText('Güncel Öğretmen')).toBeInTheDocument();

    view.unmount();
    await waitFor(() => {
      expect(mocks.updateUser).toHaveBeenCalledWith(expect.objectContaining({ name: 'Güncel Öğretmen' }));
    });
  });

  it('debounces profile edits using the latest state rather than a stale render', async () => {
    vi.useFakeTimers();
    mocks.updateUser.mockResolvedValue(undefined);
    render(<SettingsHarness />);

    fireEvent.click(screen.getByText('Öğretmen'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(mocks.updateUser).toHaveBeenCalledWith(expect.objectContaining({ name: 'Güncel Öğretmen' }));
    vi.useRealTimers();
  });
});
