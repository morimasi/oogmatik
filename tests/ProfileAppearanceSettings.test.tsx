// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppearanceSettings } from '../src/components/Profile/modules/settings/AppearanceSettings';

describe('AppearanceSettings', () => {
  it('opens the shared application settings modal instead of maintaining duplicate controls', () => {
    const onOpenSettingsModal = vi.fn();
    render(
      <AppearanceSettings
        onOpenSettingsModal={onOpenSettingsModal}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /görünüm ayarlarını aç/i }));
    expect(onOpenSettingsModal).toHaveBeenCalledOnce();
    expect(screen.queryByText('Köşe Yuvarlaklığı')).not.toBeInTheDocument();
  });
});
