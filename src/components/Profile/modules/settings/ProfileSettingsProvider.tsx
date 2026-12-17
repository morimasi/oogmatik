import type { ReactNode } from 'react';
import { ProfileSettingsContext, useProfileSettingsState } from '../../hooks/useProfileSettings';

export const ProfileSettingsProvider = ({ children }: { children: ReactNode }) => {
  const settings = useProfileSettingsState();
  return (
    <ProfileSettingsContext.Provider value={settings}>
      {children}
    </ProfileSettingsContext.Provider>
  );
};
