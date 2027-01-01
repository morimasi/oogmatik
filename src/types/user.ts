import type { AppTheme, UiSettings } from './core';
import type { CustomThemePreset } from '../utils/themeCustomization';

export type UserRole = 'superadmin' | 'admin' | 'teacher' | 'student' | 'editor' | 'parent' | 'guest' | 'user';
export type UserRoleType = UserRole | 'student' | 'parent' | 'guest' | 'editor' | 'user';
export type UserStatus = 'active' | 'suspended' | 'pending';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar: string;
  createdAt: string;
  lastLogin: string;
  worksheetCount: number;
  status: UserStatus;
  subscriptionPlan: 'free' | 'pro';
  favorites: string[];
  materialFavorites?: string[];
  lastActiveActivity?: {
    id: string;
    title: string;
    date: string;
  };
  profession?: string;
  institution?: string;
  phone?: string;
  bio?: string;
  theme?: AppTheme;
  uiSettings?: UiSettings;
  customThemes?: CustomThemePreset[];
}
