import React from 'react';
import { SectionHeader } from '../../components/shared/SectionHeader';
import type { AppearanceSettingsProps } from '../../types';

export const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({
    onOpenSettingsModal,
}) => {
    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="p-6 bg-[var(--bg-secondary)]/50 rounded-[2.5rem] border border-[var(--border-color)]">
                <SectionHeader
                    title="Görünüm ve Erişilebilirlik"
                    icon="fa-palette"
                    description="Tema, tipografi ve erişilebilirlik tercihleri uygulama genelindeki tek ayar penceresinden yönetilir."
                />
                <button
                    type="button"
                    onClick={onOpenSettingsModal}
                    disabled={!onOpenSettingsModal}
                    className="w-full px-5 py-4 bg-[var(--accent-color)] text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all hover:opacity-90 disabled:opacity-50"
                >
                    Görünüm ayarlarını aç
                </button>
            </div>
        </div>
    );
};
