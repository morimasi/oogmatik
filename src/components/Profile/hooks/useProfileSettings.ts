/**
 * useProfileSettings — Profil Ayarları Ortak State Yönetimi
 * Tüm settings alt modüllerinin paylaştığı state ve save mekanizması.
 */
import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { useAuthStore } from '../../../store/useAuthStore';
import { useToastStore } from '../../../store/useToastStore';
import { AppError } from '../../../utils/AppError';
import { logError } from '../../../utils/errorHandler';
import type { ProfileFormFields } from '../types';

export const useProfileSettingsState = () => {
    const { user, updateUser } = useAuthStore();
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hasPendingSaveRef = useRef(false);

    // ─── Profil Alanları ─────────────────────────────────────────
    const [profileFields, setProfileFields] = useState<ProfileFormFields>({
        name: user?.name || '',
        profession: user?.profession || '',
        institution: user?.institution || '',
        phone: user?.phone || '',
        bio: user?.bio || '',
        avatar: user?.avatar || '',
    });

    // ─── Kaydetme İşlemleri ──────────────────────────────────────
    const [isSaving, setIsSaving] = useState(false);

    const saveProfile = useCallback(async () => {
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        hasPendingSaveRef.current = false;
        if (!user) return;
        setIsSaving(true);
        try {
            const updates: Parameters<typeof updateUser>[0] = {};
            updates.name = profileFields.name;
            updates.profession = profileFields.profession;
            updates.institution = profileFields.institution;
            updates.phone = profileFields.phone;
            updates.bio = profileFields.bio;
            updates.avatar = profileFields.avatar;
            await updateUser(updates);
            useToastStore.getState().success('Profil bilgileri güncellendi.');
        } catch (e: unknown) {
            const err = e instanceof AppError ? e : new AppError(String(e), 'PROFILE_UPDATE_ERROR', 500);
            logError(err, { context: 'useProfileSettings.saveProfile' });
            useToastStore.getState().error('Güncelleme sırasında hata oluştu.');
        } finally {
            setIsSaving(false);
        }
    }, [user, profileFields, updateUser]);

    const saveProfileRef = useRef(saveProfile);
    saveProfileRef.current = saveProfile;

    // Ref üzerinden çağrılır: debounce zamanlayıcısı eski render kapanışını
    // kullansa bile son tuş vuruşunu içeren güncel alanlar kaydedilir.
    const flushPendingSave = useCallback(async () => {
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        if (!hasPendingSaveRef.current) return;
        hasPendingSaveRef.current = false;
        await saveProfileRef.current();
    }, []);

    // Debounced auto-save (2 saniye)
    const debouncedSave = useCallback(() => {
        hasPendingSaveRef.current = true;
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
            void flushPendingSave();
        }, 2000);
    }, [flushPendingSave]);

    // Cleanup
    useEffect(() => {
        return () => {
            if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current);
                saveTimerRef.current = null;
                if (hasPendingSaveRef.current) {
                    hasPendingSaveRef.current = false;
                    void saveProfileRef.current();
                }
            }
        };
    }, []);

    useEffect(() => {
        if (!user) return;
        setProfileFields({
            name: user.name || '',
            profession: user.profession || '',
            institution: user.institution || '',
            phone: user.phone || '',
            bio: user.bio || '',
            avatar: user.avatar || '',
        });
    }, [user?.id]);

    // ─── Profil Tamamlanma Oranı ─────────────────────────────────
    const profileCompletion = (() => {
        let filled = 0;
        const total = 6;
        if (profileFields.name) filled++;
        if (profileFields.profession) filled++;
        if (profileFields.institution) filled++;
        if (profileFields.phone) filled++;
        if (profileFields.bio) filled++;
        if (profileFields.avatar) filled++;
        return Math.round((filled / total) * 100);
    })();

    return {
        // State
        profileFields,
        setProfileFields,

        // Actions
        saveProfile,
        debouncedSave,
        isSaving,

        // Computed
        profileCompletion,
        user,
    };
};

type ProfileSettingsContextValue = ReturnType<typeof useProfileSettingsState>;
export const ProfileSettingsContext = createContext<ProfileSettingsContextValue | null>(null);

export const useProfileSettings = (): ProfileSettingsContextValue => {
    const settings = useContext(ProfileSettingsContext);
    if (!settings) {
        throw new AppError('Profil ayarları sağlayıcısı bulunamadı.', 'PROFILE_SETTINGS_CONTEXT_MISSING', 500);
    }
    return settings;
};
