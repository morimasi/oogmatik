// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SharedContentPanel } from '../src/components/Profile/components/SharedContentPanel';
import type { UnifiedSharedItem } from '../src/components/Profile/hooks/useSharedContentHub';
import type { SharedContent } from '../src/services/profileShareService';

vi.mock('../src/store/useAuthStore', () => ({
  useAuthStore: () => ({ user: null }),
}));

vi.mock('../src/components/AssessmentReportViewer', () => ({
  AssessmentReportViewer: () => null,
}));

const moduleItem = (snapshot?: SharedContent['snapshot']): UnifiedSharedItem => {
  const originalItem: SharedContent = {
    id: 'share-1',
    ownerId: 'owner-1',
    ownerName: 'Öğretmen',
    recipientId: 'recipient-1',
    moduleType: 'analysis',
    permission: 'view',
    snapshot,
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  return {
    id: 'share-1',
    type: 'module',
    title: 'Bilişsel Analiz Raporu',
    subtitle: 'ANALYSIS Modülü',
    senderName: 'Öğretmen',
    createdAt: originalItem.createdAt,
    permission: 'view',
    originalItem,
    moduleType: 'analysis',
  };
};

const renderPanel = (item: UnifiedSharedItem) => {
  const onOpenModule = vi.fn();
  const view = render(
    <SharedContentPanel
      items={[item]}
      loading={false}
      onOpenModule={onOpenModule}
      onRemoveShare={vi.fn().mockResolvedValue(true)}
    />
  );
  return { ...view, onOpenModule };
};

describe('SharedContentPanel', () => {
  it('opens the shared snapshot instead of navigating to the recipient profile module', () => {
    const { onOpenModule } = renderPanel(moduleItem({
      title: 'Toplu gelişim özeti',
      summary: 'Dönemsel genel görünüm',
      metrics: { totalStudents: 4, totalGoals: 7 },
    }));

    fireEvent.click(screen.getByRole('button', { name: 'Aç' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Toplu gelişim özeti')).toBeInTheDocument();
    expect(screen.getByText('Dönemsel genel görünüm')).toBeInTheDocument();
    expect(screen.getByText('Öğrenci Sayısı')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('Bu paylaşım toplu bir özettir; öğrenci adı veya bireysel değerlendirme kaydı içermez.')).toBeInTheDocument();
    expect(onOpenModule).not.toHaveBeenCalled();
  });

  it('explains when a legacy share has no saved snapshot', () => {
    renderPanel(moduleItem());

    fireEvent.click(screen.getByRole('button', { name: 'Aç' }));

    expect(screen.getByText('Bu eski paylaşımda görüntülenecek bir özet bulunmuyor. Gönderenden yeni bir paylaşım oluşturmasını isteyin.')).toBeInTheDocument();
  });
});
