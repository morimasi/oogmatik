
import { useState, useEffect, useCallback } from 'react';
import { GeneratorOptions } from '../types';
import { getDefaultOptionsForActivity } from '../registry';

import { logError, logWarn } from '../utils/logger.js';
const STORAGE_PREFIX = 'activity_settings_v1_';

const isPlainObject = (val: unknown): val is Record<string, unknown> =>
    typeof val === 'object' && val !== null && !Array.isArray(val);

const mergeOptions = (defaults: GeneratorOptions, saved: Record<string, unknown>): GeneratorOptions => {
    const merged: Record<string, unknown> = { ...defaults };
    for (const [key, value] of Object.entries(saved)) {
        if (isPlainObject(value) && isPlainObject(merged[key])) {
            merged[key] = { ...(merged[key] as Record<string, unknown>), ...value };
        } else if (value !== undefined) {
            merged[key] = value;
        }
    }
    return merged as GeneratorOptions;
};

export const useActivitySettings = (activityId: string) => {
    // 1. Başlangıç State'ini Belirle
    const [options, setOptions] = useState<GeneratorOptions>(() => {
        try {
            // Önce LocalStorage'a bak
            const savedItem = localStorage.getItem(`${STORAGE_PREFIX}${activityId}`);
            const defaultOptions = getDefaultOptionsForActivity(activityId);

            if (savedItem) {
                // Kayıtlı ayarları varsayılanlarla derinlemesine birleştir (customParams/nested objeler kaybolmasın)
                const parsed = JSON.parse(savedItem);
                return isPlainObject(parsed) ? mergeOptions(defaultOptions, parsed) : defaultOptions;
            }

            return defaultOptions;
        } catch (error) {
            logWarn('Ayarlar okunurken hata oluştu, varsayılanlar kullanılıyor:', typeof error === 'object' && error !== null && !Array.isArray(error) ? error as Record<string, unknown> : undefined);
            return getDefaultOptionsForActivity(activityId);
        }
    });

    // 2. Ayar Değiştirme Fonksiyonu
    const updateOption = useCallback((key: keyof GeneratorOptions, value: unknown) => {
        setOptions(prev => {
            const newOptions = { ...prev, [key]: value };
            
            // Değişikliği anında hafızaya yaz
            try {
                localStorage.setItem(`${STORAGE_PREFIX}${activityId}`, JSON.stringify(newOptions));
            } catch (e) {
                logError("Ayarlar kaydedilemedi:", typeof e === 'object' && e !== null && !Array.isArray(e) ? e as Record<string, unknown> : undefined);
            }
            
            return newOptions;
        });
    }, [activityId]);

    // 3. Aktivite ID değiştiğinde state'i yenile (Sidebar'dan hızlı geçişler için)
    useEffect(() => {
        const loadSettings = () => {
            try {
                const savedItem = localStorage.getItem(`${STORAGE_PREFIX}${activityId}`);
                const defaultOptions = getDefaultOptionsForActivity(activityId);
                
                if (savedItem) {
                    const parsed = JSON.parse(savedItem);
                    setOptions(isPlainObject(parsed) ? mergeOptions(defaultOptions, parsed) : defaultOptions);
                } else {
                    setOptions(defaultOptions);
                }
            } catch  {
                setOptions(getDefaultOptionsForActivity(activityId));
            }
        };
        loadSettings();
    }, [activityId]);

    // 4. Toplu güncelleme (Örn: Hazır şablon yüklerken)
    const setAllOptions = useCallback((newOptions: GeneratorOptions) => {
        setOptions(newOptions);
        localStorage.setItem(`${STORAGE_PREFIX}${activityId}`, JSON.stringify(newOptions));
    }, [activityId]);

    return { options, updateOption, setAllOptions };
};
