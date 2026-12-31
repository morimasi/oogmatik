import { AppError } from '../utils/AppError';

import { db } from './firebaseClient.js';
import * as firestore from "firebase/firestore";
import { DynamicActivity, PromptTemplate, PromptSnippet, StaticContentItem, ActivityDraft, PromptVersion } from '../types/admin.js';
import { User, UserRole, UserStatus } from '../types/core.js';
import { generateWithSchema } from './geminiClient.js';

import { logError } from '../utils/logger.js';
const { collection, doc, getDocs, setDoc, updateDoc, deleteDoc, getDoc, query, where } = firestore;

export const adminService = {
    // Tüm dinamik aktiviteleri getir
    getAllActivities: async (): Promise<DynamicActivity[]> => {
        try {
            const snapshot = await getDocs(collection(db, "config_activities"));
            return snapshot.docs
                .map((d) => {
                    const data = d.data();
                    if (!data) return null;
                    return { ...data, id: d.id } as DynamicActivity;
                })
                .filter((a): a is DynamicActivity => !!a && !!a.id);
        } catch (e) {
            logError(e instanceof Error ? e : String(e), { source: 'adminService' });
            return [];
        }
    },

    // --- ACTIVITY MANAGEMENT ---
    saveActivity: async (activity: DynamicActivity) => {
        const docRef = doc(db, "config_activities", activity.id);
        await setDoc(docRef, {
            ...activity,
            updatedAt: new Date().toISOString()
        }, { merge: true });
    },

    updateActivity: async (id: string, updates: Partial<DynamicActivity>) => {
        const docRef = doc(db, "config_activities", id);
        await updateDoc(docRef, {
            ...updates,
            updatedAt: new Date().toISOString()
        });
    },

    saveActivitiesBulk: async (activities: DynamicActivity[]) => {
        const batch = firestore.writeBatch(db);
        activities.forEach(act => {
            const ref = doc(db, "config_activities", act.id);
            batch.set(ref, { ...act, updatedAt: new Date().toISOString() }, { merge: true });
        });
        await batch.commit();
    },

    deleteActivitiesBulk: async (ids: string[]) => {
        const batch = firestore.writeBatch(db);
        ids.forEach(id => {
            const ref = doc(db, "config_activities", id);
            batch.delete(ref);
        });
        await batch.commit();
    },

    // --- PROMPT MANAGEMENT ---
    getAllPrompts: async (): Promise<PromptTemplate[]> => {
        const snapshot = await getDocs(collection(db, "config_prompts"));
        return snapshot.docs
            .map((d) => {
                const data = d.data();
                if (!data) return null;
                return { ...data, id: d.id } as PromptTemplate;
            })
            .filter((p): p is PromptTemplate => !!p && !!p.id);
    },

    getPromptTemplate: async (id: string): Promise<PromptTemplate | null> => {
        const snap = await getDoc(doc(db, "config_prompts", id));
        return snap.exists() ? snap.data() as PromptTemplate : null;
    },

    getInitialPromptForActivity: (id: string) => {
        return `[GÖREV: ${id}]\nSen bir özel eğitim uzmanısın. Disleksi dostu içerik üret.\n\n[MİMARİ DNA]:\n{{blueprint}}`;
    },

    savePrompt: async (prompt: PromptTemplate, note: string): Promise<PromptTemplate> => {
        const newVersion = (prompt.version || 0) + 1;
        const historyItem: PromptVersion = {
            version: newVersion,
            updatedAt: new Date().toISOString(),
            template: prompt.template,
            systemInstruction: prompt.systemInstruction,
            changeLog: note
        };
        const updated: PromptTemplate = {
            ...prompt,
            version: newVersion,
            updatedAt: new Date().toISOString(),
            history: [...(prompt.history || []), historyItem]
        };
        await setDoc(doc(db, "config_prompts", prompt.id), updated);
        return updated;
    },

    testPrompt: async (prompt: PromptTemplate, vars: Record<string, string>) => {
        let appliedTemplate = prompt.template;
        Object.entries(vars).forEach(([k, v]) => {
            appliedTemplate = appliedTemplate.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), v);
        });

        // Fix: Removed the third argument 'gemini-3-flash-preview' as generateWithSchema only expects two arguments
        return await generateWithSchema(appliedTemplate, { type: 'OBJECT' });
    },

    /**
     * BDMIND - STRESS TEST RUNNER (v3 Premium)
     * Bir promptu çoklu kez çalıştırarak kararlılığını ölçer.
     */
    stressTestPrompt: async (prompt: PromptTemplate, vars: Record<string, string>, count: number = 5) => {
        const results = [];
        let successCount = 0;

        for (let i = 0; i < count; i++) {
            try {
                const res = await adminService.testPrompt(prompt, vars);
                results.push({ success: true, data: res });
                successCount++;
            } catch (e: unknown) {
                results.push({ success: false, error: e instanceof Error ? e.message : String(e) });
            }
        }

        return {
            totalTests: count,
            successCount,
            stabilityScore: (successCount / count) * 100,
            results,
        };
    },


    // --- SNIPPETS ---
    getAllSnippets: async (): Promise<PromptSnippet[]> => {
        const snapshot = await getDocs(collection(db, "config_snippets"));
        return snapshot.docs.map((d) => ({ ...d.data(), id: d.id } as PromptSnippet));
    },

    saveSnippet: async (snippet: PromptSnippet) => {
        const payload = { ...snippet, updatedAt: new Date().toISOString() };
        await setDoc(doc(db, "config_snippets", snippet.id), payload, { merge: true });
    },

    // --- STATIC CONTENT (CMS) ---
    getAllStaticContent: async (): Promise<StaticContentItem[]> => {
        const snapshot = await getDocs(collection(db, "config_static_content"));
        return snapshot.docs
            .map((d) => {
                const data = d.data();
                if (!data) return null;
                return { ...data, id: d.id } as StaticContentItem;
            })
            .filter((i): i is StaticContentItem => !!i && !!i.id);
    },

    saveStaticContent: async (item: StaticContentItem, note?: string) => {
        if (!item || !item.id) throw new AppError("Geçersiz veri.", 'INTERNAL_ERROR', 500);
        const oldDoc = await getDoc(doc(db, "config_static_content", item.id));
        const history = item.history || [];

        if (oldDoc.exists()) {
            const oldData = oldDoc.data() as StaticContentItem;
            history.unshift({
                data: oldData.data,
                updatedAt: oldData.updatedAt,
                note: note || 'Otomatik yedekleme'
            });
        }

        await setDoc(doc(db, "config_static_content", item.id), {
            ...item,
            history: history.slice(0, 10), // Son 10 sürümü sakla
            updatedAt: new Date().toISOString()
        });
    },

    // --- ADMIN METRICS ---
    // Tüm değerler gerçek Firestore kayıtlarından hesaplanır; tahmini değer döndürülmez.
    getAdminMetrics: async () => {
        try {
            const [usersSnap, worksheetsSnap] = await Promise.all([
                getDocs(collection(db, "users")),
                getDocs(collection(db, "saved_worksheets")).catch(() => null),
            ]);
            const totalUsers = usersSnap.size;
            let activeUsers = 0;
            let totalWorksheets = 0;

            usersSnap.forEach((docSnap) => {
                const data = docSnap.data();
                if (data.status === 'active') activeUsers++;
                if (typeof data.worksheetCount === 'number') totalWorksheets += data.worksheetCount;
            });

            const now = new Date();
            const todayKey = now.toISOString().slice(0, 10);
            const weekStart = now.getTime() - 6 * 86400000;
            let exportsToday = 0;
            let exportsThisWeek = 0;

            worksheetsSnap?.forEach((docSnap) => {
                const createdAt = docSnap.data().createdAt;
                if (typeof createdAt !== 'string') return;
                const parsed = Date.parse(createdAt);
                if (Number.isNaN(parsed)) return;
                if (createdAt.slice(0, 10) === todayKey) exportsToday++;
                if (parsed >= weekStart) exportsThisWeek++;
            });

            return {
                totalUsers,
                activeUsers,
                totalWorksheets,
                exportsToday,
                exportsThisWeek,
            };
        } catch (error) {
            logError(error instanceof Error ? error : String(error));
            return null;
        }
    },

    // --- USER MANAGEMENT ---
    getAllUsers: async (): Promise<User[]> => {
        try {
            const snapshot = await getDocs(collection(db, "users"));
            return snapshot.docs
                .map((d) => {
                    const data = d.data();
                    if (!data) return null;
                    return { ...data, id: d.id } as User;
                })
                .filter((u): u is User => !!u && !!u.id);
        } catch (error) {
            logError(error instanceof Error ? error : String(error));
            return [];
        }
    },

    updateUserRole: async (userId: string, newRole: UserRole) => {
        if (!userId) return;
        await updateDoc(doc(db, "users", userId), { role: newRole });
    },

    updateUserStatus: async (userId: string, newStatus: UserStatus | 'archived' | 'deleted') => {
        if (!userId) return;
        await updateDoc(doc(db, "users", userId), { status: newStatus });
    },

    deleteUser: async (userId: string) => {
        if (!userId) return;
        await deleteDoc(doc(db, "users", userId));

        const studentsSnap = await getDocs(
            query(collection(db, 'students'), where('teacherId', '==', userId))
        );
        const deletePromises = studentsSnap.docs.map(d => deleteDoc(d.ref));
        await Promise.all(deletePromises);

        // TODO: Cloud Function ile admin.auth().deleteUser(userId) çağrılmalı
    },

    // --- DRAFTS (OCR) ---
    getAllDrafts: async (): Promise<ActivityDraft[]> => {
        const snapshot = await getDocs(collection(db, "activity_drafts"));
        return snapshot.docs
            .map((d) => {
                const data = d.data();
                if (!data) return null;
                return { ...data, id: d.id } as ActivityDraft;
            })
            .filter((d): d is ActivityDraft => !!d && !!d.id);
    },

    publishDraft: async (draft: ActivityDraft, config: Partial<DynamicActivity>) => {
        await adminService.saveActivity({
            id: draft.id,
            ...config,
            isActive: true,
            isPremium: false,
            updatedAt: new Date().toISOString(),
            order: 999,
            engineConfig: {
                mode: 'ai_only',
                parameters: { allowDifficulty: true, allowDistraction: true, allowFontSize: true }
            }
        } as DynamicActivity);
        await deleteDoc(doc(db, "activity_drafts", draft.id));
    },

    refineActivityDraft: async (rawContent: string): Promise<Partial<DynamicActivity>> => {
        const prompt = `
            [GÖREV]
            Aşağıdaki ham OCR metnini analiz et ve bu metinden bir "Disleksi Dostu Aktivite" taslağı oluştur.
            
            [HAM METİN]
            ${rawContent}
            
            [ÇIKTI FORMATI - JSON]
            {
                "title": "Aktivite Başlığı",
                "description": "Pedagojik hedef ve uygulama açıklaması",
                "category": "visual-perception | phonological | working-memory | executive-function | math-logic",
                "targetSkills": ["beceri1", "beceri2"],
                "learningObjectives": ["hedef1", "hedef2"],
                "themeColor": "#HEX_COLOR",
                "icon": "font-awesome-icon-name",
                "pedagogicalNote": "Öğretmen için pedagojik not"
            }
        `;

        const result = await generateWithSchema(prompt, {
            type: 'OBJECT',
            properties: {
                title: { type: 'STRING' },
                description: { type: 'STRING' },
                category: { type: 'STRING' },
                targetSkills: { type: 'ARRAY', items: { type: 'STRING' } },
                learningObjectives: { type: 'ARRAY', items: { type: 'STRING' } },
                themeColor: { type: 'STRING' },
                icon: { type: 'STRING' },
                pedagogicalNote: { type: 'STRING' }
            },
            required: ["title", "description", "category"]
        });

        return result as Partial<DynamicActivity>;
    },

    deleteDraft: async (id: string) => {
        await deleteDoc(doc(db, "activity_drafts", id));
    },

    // Yeni aktiviteyi doğrudan sisteme yayınla (CreativeStudio → ActivityPublisher)
    publishNewActivity: async (activity: DynamicActivity) => {
        await adminService.saveActivity(activity);
    }
};
