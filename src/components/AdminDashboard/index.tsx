import React, { useState, useEffect } from 'react';

import { User, ActivityStats, AdminTab } from '../../types';
import { ADMIN_TABS } from '../../types/admin';
import { authService } from '../../services/authService';
import { statsService } from '../../services/statsService';
import { useAuthStore } from '../../store/useAuthStore';
import { useRBAC } from '../../hooks/useRBAC';
import { logError } from '../../utils/logger';

// Lazy Loaded Views
const SavedWorksheetsView = React.lazy(() => import('../SavedWorksheetsView').then(m => ({ default: m.SavedWorksheetsView })));
const FavoritesSection = React.lazy(() => import('../FavoritesSection').then(m => ({ default: m.FavoritesSection })));

// Admin Components
import { AdminAnalytics } from './AdminAnalytics';
import { AdminActivityManager } from './AdminActivityManager';
import { AdminPromptStudio } from './AdminPromptStudio';
import { AdminFeedback } from './AdminFeedback';
import { AdminStaticContent } from './AdminStaticContent';
import { AdminUserManagement } from './AdminUserManagement';
import { AdminDraftReview } from './AdminDraftReview';
import { AdminActivityApproval } from './AdminActivityApproval';
import VisionStudioAdminPanel from '../VisionStudio/approval/AdminApprovalPanel';
import { AdminPermissionsIDE } from './PermissionsIDE';
import { PermissionManager } from './PermissionManager';
import { UserManagement } from './UserManagement';
import { WorksheetAnalytics } from './WorksheetAnalytics';
import { SystemHealth } from './SystemHealth';
import { AdminContentEngine } from './AdminContentEngine';
import { AdStudio } from '../AdStudio';
import TeacherManagement from './TeacherManagement';
import { AdminStudentManagement } from './AdminStudentManagement';
import { AdminRecycleBin } from './AdminRecycleBin';
import { AuditLog } from './AuditLog';
import { feedbackService } from '../../services/feedbackService';

interface AdminDashboardProps {
  onBack: () => void;
}

const PAGE_SIZE = 15;

interface NavButtonProps {
  active: boolean;
  label: string;
  icon: string;
  onClick: () => void;
  count?: number;
}

const NavButton = ({ active, label, icon, onClick, count }: NavButtonProps) => {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-bold text-sm mb-1 ${
        active
          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-none success-glow'
          : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800'
      }`}
    >
      <i className={`fa-solid ${icon} w-5 text-center`}></i>
      <span className="flex-1 text-left">{label}</span>
      {count && (
        <span className="text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded-full">
          {count}
        </span>
      )}
    </button>
  );
};

export const AdminDashboard = ({ onBack }: AdminDashboardProps) => {
  const { user } = useAuthStore();
  const { isAdmin } = useRBAC();

  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const saved = localStorage.getItem('admin_active_tab') as AdminTab | null;
    return saved && ADMIN_TABS.includes(saved) ? saved : 'dashboard';
  });

  useEffect(() => {
    localStorage.setItem('admin_active_tab', activeTab);
  }, [activeTab]);

  const [stats, setStats] = useState<ActivityStats[]>([]);
  const [_loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [usersCount, setUsersCount] = useState(0);
  const [feedbackCount, setFeedbackCount] = useState(0);
  const [inspectingUser, setInspectingUser] = useState<User | null>(null);
  const [inspectView, setInspectView] = useState<'profile' | 'archive' | 'favorites'>('profile');
  const [permissionView, setPermissionView] = useState<'ide' | 'matrix'>('ide');
  const [promptTargetActivityId, setPromptTargetActivityId] = useState<string | null>(null);

  useEffect(() => {
    loadBaseData();
  }, []);

  const loadBaseData = async () => {
    setLoading(true);
    try {
      const [usersData, statsData, feedbackData] = await Promise.all([
        authService.getAllUsers(0, PAGE_SIZE),
        statsService.getAllStats(),
        feedbackService.getAllFeedbacks(0, 50),
      ]);
      setUsersCount(usersData.count || 0);
      setStats(statsData);
      setFeedbackCount(feedbackData.feedbacks.filter(f => f.status === 'new').length);
    } catch (e: unknown) {
      logError('Yönetici yükleme hatası', e as Record<string, unknown>);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  if (!user || !isAdmin)
    return <div className="p-8 text-center text-red-600 font-bold text-xl mt-20">403 - Yetkisiz Erişim</div>;

  if (inspectingUser) {
    return (
      <div className="h-screen flex flex-col bg-zinc-50 dark:bg-black">
        <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 p-4 flex justify-between items-center shadow-sm z-50">
          <div className="flex items-center gap-4">
            <button onClick={() => { setInspectingUser(null); setInspectView('profile'); }} className="hover:bg-zinc-100 dark:hover:bg-zinc-800 p-2 rounded-lg transition-colors text-zinc-500">
              <i className="fa-solid fa-arrow-left"></i> Geri
            </button>
            <div className="flex items-center gap-3 border-l border-zinc-200 dark:border-zinc-700 pl-4">
              <img src={inspectingUser.avatar} className="w-8 h-8 rounded-full border border-zinc-200" alt="" />
              <div>
                <h3 className="font-bold text-sm text-zinc-800 dark:text-zinc-100">{inspectingUser.name}</h3>
                <p className="text-[10px] text-zinc-400 uppercase tracking-wider">Kullanıcı İnceleme Modu</p>
              </div>
            </div>
          </div>
          <div className="flex bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg">
            <button onClick={() => setInspectView('profile')} className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${inspectView === 'profile' ? 'bg-white dark:bg-zinc-700 shadow-sm text-black dark:text-white' : 'text-zinc-500'}`}>Profil</button>
            <button onClick={() => setInspectView('archive')} className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${inspectView === 'archive' ? 'bg-white dark:bg-zinc-700 shadow-sm text-black dark:text-white' : 'text-zinc-500'}`}>Arşiv</button>
            <button onClick={() => setInspectView('favorites')} className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${inspectView === 'favorites' ? 'bg-white dark:bg-zinc-700 shadow-sm text-black dark:text-white' : 'text-zinc-500'}`}>Koleksiyon</button>
          </div>
        </div>
        <div className="flex-1 overflow-hidden relative">
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><i className="fa-solid fa-spinner fa-spin text-2xl text-indigo-500"></i></div>}>
            {inspectView === 'profile' && (
              <div className="h-full flex items-center justify-center p-8">
                <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-10 max-w-md w-full text-center shadow-xl">
                  <img src={inspectingUser.avatar} className="w-20 h-20 rounded-2xl mx-auto mb-4 border-2 border-zinc-200" alt={inspectingUser.name} />
                  <h3 className="text-xl font-black text-zinc-800 dark:text-zinc-100 mb-1">{inspectingUser.name}</h3>
                  <p className="text-xs text-zinc-400 uppercase tracking-widest mb-4">{inspectingUser.email}</p>
                  <div className="flex justify-center gap-2 mb-4">
                    <span className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg text-[10px] font-black uppercase tracking-wider">{inspectingUser.role || 'teacher'}</span>
                    <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg text-[10px] font-black uppercase tracking-wider">{inspectingUser.status || 'active'}</span>
                  </div>
                  <dl className="text-left text-[11px] divide-y divide-zinc-100 dark:divide-zinc-800">
                    <div className="flex justify-between py-2"><dt className="text-zinc-400 font-bold">Kayıt Tarihi</dt><dd className="text-zinc-700 dark:text-zinc-200 font-bold">{inspectingUser.createdAt ? new Date(inspectingUser.createdAt).toLocaleDateString('tr-TR') : '—'}</dd></div>
                    <div className="flex justify-between py-2"><dt className="text-zinc-400 font-bold">Son Giriş</dt><dd className="text-zinc-700 dark:text-zinc-200 font-bold">{inspectingUser.lastLogin ? new Date(inspectingUser.lastLogin).toLocaleString('tr-TR') : '—'}</dd></div>
                    <div className="flex justify-between py-2"><dt className="text-zinc-400 font-bold">Çalışma Sayısı</dt><dd className="text-zinc-700 dark:text-zinc-200 font-bold">{inspectingUser.worksheetCount ?? 0}</dd></div>
                    <div className="flex justify-between py-2"><dt className="text-zinc-400 font-bold">Plan</dt><dd className="text-zinc-700 dark:text-zinc-200 font-bold">{inspectingUser.subscriptionPlan || 'free'}</dd></div>
                  </dl>
                </div>
              </div>
            )}
            {inspectView === 'archive' && <div className="h-full p-4 overflow-y-auto"><SavedWorksheetsView onLoad={() => { }} onBack={() => setInspectView('profile')} targetUserId={inspectingUser.id} /></div>}
            {inspectView === 'favorites' && <div className="h-full p-4 overflow-y-auto"><FavoritesSection onSelectActivity={() => { }} targetUserId={inspectingUser.id} /></div>}
          </React.Suspense>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex bg-[var(--bg-primary)] overflow-hidden font-lexend relative">
      <div className="absolute inset-0 pointer-events-none shimmer-effect opacity-10 z-0"></div>

      <aside className="w-72 bg-[var(--bg-paper)] border-r border-[var(--border-color)] flex flex-col shrink-0 z-20 m-2 rounded-[2.5rem] h-[calc(100%-16px)] shadow-xl">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--accent-color)] rounded-xl flex items-center justify-center text-white shadow-lg shadow-[var(--accent-muted)]">
            <i className="fa-solid fa-shield-halved text-xl"></i>
          </div>
          <div>
            <h2 className="text-lg font-black text-[var(--text-primary)] leading-none">Yönetim</h2>
            <span className="text-[10px] text-[var(--text-muted)] font-bold tracking-widest uppercase">Kontrol Merkezi</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 overflow-y-auto custom-scrollbar">
          <p className="px-4 mb-2 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">Analiz & Kullanıcı</p>
          <NavButton active={activeTab === 'dashboard'} label="Genel Bakış" icon="fa-chart-pie" onClick={() => setActiveTab('dashboard')} />
          <NavButton active={activeTab === 'users'} label="Kullanıcılar" icon="fa-users" onClick={() => setActiveTab('users')} />
          <NavButton active={activeTab === 'teachers'} label="Öğretmenler" icon="fa-chalkboard-user" onClick={() => setActiveTab('teachers')} />
          <NavButton active={activeTab === 'students'} label="Öğrenciler" icon="fa-user-graduate" onClick={() => setActiveTab('students')} />
          <NavButton active={activeTab === 'permissions'} label="Yetki Yönetimi" icon="fa-lock" onClick={() => setActiveTab('permissions')} />
          <NavButton active={activeTab === 'user_ops'} label="Toplu Kullanıcı İşlemleri" icon="fa-user-gear" onClick={() => setActiveTab('user_ops')} />
          <NavButton active={activeTab === 'analytics'} label="Üretim Analitiği" icon="fa-chart-column" onClick={() => setActiveTab('analytics')} />
          <NavButton active={activeTab === 'system_health'} label="Sistem Durumu" icon="fa-server" onClick={() => setActiveTab('system_health')} />
          <NavButton active={activeTab === 'recycle_bin'} label="Geri Dönüşüm Kutusu" icon="fa-trash-arrow-up" onClick={() => setActiveTab('recycle_bin')} />
          <NavButton active={activeTab === 'audit_log'} label="Denetim Kaydı" icon="fa-clipboard-list" onClick={() => setActiveTab('audit_log')} />

          <p className="px-4 mt-6 mb-2 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">İçerik Motoru</p>
          <NavButton active={activeTab === 'content_engine'} label="İçerik Motoru" icon="fa-bolt" onClick={() => setActiveTab('content_engine')} />
          <NavButton active={activeTab === 'activities'} label="Aktivite Yöneticisi" icon="fa-layer-group" onClick={() => setActiveTab('activities')} />
          <NavButton active={activeTab === 'prompts'} label="Prompt Stüdyosu" icon="fa-terminal" onClick={() => setActiveTab('prompts')} />
          <NavButton active={activeTab === 'drafts'} label="OCR Taslakları" icon="fa-camera-rotate" onClick={() => setActiveTab('drafts')} />
          <NavButton active={activeTab === 'approvals'} label="İçerik Onayları" icon="fa-check-double" onClick={() => setActiveTab('approvals')} />
          <NavButton active={activeTab === 'vision_approvals'} label="Vision Onay Kuyruğu" icon="fa-wand-magic-sparkles" onClick={() => setActiveTab('vision_approvals')} />
          <NavButton active={activeTab === 'static_content'} label="Veri Kaynakları" icon="fa-database" onClick={() => setActiveTab('static_content')} />

          <p className="px-4 mt-6 mb-2 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">Destek</p>
          <NavButton active={activeTab === 'feedbacks'} label="Gelen Kutusu" icon="fa-inbox" onClick={() => setActiveTab('feedbacks')} count={feedbackCount || undefined} />

          <p className="px-4 mt-6 mb-2 text-[10px] font-black text-[var(--text-muted)] uppercase tracking-widest">Pazarlama</p>
          <NavButton active={activeTab === 'ad_studio'} label="Reklam Stüdyosu" icon="fa-wand-magic-sparkles" onClick={() => setActiveTab('ad_studio')} />
        </nav>

        <div className="p-4 border-t border-[var(--border-color)]">
          <button onClick={onBack} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--bg-secondary)] hover:bg-[var(--bg-paper)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors font-bold text-sm border border-[var(--border-color)]">
            <i className="fa-solid fa-arrow-right-from-bracket"></i> Uygulamaya Dön
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 relative z-10 transition-all duration-500 p-2 pl-0">
        <header className="h-16 bg-[var(--bg-paper)] border border-[var(--border-color)] flex items-center justify-between px-8 shrink-0 mb-4 rounded-[2rem] shadow-sm">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-black text-[var(--text-primary)] uppercase italic tracking-tighter">
              {activeTab === 'dashboard' && 'Kontrol Paneli'}
              {activeTab === 'users' && 'Kullanıcı Yönetimi'}
              {activeTab === 'teachers' && 'Öğretmen Yönetimi'}
              {activeTab === 'students' && 'Öğrenci Yönetimi'}
              {activeTab === 'content_engine' && 'İçerik Motoru'}
              {activeTab === 'activities' && 'Aktivite Yöneticisi'}
              {activeTab === 'prompts' && 'AI Prompt Laboratuvarı'}
              {activeTab === 'static_content' && 'Veri Kaynakları (CMS)'}
              {activeTab === 'feedbacks' && 'Geri Bildirimler'}
              {activeTab === 'drafts' && 'Taslak Havuzu (OCR)'}
              {activeTab === 'approvals' && 'İçerik Onay Merkezi'}
              {activeTab === 'vision_approvals' && 'Vision Etkinlik Onay Merkezi'}
              {activeTab === 'permissions' && 'Yetkilendirme (RBAC)'}
              {activeTab === 'user_ops' && 'Toplu Kullanıcı İşlemleri'}
              {activeTab === 'analytics' && 'Üretim Analitiği'}
              {activeTab === 'system_health' && 'Sistem Durumu'}
              {activeTab === 'audit_log' && 'Denetim Kaydı'}
              {activeTab === 'ad_studio' && 'Reklam Stüdyosu'}
              {activeTab === 'recycle_bin' && 'Geri Dönüşüm Kutusu & Arşiv'}
            </h1>
            <span className="px-2 py-0.5 rounded bg-[var(--bg-secondary)] text-[10px] font-mono text-[var(--text-muted)] border border-[var(--border-color)]">v1.4.0</span>
          </div>
          <div className="flex items-center gap-4">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                loadError
                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                  : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
              }`}
              title={loadError ? 'Yönetici verileri yüklenemedi; sayılar eksik olabilir.' : 'Yönetici verileri yüklendi.'}
            >
              <span className={`w-2 h-2 rounded-full ${loadError ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse'}`}></span>
              {loadError ? 'Veri Kısıtlı' : 'Sistem Aktif'}
            </div>
            <img src={user?.avatar} alt="" className="w-8 h-8 rounded-full border border-[var(--border-color)]" />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto relative bg-[var(--bg-paper)] border border-[var(--border-color)] shadow-inner transition-all duration-500 rounded-[2.5rem] p-4">
          <div className="w-full mx-auto pb-20">
            <React.Suspense fallback={<div className="flex items-center justify-center p-20"><i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-500"></i></div>}>
              {activeTab === 'dashboard' && <AdminAnalytics stats={stats} totalUsers={usersCount} />}
              {activeTab === 'content_engine' && <AdminContentEngine onNavigateTab={setActiveTab} />}
              {activeTab === 'activities' && (
                <AdminActivityManager
                  onOpenPrompt={(actId) => {
                    setPromptTargetActivityId(actId);
                    setActiveTab('prompts');
                  }}
                />
              )}
              {activeTab === 'prompts' && (
                <AdminPromptStudio
                  initialActivityId={promptTargetActivityId}
                  onClearInitialActivity={() => setPromptTargetActivityId(null)}
                />
              )}
              {activeTab === 'static_content' && <AdminStaticContent />}
              {activeTab === 'feedbacks' && (
                <AdminFeedback
                  onOpenPrompt={(actId) => {
                    setPromptTargetActivityId(actId);
                    setActiveTab('prompts');
                  }}
                  onOpenActivities={() => setActiveTab('activities')}
                />
              )}
              {activeTab === 'users' && <AdminUserManagement />}
              {activeTab === 'teachers' && <TeacherManagement />}
              {activeTab === 'students' && <AdminStudentManagement />}
              {activeTab === 'drafts' && <AdminDraftReview />}
              {activeTab === 'approvals' && <AdminActivityApproval />}
              {activeTab === 'vision_approvals' && <VisionStudioAdminPanel />}
              {activeTab === 'permissions' && (
                <div className="space-y-4">
                  <div className="flex gap-2 bg-[var(--bg-secondary)] p-1 rounded-xl w-fit border border-[var(--border-color)]">
                    <button
                      onClick={() => setPermissionView('ide')}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${permissionView === 'ide' ? 'bg-[var(--bg-paper)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
                    >
                      Yetki IDE
                    </button>
                    <button
                      onClick={() => setPermissionView('matrix')}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${permissionView === 'matrix' ? 'bg-[var(--bg-paper)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
                    >
                      İzin Matrisi
                    </button>
                  </div>
                  {permissionView === 'ide' ? <AdminPermissionsIDE /> : <PermissionManager />}
                </div>
              )}
              {activeTab === 'user_ops' && <UserManagement />}
              {activeTab === 'analytics' && <WorksheetAnalytics />}
              {activeTab === 'system_health' && <SystemHealth />}
              {activeTab === 'audit_log' && <AuditLog />}
              {activeTab === 'ad_studio' && <AdStudio />}
              {activeTab === 'recycle_bin' && <AdminRecycleBin />}
            </React.Suspense>
          </div>
        </div>
      </main>
    </div>
  );
};

AdminDashboard.displayName = 'AdminDashboard';
