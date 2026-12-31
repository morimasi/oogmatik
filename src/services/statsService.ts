
import { db } from './firebaseClient.js';
import * as firestore from "firebase/firestore";
import { ActivityType, ActivityStats, Activity } from '../types.js';
import { ACTIVITIES } from '../constants.js';
import { authService } from './authService.js';
import { auth } from './firebaseClient.js';

import { logError, logWarn } from '../utils/logger.js';
const { collection, doc, setDoc, getDocs, updateDoc, increment, getDoc } = firestore;

export const statsService = {
    // Tüm istatistikleri çek
    getAllStats: async (): Promise<ActivityStats[]> => {
        try {
            const querySnapshot = await getDocs(collection(db, "activity_stats"));
            const stats: ActivityStats[] = [];

            querySnapshot.forEach((doc) => {
                const data = doc.data() as Record<string, unknown>;
                stats.push({
                    activityId: doc.id as ActivityType,
                    title: data.title as string,
                    generationCount: data.generationCount as number,
                    lastGenerated: data.lastGenerated as string,
                    avgCompletionTime: (data.avgCompletionTime as number) || 10
                });
            });
            return stats;
        } catch (e) {
            logError(e instanceof Error ? e : String(e));
            return [];
        }
    },

    // Kullanım sayısını artır (Otomatik)
    incrementUsage: async (activityId: ActivityType) => {
        try {
            const activity = ACTIVITIES.find(a => a.id === activityId);
            const title = activity ? activity.title : activityId;
            const statRef = doc(db, "activity_stats", activityId);

            const docSnap = await getDoc(statRef);

            if (docSnap.exists()) {
                await updateDoc(statRef, {
                    generationCount: increment(1),
                    lastGenerated: new Date().toISOString()
                });
            } else {
                await setDoc(statRef, {
                    title: title,
                    generationCount: 1,
                    lastGenerated: new Date().toISOString(),
                    avgCompletionTime: 10
                });
            }
        } catch (e) {
            logWarn("Stats increment warning:", typeof e === 'object' && e !== null && !Array.isArray(e) ? e as Record<string, unknown> : undefined);
        }
    },

    // En popüler etkinlikleri getir (Favoriler için)
    getTopActivities: async (limit: number = 10, forceDefaults: boolean = false): Promise<(Activity & { stats: ActivityStats })[]> => {
        let stats: ActivityStats[] = [];

        if (!forceDefaults) {
            stats = await statsService.getAllStats();
        }

        const sortedStats = stats.sort((a, b) => b.generationCount - a.generationCount).slice(0, limit);

        const result: (Activity & { stats: ActivityStats })[] = [];

        sortedStats.forEach(stat => {
            const activityDef = ACTIVITIES.find(a => a.id === stat.activityId);
            if (activityDef) {
                result.push({
                    ...activityDef,
                    stats: stat
                });
            }
        });

        // Eğer yeterli veri yoksa, varsayılanları ekle
        if (result.length < limit) {
            const defaults = [
                ActivityType.WORD_SEARCH,
                ActivityType.MATH_PUZZLE,
                ActivityType.STORY_COMPREHENSION,
                ActivityType.VISUAL_ODD_ONE_OUT,
                ActivityType.ODD_EVEN_SUDOKU,
                ActivityType.PUNCTUATION_MAZE,
                ActivityType.FIND_THE_DIFFERENCE,
                ActivityType.NUMBER_SEARCH,
                ActivityType.READING_FLOW,
                // Fix: Changed non-existent ActivityType.BASIC_OPERATIONS to ActivityType.REAL_LIFE_MATH_PROBLEMS
                ActivityType.REAL_LIFE_MATH_PROBLEMS
            ].filter(id => !result.find(r => r.id === id));

            defaults.forEach(defId => {
                const def = ACTIVITIES.find(a => a.id === defId);
                if (def && result.length < limit) {
                    result.push({
                        ...def,
                        stats: {
                            activityId: def.id,
                            title: def.title,
                            generationCount: 0,
                            lastGenerated: new Date().toISOString(),
                            avgCompletionTime: 10
                        }
                    });
                }
            });
        }

        return result;
    },

    // --- FAVORITES (LOCAL STORAGE & FIREBASE SYNC) ---
    getFavorites: (): ActivityType[] => {
        try {
            if (typeof window === 'undefined') return [];
            const raw = localStorage.getItem('user_favorites');
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? (parsed as ActivityType[]) : [];
        } catch { return []; }
    },

    syncFavorites: (remoteFavorites?: ActivityType[]): ActivityType[] => {
        try {
            const local = statsService.getFavorites();
            if (!remoteFavorites || !Array.isArray(remoteFavorites)) return local;
            const merged = Array.from(new Set([...local, ...remoteFavorites])) as ActivityType[];
            if (typeof window !== 'undefined') {
                localStorage.setItem('user_favorites', JSON.stringify(merged));
            }
            return merged;
        } catch {
            return statsService.getFavorites();
        }
    },

    toggleFavorite: (id: ActivityType): ActivityType[] => {
        try {
            const favs = statsService.getFavorites();
            const newFavs = favs.includes(id) ? favs.filter(f => f !== id) : [...favs, id];
            if (typeof window !== 'undefined') {
                localStorage.setItem('user_favorites', JSON.stringify(newFavs));
            }

            // Sync with Firebase if user is logged in (isolated so auth errors never break local favorites)
            try {
                const currentUser = auth?.currentUser;
                if (currentUser) {
                    authService.updateProfile(currentUser.uid, { favorites: newFavs }).catch(console.error);
                }
            } catch { /* ignore firebase sync error in offline/test env */ }

            return newFavs;
        } catch { return []; }
    },

    isFavorite: (id: ActivityType) => {
        return statsService.getFavorites().includes(id);
    }
};
