import { AppError } from '../utils/AppError';

import { auth, db } from './firebaseClient.js';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    updateProfile as updateAuthProfile,
    GoogleAuthProvider,
    getAuth,
} from "firebase/auth";
import type { UserCredential } from "firebase/auth";
import * as firestore from "firebase/firestore";
import { User, UserRole, UserStatus, AppTheme, UiSettings } from '../types.js';

import { logInfo, logError, logWarn } from '../utils/logger.js';
import { parseCustomThemes } from '../utils/themeCustomization';
import { activityLogService } from './activityLogService';
const { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, orderBy, limit, deleteDoc, increment, where } = firestore;

// SUPER ADMIN EMAIL - Ortam değişkeninden alınıyor (Güvenlik)
const SUPER_ADMIN_EMAIL = import.meta.env.VITE_SUPER_ADMIN_EMAIL || 'morimasi@gmail.com';

// Map Firestore doc to App User type
const mapDbUserToAppUser = (docData: Record<string, unknown>, uid: string, email: string): User => {
    const d = docData;
    const role = email === SUPER_ADMIN_EMAIL ? 'superadmin' : ((d.role as string) || 'teacher');

    return {
        id: uid,
        email: email,
        name: (d.name as string) || email?.split('@')[0] || 'Kullanıcı',
        role: role as UserRole,
        avatar: (d.avatar as string) || `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`,
        createdAt: (d.createdAt as string) || new Date().toISOString(),
        lastLogin: (d.lastLogin as string) || new Date().toISOString(),
        worksheetCount: (d.worksheetCount as number) || 0,
        status: ((d.status as string) || 'active') as UserStatus,
        subscriptionPlan: ((d.subscriptionPlan as string) || 'free') as 'free' | 'pro',
        favorites: (d.favorites as string[]) || [],
        materialFavorites: (d.materialFavorites as string[]) || [],
        lastActiveActivity: d.lastActiveActivity as { id: string; title: string; date: string } | undefined,
        profession: (d.profession as string) || '',
        institution: (d.institution as string) || '',
        phone: (d.phone as string) || '',
        bio: (d.bio as string) || '',
        theme: (d.theme as AppTheme) || undefined,
        uiSettings: (d.uiSettings as UiSettings) || undefined,
        customThemes: d.customThemes ? parseCustomThemes(d.customThemes) : undefined,
    };
};

export const authService = {
    login: async (email: string, pass: string): Promise<User> => {
        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, pass);
            const user = userCredential.user;

            // Firestore'dan profil verisini çek
            const userDocRef = doc(db, "users", user.uid);
            const userDocSnap = await getDoc(userDocRef);

            const userData = userDocSnap.exists() ? userDocSnap.data() : {};

            // Son giriş tarihini güncelle
            await setDoc(userDocRef, {
                lastLogin: new Date().toISOString(),
                email: user.email // Ensure email is synced
            }, { merge: true });

            const mappedUser = mapDbUserToAppUser(userData, user.uid, user.email!);

            if (mappedUser.status === 'suspended') {
                await signOut(auth);
                throw new AppError('Hesabınız askıya alınmıştır. Lütfen yönetici ile iletişime geçin.', 'INTERNAL_ERROR', 500);
            }

            activityLogService.logActivity(user.uid, 'login', 'Giriş Yapıldı', `E-posta: ${email}`);
            return mappedUser;
        } catch (error: unknown) {
            const errMsg = error instanceof Error ? error.message : String(error);
            const errCode = error && typeof error === 'object' && 'code' in error ? String((error as { code: string }).code) : undefined;
            logError("Login error details:", {
                code: errCode,
                message: errMsg,
                email: email
            });

            if (errCode === 'auth/operation-not-allowed') {
                throw new AppError("Sistem Hatası: Email/Şifre girişi Firebase Console üzerinden etkinleştirilmemiş. Lütfen 'Authentication > Sign-in method' altından aktif edin.", 'INTERNAL_ERROR', 500);
            }
            if (errCode === 'auth/invalid-credential' || errCode === 'auth/user-not-found' || errCode === 'auth/wrong-password') {
                throw new AppError("Giriş yapılamadı: E-posta adresi veya şifre hatalı.", 'INTERNAL_ERROR', 500);
            }
            throw new AppError(`Giriş hatası: ${errMsg}`, 'INTERNAL_ERROR', 500);
        }
    },

    _handleGoogleUser: async (user: UserCredential['user']): Promise<void> => {
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (!userDocSnap.exists()) {
            const newUserProfile = {
                name: user.displayName || 'Google Kullanıcısı',
                email: user.email,
                role: user.email === SUPER_ADMIN_EMAIL ? 'superadmin' : 'teacher',
                createdAt: new Date().toISOString(),
                lastLogin: new Date().toISOString(),
                avatar: user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`,
                status: user.email === SUPER_ADMIN_EMAIL ? 'active' : 'pending',
                subscriptionPlan: 'free',
                worksheetCount: 0,
                favorites: [],
                profession: '',
                institution: '',
                phone: '',
                bio: ''
            };
            await setDoc(userDocRef, newUserProfile);
            activityLogService.logActivity(user.uid, 'login', 'İlk Giriş (Google)', `E-posta: ${user.email}`);
        } else {
            await updateDoc(userDocRef, { lastLogin: new Date().toISOString() });
            activityLogService.logActivity(user.uid, 'login', 'Giriş Yapıldı (Google)', `E-posta: ${user.email}`);
        }
    },

    loginWithGoogle: async (): Promise<void> => {
        try {
            const provider = new GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });

            const { signInWithPopup, signInWithRedirect } = await import("firebase/auth");

            try {
                // Öncellikle Popup dene
                const result = await signInWithPopup(auth, provider);
                if (result?.user) {
                    await authService._handleGoogleUser(result.user);
                }
            } catch (popupErr: unknown) {
                const errCode = popupErr && typeof popupErr === 'object' && 'code' in popupErr ? String((popupErr as { code: string }).code) : undefined;
                const errMsg = popupErr instanceof Error ? popupErr.message : String(popupErr);

                // COOP / Popup blocked / Closed by user durumlarında Redirect ile fallback yap
                if (
                    errCode === 'auth/popup-blocked' ||
                    errCode === 'auth/popup-closed-by-user' ||
                    errCode === 'auth/cancelled-popup-request' ||
                    errMsg.includes('Cross-Origin-Opener-Policy') ||
                    errMsg.includes('Database is closing/hidden')
                ) {
                    logWarn("Popup engellendi veya kapatıldı, Redirect yöntemi deneniyor...", { errCode, errMsg });
                    await signInWithRedirect(auth, provider);
                    return;
                }
                throw popupErr;
            }
        } catch (error: unknown) {
            const errMsg = error instanceof Error ? error.message : String(error);
            const errCode = error && typeof error === 'object' && 'code' in error ? String((error as { code: string }).code) : undefined;
            logError(error instanceof Error ? error : String(error), { context: "Google login error", code: errCode, message: errMsg });

            if (errCode === 'auth/popup-closed-by-user' || errCode === 'auth/cancelled') {
                throw new AppError("Giriş işlemi iptal edildi.", 'CANCELLED', 400);
            }

            throw new AppError(`Google ile giriş yapılamadı: ${errMsg}`, 'INTERNAL_ERROR', 500);
        }
    },
    handleRedirectResult: async (): Promise<User | null> => {
        try {
            const { getRedirectResult } = await import("firebase/auth");
            const result = await getRedirectResult(auth);

            if (!result) {
                logInfo("Yönlendirme sonucu bulunamadı.");
                return null;
            }

            logInfo(`Redirect result found for user: ${result.user.email || 'unknown'}`);
            const user = result.user;
            const userDocRef = doc(db, "users", user.uid);
            const userDocSnap = await getDoc(userDocRef);

            if (!userDocSnap.exists()) {
                const newUserProfile = {
                    name: user.displayName || 'Google Kullanıcısı',
                    email: user.email,
                    role: user.email === SUPER_ADMIN_EMAIL ? 'superadmin' : 'teacher',
                    createdAt: new Date().toISOString(),
                    lastLogin: new Date().toISOString(),
                    avatar: user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`,
                    status: user.email === SUPER_ADMIN_EMAIL ? 'active' : 'pending',
                    subscriptionPlan: 'free',
                    worksheetCount: 0,
                    favorites: [],
                    profession: '',
                    institution: '',
                    phone: '',
                    bio: ''
                };
                await setDoc(userDocRef, newUserProfile);
                return mapDbUserToAppUser(newUserProfile, user.uid, user.email!);
            } else {
                await updateDoc(userDocRef, {
                    lastLogin: new Date().toISOString()
                });
                return mapDbUserToAppUser(userDocSnap.data(), user.uid, user.email!);
            }
        } catch (error: unknown) {
            logError(error instanceof Error ? error : String(error), { context: "Handle redirect result error" });
            return null;
        }
    },

    register: async (email: string, pass: string, name: string): Promise<User> => {
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
            const user = userCredential.user;

            // Firebase Auth profilini güncelle (isim)
            await updateAuthProfile(user, { displayName: name });

            // Firestore'da kullanıcı dokümanı oluştur
            // Default role is always 'user' (except superadmin email)
            const newUserProfile = {
                name: name,
                email: email,
                role: email === SUPER_ADMIN_EMAIL ? 'superadmin' : 'teacher',
                createdAt: new Date().toISOString(),
                lastLogin: new Date().toISOString(),
                avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`,
                status: email === SUPER_ADMIN_EMAIL ? 'active' : 'pending',
                subscriptionPlan: 'free',
                worksheetCount: 0,
                favorites: [],
                profession: '',
                institution: '',
                phone: '',
                bio: ''
            };

            await setDoc(doc(db, "users", user.uid), newUserProfile);

            activityLogService.logActivity(user.uid, 'login', 'Kayıt Olundu', `E-posta: ${email}`);
            return mapDbUserToAppUser(newUserProfile, user.uid, email);
        } catch (error: unknown) {
            const errMsg = error instanceof Error ? error.message : String(error);
            const errCode = error && typeof error === 'object' && 'code' in error ? String((error as { code: string }).code) : undefined;
            logError(error instanceof Error ? error : String(error), { context: "Register error" });
            if (errCode === 'auth/email-already-in-use') throw new AppError("Bu e-posta adresi zaten kayıtlı.", 'INTERNAL_ERROR', 500);
            throw new AppError("Kayıt hatası: " + errMsg, 'INTERNAL_ERROR', 500);
        }
    },

    logout: async () => {
        await signOut(auth);
    },

    getCurrentUser: async (): Promise<User | null> => {
        const currentUser = auth.currentUser;
        if (!currentUser) return null;

        try {
            const userDocRef = doc(db, "users", currentUser.uid);
            const userDocSnap = await getDoc(userDocRef);

            if (userDocSnap.exists()) {
                return mapDbUserToAppUser(userDocSnap.data(), currentUser.uid, currentUser.email!);
            } else {
                // Doküman yoksa (manuel silindiyse veya hata olduysa) auth bilgisinden dön
                return {
                    id: currentUser.uid,
                    email: currentUser.email!,
                    name: currentUser.displayName || currentUser.email!.split('@')[0],
                    role: 'teacher', // Default safe fallback
                    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.email}`,
                    createdAt: new Date().toISOString(),
                    lastLogin: new Date().toISOString(),
                    worksheetCount: 0,
                    status: 'active',
                    subscriptionPlan: 'free',
                    favorites: [],
                    profession: '',
                    institution: '',
                    phone: '',
                    bio: ''
                };
            }
        } catch (error: unknown) {
            logError("Get current user error:", { detail: String(error) });
            return null;
        }
    },

    subscribeToCurrentUser: (
        uid: string,
        email: string,
        callback: (user: User | null) => void,
        onError?: (error: unknown) => void
    ): (() => void) => {
        const userDocRef = doc(db, "users", uid);

        return firestore.onSnapshot(userDocRef, (docSnap: firestore.DocumentSnapshot<firestore.DocumentData>) => {
            if (docSnap.exists()) {
                const userObj = mapDbUserToAppUser(docSnap.data(), uid, email);
                callback(userObj);
            } else {
                callback(null);
            }
        }, (error: unknown) => {
            logError("User subscription error:", { detail: String(error) });
            if (onError) {
                onError(error);
            }
        });
    },

    updateProfile: async (userId: string, updates: Partial<User>): Promise<User> => {
        const userDocRef = doc(db, "users", userId);

        const dbUpdates: Partial<User> = {};
        if (updates.name) dbUpdates.name = updates.name;
        if (updates.avatar) dbUpdates.avatar = updates.avatar;
        if (updates.worksheetCount !== undefined) dbUpdates.worksheetCount = updates.worksheetCount;
        if (updates.favorites) dbUpdates.favorites = updates.favorites;
        if (updates.materialFavorites !== undefined) dbUpdates.materialFavorites = updates.materialFavorites;
        if (updates.profession !== undefined) dbUpdates.profession = updates.profession;
        if (updates.institution !== undefined) dbUpdates.institution = updates.institution;
        if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
        if (updates.bio !== undefined) dbUpdates.bio = updates.bio;
        if (updates.subscriptionPlan) dbUpdates.subscriptionPlan = updates.subscriptionPlan;
        if (updates.theme !== undefined) dbUpdates.theme = updates.theme;
        if (updates.uiSettings !== undefined) dbUpdates.uiSettings = updates.uiSettings;
        if (updates.customThemes !== undefined) dbUpdates.customThemes = updates.customThemes;

        await updateDoc(userDocRef, dbUpdates as Record<string, unknown>);

        const updatedSnap = await getDoc(userDocRef);
        const data = updatedSnap.data() as Record<string, unknown>;
        return mapDbUserToAppUser(data, userId, auth.currentUser?.email || '');
    },

    recordActivityGeneration: async (userId: string, activityId: string, activityTitle: string): Promise<void> => {
        try {
            const userDocRef = doc(db, "users", userId);
            await updateDoc(userDocRef, {
                worksheetCount: increment(1),
                lastActiveActivity: {
                    id: activityId,
                    title: activityTitle,
                    date: new Date().toISOString()
                }
            });
        } catch (e: unknown) {
            logError(e instanceof Error ? e : String(e), { context: "Failed to record activity generation for user" });
        }
    },

    updatePassword: async (newPassword: string): Promise<void> => {
        const user = auth.currentUser;
        if (user) {
            const { updatePassword } = await import("firebase/auth");
            await updatePassword(user, newPassword);
        } else {
            throw new AppError("Kullanıcı oturumu bulunamadı.", 'INTERNAL_ERROR', 500);
        }
    },

    getContacts: async (currentUserId: string): Promise<User[]> => {
        try {
            // Güvenlik Önlemi: Tüm veritabanını çekmek yerine limitli sorgu (FAZ 2)
            // İdeal Senaryo: Yalnızca "onaylı bağlantılar" veya "aynı kurumdaki kullanıcılar"
            const q = query(collection(db, "users"), limit(50));
            const querySnapshot = await getDocs(q);
            const users: User[] = [];
            querySnapshot.forEach((doc) => {
                if (doc.id !== currentUserId) {
                    const data = doc.data() as Record<string, unknown>;
                    // Askıya alınmış veya admin olmayanları gizle (opsiyonel mantık)
                    if (data.status !== 'suspended') {
                        users.push(mapDbUserToAppUser(data, doc.id, data.email as string));
                    }
                }
            });
            return users;
        } catch (error: unknown) {
            logError(error instanceof Error ? error : String(error), { context: "Get contacts error" });
            return [];
        }
    },

    getMultipleUsers: async (userIds: string[]): Promise<User[]> => {
        if (!userIds || userIds.length === 0) return [];
        try {
            // Firestore 'in' operasyonu max 10-30 öğe alabilir. (Genelde 10 veya 30'dur)
            // Biz batch olarak yapalım.
            const batches = [];
            const results: User[] = [];

            for (let i = 0; i < userIds.length; i += 10) {
                const batchIds = userIds.slice(i, i + 10);
                const q = query(collection(db, "users"), firestore.where(firestore.documentId(), "in", batchIds));
                batches.push(getDocs(q));
            }

            const snapshots = await Promise.all(batches);
            snapshots.forEach((snapshot: firestore.QuerySnapshot<firestore.DocumentData>) => {
                snapshot.forEach((doc: firestore.QueryDocumentSnapshot<firestore.DocumentData>) => {
                    const data = doc.data();
                    results.push(mapDbUserToAppUser(data, doc.id, data.email as string));
                });
            });

            return results;
        } catch (error: unknown) {
            logError(error instanceof Error ? error : String(error), { context: "Get multiple users error" });
            return [];
        }
    },

    getAllUsers: async (_page: number, _pageSize: number): Promise<{ users: User[], count: number | null }> => {
        try {
            // In a real app, pagination would use startAfter/limit.
            // For this scale, fetching top 100 is acceptable.
            const q = query(collection(db, "users"), orderBy("createdAt", "desc"), limit(100));
            const querySnapshot = await getDocs(q);
            const users: User[] = [];
            querySnapshot.forEach((doc: firestore.QueryDocumentSnapshot<firestore.DocumentData>) => {
                const data = doc.data() as Record<string, unknown>;
                users.push(mapDbUserToAppUser(data, doc.id, data.email as string));
            });
            return { users: users, count: users.length };
        } catch (error: unknown) {
            logError(error instanceof Error ? error : String(error), { context: "Get all users error" });
            return { users: [], count: 0 };
        }
    },

    // --- ADMIN ACTIONS ---

    deleteUser: async (userId: string, isSelfDelete: boolean = true): Promise<void> => {
        if (!isSelfDelete) {
            throw new AppError('Başka bir hesabı silmek için yönetici destekli işlem gerekir.', 'ACCOUNT_DELETION_NOT_SUPPORTED', 403);
        }

        const currentUser = getAuth().currentUser;
        if (!currentUser || currentUser.uid !== userId) {
            throw new AppError('Yalnızca açık olan hesabı silebilirsiniz.', 'ACCOUNT_DELETION_FORBIDDEN', 403);
        }

        let profileDataDeleted = false;
        try {
            const [ownedStudents, assignedStudents] = await Promise.all([
                getDocs(query(collection(db, 'students'), where('teacherId', '==', userId))),
                getDocs(query(collection(db, 'students'), where('assignedTeachers', 'array-contains', userId))),
            ]);
            if (ownedStudents.size > 0 || assignedStudents.size > 0) {
                throw new AppError(
                    'Hesabınız öğrenci kayıtlarına bağlı. Hesabı silmeden önce bu öğrencileri başka bir öğretmene devredin.',
                    'ACCOUNT_STUDENT_TRANSFER_REQUIRED',
                    409
                );
            }

            const ownedCollections = [
                'saved_worksheets',
                'saved_assessments',
                'saved_curriculums',
                'saved_screenings',
                'workbooks',
                'workbook_pages',
                'workbook_versions',
            ];
            for (const collectionName of ownedCollections) {
                const ownedRecords = await getDocs(
                    query(collection(db, collectionName), where('userId', '==', userId))
                );
                await Promise.all(ownedRecords.docs.map(record => deleteDoc(record.ref)));
            }

            const [ownedShares, receivedShares] = await Promise.all([
                getDocs(query(collection(db, 'shared_profile_content'), where('ownerId', '==', userId))),
                getDocs(query(collection(db, 'shared_profile_content'), where('recipientId', '==', userId))),
            ]);
            const shareRefs = new Map<string, firestore.DocumentReference>();
            for (const share of [...ownedShares.docs, ...receivedShares.docs]) {
                shareRefs.set(share.id, share.ref);
            }
            await Promise.all([...shareRefs.values()].map(shareRef => deleteDoc(shareRef)));

            for (const scope of ['overview', 'analysis', 'reports']) {
                await deleteDoc(doc(db, 'users', userId, 'profile_notes', scope));
            }

            await deleteDoc(doc(db, 'users', userId));
            profileDataDeleted = true;
            await currentUser.delete();
        } catch (error: unknown) {
            if (error instanceof AppError) throw error;

            const errorCode = typeof error === 'object' && error !== null && 'code' in error
                && typeof error.code === 'string'
                ? error.code
                : '';
            const requiresRecentLogin = errorCode === 'auth/requires-recent-login';
            const userMessage = requiresRecentLogin
                ? 'Güvenlik nedeniyle yeniden giriş yapmanız gerekiyor. Yeniden giriş yaptıktan sonra hesap silme işlemini tekrar deneyin.'
                : profileDataDeleted
                    ? 'Hesap verileri silindi ancak giriş hesabı kapatılamadı. Yeniden giriş yapıp silme işlemini tekrar deneyin.'
                    : 'Hesap silme tamamlanamadı. İşlem güvenli şekilde durduruldu; tekrar deneyebilirsiniz.';
            logError(error instanceof Error ? error : String(error), { context: 'authService.deleteUser' });
            throw new AppError(userMessage, 'ACCOUNT_DELETION_FAILED', 500, { stage: profileDataDeleted ? 'auth' : 'data' }, true);
        }
    },

    toggleUserStatus: async (userId: string, currentStatus: string): Promise<void> => {
        const newStatus: UserStatus = currentStatus === 'active' ? 'suspended' : 'active';
        await updateDoc(doc(db, "users", userId), { status: newStatus });
    },

    updateUserRole: async (userId: string, newRole: UserRole): Promise<void> => {
        await updateDoc(doc(db, "users", userId), { role: newRole });
    }
};
