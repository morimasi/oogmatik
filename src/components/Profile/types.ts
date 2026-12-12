/**
 * Profile Module — Tip Tanımları
 * Tüm profil modülleri ve alt bileşenler için merkezi tip dosyası.
 */
import { ProfileData } from '../../types/profile';

// ─── Settings Alt Modülleri ────────────────────────────────────
export type SettingsCategory = 'profile' | 'appearance' | 'security';

export interface SettingsCategoryItem {
    id: SettingsCategory;
    label: string;
    icon: string;
    desc: string;
}

// Kullanıcı Profili
export interface ProfileFormFields {
    name: string;
    profession: string;
    institution: string;
    phone: string;
    bio: string;
    avatar: string;
}

// Güvenlik
export interface PasswordForm {
    next: string;
    confirm: string;
}

// ─── Shared Bileşen Props ──────────────────────────────────────
export interface BentoCardProps {
    children: React.ReactNode;
    className?: string;
    title?: string;
    icon?: string;
    iconColor?: string;
    action?: React.ReactNode;
    compact?: boolean;
}

export interface ToggleSwitchProps {
    enabled: boolean;
    onChange: (value: boolean) => void;
    size?: 'sm' | 'md' | 'lg';
    color?: string;
    disabled?: boolean;
}

export interface StatCardProps {
    value: string | number;
    label: string;
    icon?: string;
    trend?: { value: number; direction: 'up' | 'down' | 'stable' };
    color?: string;
}

export interface SectionHeaderProps {
    title: string;
    icon?: string;
    description?: string;
    action?: React.ReactNode;
}

// ─── Settings Alt Modül Props ──────────────────────────────────
export interface BaseSettingsProps {
    data: ProfileData;
    isReadOnly?: boolean;
}

export interface UserProfileSettingsProps extends BaseSettingsProps { }

export interface AppearanceSettingsProps {
    onOpenSettingsModal?: () => void;
}

export interface SecuritySettingsProps extends BaseSettingsProps { }

// ─── Analiz Hook Tipleri ───────────────────────────────────────
export interface ProfileAnalytics {
    skillRadar: { label: string; value: number }[];
    weeklyProgress: { week: string; score: number }[];
    categoryBreakdown: { category: string; count: number; avgScore: number }[];
    plateauAlerts: { student: string; risk: 'high' | 'medium' | 'low'; weeksStable: number }[];
}

// ─── Sabitler ──────────────────────────────────────────────────
export const SETTINGS_CATEGORIES: SettingsCategoryItem[] = [
    { id: 'profile', label: 'Kullanıcı Profili', icon: 'fa-user-astronaut', desc: 'Kimlik ve Kurumsal' },
    { id: 'appearance', label: 'Tasarım & Tema', icon: 'fa-wand-magic-sparkles', desc: 'Ultra Premium UI' },
    { id: 'security', label: 'Varlık Güvenliği', icon: 'fa-vault', desc: 'Şifre & Gizlilik' },
];

