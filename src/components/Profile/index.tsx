import React, { useState, useEffect } from 'react';
import { ProfileData } from '../../types/profile';
import { Student, SavedWorksheet } from '../../types';
import { ProfileTabId, PROFILE_TABS } from './constants';
import { ProfileHeader } from './components/ProfileHeader';
import { TabNavigation } from './components/TabNavigation';
import { OverviewModule } from './modules/OverviewModule';
import { StudentsModule } from './modules/StudentsModule';
import { AnalysisModule } from './modules/AnalysisModule';
import { PlansModule } from './modules/PlansModule';
import { ReportsModule } from './modules/ReportsModule';
import { SettingsModule } from './modules/SettingsModule';
import { SharedContentPanel } from './components/SharedContentPanel';
import { useStudentStore } from '../../store/useStudentStore';
import { useRBAC } from '../../hooks/useRBAC';
import { PermissionModule } from '../../types/rbac-advanced';
import { useProfileShare } from './hooks/useProfileShare';
import { ShareModal } from '../ShareModal';
import type { SharedModuleType } from '../../types/profile';
import { useSharedContentHub } from './hooks/useSharedContentHub';
import { buildProfileShareSnapshot } from './utils/profileShareUtils';
import { useToastStore } from '../../store/useToastStore';

interface ProfileProps {
  data: ProfileData;
  activeStudent: Student | null;
  onBack: () => void;
  onSelectActivity: (id: string) => void;
  onLoadSaved: (ws: SavedWorksheet) => void;
  onOpenSettingsModal?: () => void;
  onNavigateToCurriculum?: () => void;
}

export const Profile: React.FC<ProfileProps> = ({
  data,
  activeStudent,
  onBack,
  onSelectActivity,
  onLoadSaved,
  onOpenSettingsModal,
  onNavigateToCurriculum,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileTabId>(() => {
    const saved = localStorage.getItem('profile_active_tab') as ProfileTabId | null;
    const validTabs: ProfileTabId[] = ['overview', 'students', 'analysis', 'plans', 'reports', 'settings', 'shared'];
    return saved && validTabs.includes(saved) ? saved : 'overview';
  });

  useEffect(() => {
    localStorage.setItem('profile_active_tab', activeTab);
  }, [activeTab]);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [sharingModule, setSharingModule] = useState<SharedModuleType>('overview');
  const [isSharing, setIsSharing] = useState(false);
  const { setActiveStudent: setActiveStudentInStore } = useStudentStore();
  const { success, error } = useToastStore();
  const { canAccess, role } = useRBAC();
  const { shareModule } = useProfileShare();
  const { unifiedItems, loading: hubLoading, unreadCount: hubUnreadCount, markAsRead: markHubRead, removeShare: removeHubShare } = useSharedContentHub(!data.isReadOnly);

  const tabPermissions: Record<ProfileTabId, PermissionModule | null> = {
    overview: null,
    students: 'students',
    analysis: 'analytics',
    plans: 'planning',
    reports: 'reports',
    shared: null,
    settings: 'settings',
  };

  const allowedTabs = PROFILE_TABS.filter((tab: { id: ProfileTabId }) => {
    // Öğretmen ve admin rolleri için tüm sekmeler tamamen kullanıma açık olmalı
    if (role === 'teacher' || role === 'admin' || role === 'superadmin') {
      return true;
    }
    const perm = tabPermissions[tab.id];
    return !perm || canAccess(perm);
  });

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewModule
            data={data}
            activeStudent={activeStudent}
            onLoadSaved={onLoadSaved}
            onTabChange={(tab: string) => setActiveTab(tab as ProfileTabId)}
            onShare={data.isReadOnly ? undefined : () => { setSharingModule('overview'); setShareModalOpen(true); }}
          />
        );
      case 'students':
        return (
          <StudentsModule
            data={data}
            activeStudent={activeStudent}
            onBack={onBack}
            onLoadMaterial={onLoadSaved}
            setActiveStudent={setActiveStudentInStore}
          />
        );
      case 'analysis':
        return (
          <AnalysisModule
            data={data}
            onSelectActivity={onSelectActivity}
            onShare={data.isReadOnly ? undefined : () => { setSharingModule('analysis'); setShareModalOpen(true); }}
          />
        );
      case 'plans':
        return (
          <PlansModule
            data={data}
            onShare={data.isReadOnly ? undefined : () => { setSharingModule('plans'); setShareModalOpen(true); }}
            onNavigateToCurriculum={onNavigateToCurriculum}
          />
        );
      case 'reports':
        return (
          <ReportsModule
            data={data}
            onShare={data.isReadOnly ? undefined : () => { setSharingModule('reports'); setShareModalOpen(true); }}
          />
        );
      case 'shared':
        return (
          <SharedContentPanel
            items={unifiedItems}
            loading={hubLoading}
            onLoadWorksheet={onLoadSaved}
            onRemoveShare={removeHubShare}
            onMarkAsRead={markHubRead}
          />
        );
      case 'settings':
        return (
          <SettingsModule
            data={data}
            onOpenSettingsModal={onOpenSettingsModal}
          />
        );
      default:
        return null;
    }
  };

  if (data.isReadOnly) {
    return (
      <div className="min-h-screen h-full bg-[var(--bg-primary)] overflow-y-auto">
        <header className="flex items-center gap-5 border-b border-[var(--border-color)] bg-[var(--bg-paper)] p-6 lg:px-12">
          <button
            type="button"
            onClick={onBack}
            aria-label="Profile geri dön"
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-color)]"
          >
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          </button>
          <h1 className="text-2xl font-black text-[var(--text-primary)]">Salt okunur profil</h1>
        </header>
        <main className="mx-auto max-w-3xl px-6 py-12">
          <section className="rounded-[2rem] border border-[var(--border-color)] bg-[var(--bg-paper)] p-8 text-center shadow-sm">
            <i className="fa-solid fa-lock text-3xl text-[var(--accent-color)]" aria-hidden="true" />
            <h1 className="mt-4 text-xl font-black text-[var(--text-primary)]">Salt okunur profil</h1>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
              Bu profilin özel kayıtları görüntülenemez. Yalnızca size açıkça gönderilen anonim özetleri “Benimle Paylaşılanlar” bölümünden inceleyebilirsiniz.
            </p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen h-full bg-[var(--bg-primary)] overflow-y-auto">
      {/* Header */}
      <ProfileHeader
        user={data.user}
        isReadOnly={data.isReadOnly}
        onBack={onBack}
      />

      {/* Tab Navigation */}
      <div className="sticky top-0 z-10 bg-[var(--bg-primary)] border-b border-[var(--border-color)] px-6 py-4">
        <TabNavigation
          activeTab={activeTab}
          onTabChange={setActiveTab}
          allowedTabs={allowedTabs}
          unreadCount={hubUnreadCount}
        />
      </div>

      {/* Module Content */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        {renderActiveModule()}
      </div>

      {/* Share Modal */}
      <ShareModal
        isOpen={shareModalOpen && !data.isReadOnly}
        onClose={() => setShareModalOpen(false)}
        onShare={async (ids, permission, message) => {
          if (!ids.length || data.isReadOnly) return { successIds: [], failedIds: ids };
          setIsSharing(true);
          try {
            const results = await Promise.all(ids.map(async (recipientId) => ({
              recipientId,
              shared: await shareModule(
                recipientId,
                sharingModule,
                buildProfileShareSnapshot(sharingModule, data.stats),
                message
              ),
            })));
            const successIds = results.filter(result => result.shared).map(result => result.recipientId);
            const failedIds = results.filter(result => !result.shared).map(result => result.recipientId);
            if (failedIds.length > 0) {
              error(`${successIds.length} kişiye paylaşıldı; ${failedIds.length} kişiye gönderilemedi.`);
            } else {
              success(`${successIds.length} kişiye salt-okunur özet paylaşıldı.`);
            }
            return { successIds, failedIds };
          } catch {
            error('Paylaşım sırasında beklenmeyen bir hata oluştu.');
            return { successIds: [], failedIds: ids };
          } finally {
            setIsSharing(false);
          }
        }}
        isSending={isSharing}
        showPermissionSelector
        allowLinkSharing={false}
        worksheetTitle={PROFILE_TABS.find(t => t.id === sharingModule)?.label}
      />
    </div>
  );
};