import type { ProfileData, SharedModuleType, SharedProfileSnapshot } from '../../../types/profile';
import { PROFILE_TABS, type ProfileTabId } from '../constants';
import type { PermissionModule } from '../../../types/rbac-advanced';

export const PROFILE_TAB_PERMISSIONS: Record<ProfileTabId, PermissionModule | null> = {
  overview: null,
  students: 'students',
  analysis: 'analytics',
  plans: 'planning',
  reports: 'reports',
  shared: null,
  settings: 'settings',
};

export type ProfileRole = 'teacher' | 'admin' | 'superadmin' | string;

/**
 * Sekme yetkisini hesaplar. Salt-okunur profilde yalnızca Özet sekmesi açıktır;
 * yazma yüzeyi (öğrenci, ayarlar, paylaşım vb.) hiçbir zaman render edilmez.
 */
export const resolveAllowedTabs = (
  role: ProfileRole,
  canAccess: (module: PermissionModule) => boolean,
  isReadOnly: boolean
): readonly (typeof PROFILE_TABS)[number][] => {
  if (isReadOnly) {
    return PROFILE_TABS.filter((tab) => tab.id === 'overview');
  }
  return PROFILE_TABS.filter((tab) => {
    if (role === 'teacher' || role === 'admin' || role === 'superadmin') return true;
    const perm = PROFILE_TAB_PERMISSIONS[tab.id];
    return !perm || canAccess(perm);
  });
};

/** Kayıtlı sekme izinli değilse Özet'e düşer (RBAC sekme atlatmayı engeller). */
export const resolveInitialTab = (
  saved: string | null,
  allowedTabs: readonly { id: ProfileTabId }[]
): ProfileTabId => {
  if (saved && allowedTabs.some((tab) => tab.id === saved)) {
    return saved as ProfileTabId;
  }
  return allowedTabs[0]?.id ?? 'overview';
};

/** Paylaşım özeti yalnızca toplu metrikleri taşır; öğrenci adı veya bireysel kayıt içermez. */
export const buildProfileShareSnapshot = (
  moduleType: SharedModuleType,
  data: ProfileData
): SharedProfileSnapshot => {
  const { stats } = data;
  const tabs = PROFILE_TABS.find((t) => t.id === moduleType)?.label ?? 'Profil Özeti';
  const metricsByModule: Record<SharedModuleType, SharedProfileSnapshot['metrics']> = {
    overview: {
      totalStudents: stats.totalStudents,
      totalMaterials: stats.totalMaterials,
      totalAssessments: stats.totalAssessments,
      totalPlans: stats.totalPlans,
      averageAttention: stats.avgScore,
    },
    analysis: {
      totalAssessments: stats.totalAssessments,
      averageAttention: stats.avgScore,
    },
    plans: {
      totalPlans: stats.totalPlans,
    },
    reports: {
      totalAssessments: stats.totalAssessments,
      totalMaterials: stats.totalMaterials,
      averageAttention: stats.avgScore,
    },
  };
  return {
    title: tabs,
    summary: `Toplu özet: ${stats.totalStudents} öğrenci, ${stats.totalMaterials} materyal, ${stats.totalAssessments} değerlendirme, ${stats.totalPlans} plan.`,
    metrics: metricsByModule[moduleType],
  };
};
