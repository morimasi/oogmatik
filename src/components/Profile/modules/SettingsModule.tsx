/**
 * SettingsModule — Orkestratör
 * Profil, ortak görünüm ayarları ve güvenlik eylemlerini yönlendirir.
 */
import React, { useState } from 'react';
import { ProfileData } from '../../../types/profile';
import { SETTINGS_CATEGORIES, SettingsCategory } from '../types';
import { UserProfileSettings } from './settings/UserProfileSettings';
import { AppearanceSettings } from './settings/AppearanceSettings';
import { SecuritySettings } from './settings/SecuritySettings';
import { ProfileSettingsProvider } from './settings/ProfileSettingsProvider';

interface SettingsModuleProps {
  data: ProfileData;
  onOpenSettingsModal?: () => void;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({
  data,
  onOpenSettingsModal,
}) => {
  const [activeCategory, setActiveCategory] = useState<SettingsCategory>('profile');

  const renderContent = () => {
    switch (activeCategory) {
      case 'profile':
        return <UserProfileSettings data={data} />;
      case 'appearance':
        return (
          <AppearanceSettings
            onOpenSettingsModal={onOpenSettingsModal}
          />
        );
      case 'security':
        return <SecuritySettings data={data} />;
      default:
        return null;
    }
  };

  return (
    <ProfileSettingsProvider>
      <div className="space-y-5 max-w-5xl mx-auto">
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[var(--bg-secondary)] rounded-2xl shadow-sm border border-[var(--border-color)]">
          {SETTINGS_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`min-w-[110px] flex-1 text-left px-3 py-2.5 rounded-xl text-xs font-black transition-all duration-200 ${activeCategory === cat.id
                  ? 'bg-white dark:bg-zinc-800 text-[var(--accent-color)] shadow-lg shadow-[var(--accent-color)]/10 border border-[var(--accent-color)]/30'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-paper)]'
                }`}
            >
              <i className={`fa-solid ${cat.icon} mr-1.5`} />
              {cat.label}
            </button>
          ))}
        </div>

        <div className="bg-[var(--bg-paper)] rounded-[2.5rem] border border-[var(--border-color)] p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          {renderContent()}
        </div>
      </div>
    </ProfileSettingsProvider>
  );
};