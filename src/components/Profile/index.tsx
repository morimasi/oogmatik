import React, { useState, useEffect } from 'react';
import { ProfileData } from '../../types/profile';
import { Student, SavedWorksheet, AppTheme, UiSettings } from '../../types';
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
import { useProfileShare } from './hooks/useProfileShare';
import { buildProfileShareSnapshot, resolveAllowedTabs, resolveInitialTab } from './utils/profileAccess';
import { ShareModal } from '../ShareModal';
import { SharedModuleType } from '../../services/profileShareService';
import { useSharedContentHub } from './hooks/useSharedContentHub';

interface ProfileProps {
  data: ProfileData;
  activeStudent: Student | null;
  onBack: () => void;
  onSelectActivity: (id: string) => void;
  onLoadSaved: (ws: SavedWorksheet) => void;
  theme?: AppTheme;
  uiSettings?: UiSettings;
  onUpdateTheme?: (theme: AppTheme) => void;
  onUpdateUiSettings?: (settings: UiSettings) => void;
  onOpenSettingsModal?: () => void;
  onNavigateToCurriculum?: () => void;
}

export const Profile: React.FC<ProfileProps> = ({
  data,
  activeStudent,
  onBack,
  onSelectActivity: _onSelectActivity,
  onLoadSaved,
  theme: _theme,
  uiSettings: _uiSettings,
  onUpdateTheme: _onUpdateTheme,
  onUpdateUiSettings: _onUpdateUiSettings,
  onOpenSettingsModal,
  onNavigateToCurriculum,
}) => {
  const { canAccess, role } = useRBAC();
  const allowedTabs = [...resolveAllowedTabs(role, canAccess, data.isReadOnly)] as typeof PROFILE_TABS[number][];
  const [activeTab, setActiveTab] = useState<ProfileTabId>(() =>
    resolveInitialTab(localStorage.getItem('profile_active_tab'), allowedTabs)
  );

  // İzinli olmayan sekme (kayıtlı localStorage değeri, rol değişimi veya salt-okunur
  // profile geçiş) her zaman Özet'e düşer; yetkisiz modül render edilmez.
  useEffect(() => {
    if (!allowedTabs.some((tab) => tab.id === activeTab)) {
      setActiveTab(resolveInitialTab(null, allowedTabs));
    }
  }, [allowedTabs, activeTab]);

  useEffect(() => {
    if (allowedTabs.some((tab) => tab.id === activeTab)) {
      localStorage.setItem('profile_active_tab', activeTab);
    }
  }, [activeTab, allowedTabs]);
  const [targetAssessmentId, setTargetAssessmentId] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [sharingModule, setSharingModule] = useState<SharedModuleType>('overview');
  const [isSharing, setIsSharing] = useState(false);
  const { setActiveStudent: setActiveStudentInStore } = useStudentStore();
  const { shareModule } = useProfileShare();
  const {
    unifiedItems,
    loading: hubLoading,
    unreadCount: hubUnreadCount,
    markAsRead: markHubRead,
    removeShare: removeHubShare,
  } = useSharedContentHub();

  const changeTab = (tab: string) => {
    if (allowedTabs.some((allowed) => allowed.id === tab)) {
      setActiveTab(tab as ProfileTabId);
    }
  };

  const openShare = (moduleType: SharedModuleType) => {
    if (data.isReadOnly) return;
    setSharingModule(moduleType);
    setShareModalOpen(true);
  };

  const renderActiveModule = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewModule
            data={data}
            activeStudent={activeStudent}
            onLoadSaved={onLoadSaved}
            onTabChange={changeTab}
            onShare={data.isReadOnly ? undefined : () => openShare('overview')}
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
            onShare={() => openShare('analysis')}
            targetAssessmentId={targetAssessmentId}
          />
        );
      case 'plans':
        return (
          <PlansModule
            data={data}
            onShare={() => openShare('plans')}
            onNavigateToCurriculum={onNavigateToCurriculum}
          />
        );
      case 'reports':
        return (
          <ReportsModule
            data={data}
            onShare={() => openShare('reports')}
          />
        );
      case 'shared':
        return (
          <SharedContentPanel
            items={unifiedItems}
            loading={hubLoading}
            onOpenModule={(moduleType, contentId) => {
              if (contentId) setTargetAssessmentId(contentId);
              changeTab(moduleType);
            }}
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
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        onShare={async (ids, _permission, message) => {
          if (!ids.length || data.isReadOnly) return;
          setIsSharing(true);
          const snapshot = buildProfileShareSnapshot(sharingModule, data);
          for (const id of ids) {
            await shareModule(id, sharingModule, snapshot, message);
          }
          setIsSharing(false);
          setShareModalOpen(false);
        }}
        isSending={isSharing}
        showPermissionSelector
        worksheetTitle={PROFILE_TABS.find(t => t.id === sharingModule)?.label}
      />
    </div>
  );
};