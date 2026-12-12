// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShareModal } from '../src/components/ShareModal';

const mocks = vi.hoisted(() => ({
  getContacts: vi.fn(),
  authState: { user: { id: 'owner-1', name: 'Öğretmen' } },
}));

vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => mocks.authState,
}));

vi.mock('../src/services/authService', () => ({
  authService: { getContacts: mocks.getContacts },
}));

describe('ShareModal', () => {
  afterEach(() => vi.clearAllMocks());

  it('keeps failed recipients selected and closes only after all shares succeed', async () => {
    mocks.getContacts.mockResolvedValue([
      { id: 'recipient-1', name: 'Alıcı', email: 'recipient@example.test', avatar: '' },
    ]);
    const onClose = vi.fn();
    const onShare = vi.fn()
      .mockResolvedValueOnce({ successIds: [], failedIds: ['recipient-1'] })
      .mockResolvedValueOnce({ successIds: ['recipient-1'], failedIds: [] });

    render(
      <ShareModal
        isOpen
        onClose={onClose}
        onShare={onShare}
        showPermissionSelector
        allowLinkSharing={false}
      />
    );

    fireEvent.click(await screen.findByText('Alıcı'));
    expect(screen.queryByText('Düzenle')).not.toBeInTheDocument();
    expect(screen.queryByText('Bağlantı')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Paylaşımı Gönder'));
    await waitFor(() => expect(onShare).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText('1 kişi seçildi')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Paylaşımı Gönder'));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onShare).toHaveBeenLastCalledWith(['recipient-1'], 'view', '');
  });

  it('keeps recipients selected and reports a rejected share instead of treating it as success', async () => {
    mocks.getContacts.mockResolvedValue([
      { id: 'recipient-1', name: 'Alıcı', email: 'recipient@example.test', avatar: '' },
    ]);
    const onClose = vi.fn();
    const onShare = vi.fn().mockRejectedValue(new Error('network failure'));

    render(<ShareModal isOpen onClose={onClose} onShare={onShare} allowLinkSharing={false} />);
    fireEvent.click(await screen.findByText('Alıcı'));
    fireEvent.click(screen.getByText('Paylaşımı Gönder'));

    expect(await screen.findByText(/Paylaşım tamamlanamadı\./)).toBeInTheDocument();
    expect(screen.getByText('1 kişi seçildi')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not close when the share handler reports no successful recipients', async () => {
    mocks.getContacts.mockResolvedValue([
      { id: 'recipient-1', name: 'Alıcı', email: 'recipient@example.test', avatar: '' },
    ]);
    const onClose = vi.fn();
    const onShare = vi.fn().mockResolvedValue({ successIds: [], failedIds: [] });

    render(<ShareModal isOpen onClose={onClose} onShare={onShare} allowLinkSharing={false} />);
    fireEvent.click(await screen.findByText('Alıcı'));
    fireEvent.click(screen.getByText('Paylaşımı Gönder'));

    expect(await screen.findByText(/kişiye paylaşım tamamlanamadı/)).toBeInTheDocument();
    expect(screen.getByText('1 kişi seçildi')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });
});
