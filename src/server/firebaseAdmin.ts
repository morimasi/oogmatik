/**
 * BDMIND - Firebase Admin (yalnızca sunucu)
 *
 * Sunucu tarafında Firebase ID token doğrulaması ve Firestore erişimi için
 * tek seferlik Admin SDK başlatma noktası. Kimlik bilgileri yoksa (yerel
 * geliştirme, test) `null` döner ve çağıran taraf istemci yoluna düşer.
 */

import { initializeApp, getApps, cert, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { logWarn } from '../utils/logger.js';
import type { UserRole } from '../types/user.js';

const KNOWN_ROLES: ReadonlySet<string> = new Set([
  'superadmin',
  'admin',
  'teacher',
  'student',
  'editor',
  'parent',
  'guest',
  'user',
]);

/**
 * Vercel'de private key sıklıkla tırnaklı veya tek satırda "\n" olarak yapıştırılır.
 */
export function normalizePrivateKey(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  const unquoted =
    (value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))
      ? value.slice(1, -1)
      : value;
  return unquoted.replace(/\\n/g, '\n');
}

let adminApp: App | null = null;
let adminInitAttempted = false;

function resolveAdminApp(): App | null {
  if (adminInitAttempted) return adminApp;
  adminInitAttempted = true;

  const projectId = (process.env.FIREBASE_ADMIN_PROJECT_ID ?? '').trim();
  const clientEmail = (process.env.FIREBASE_ADMIN_CLIENT_EMAIL ?? '').trim();
  const privateKey = normalizePrivateKey(process.env.FIREBASE_ADMIN_PRIVATE_KEY);
  const emulatorHost = (process.env.FIRESTORE_EMULATOR_HOST ?? '').trim();
  const emulatorProjectId = (
    projectId ||
    (process.env.GCLOUD_PROJECT ?? '').trim() ||
    (process.env.GOOGLE_CLOUD_PROJECT ?? '').trim()
  );

  // Emülatör modu: yerel testlerde kimlik bilgisi gerekmez.
  const useEmulator = !clientEmail && !privateKey && Boolean(emulatorHost && emulatorProjectId);

  if (!projectId && !useEmulator) {
    return null;
  }
  if (!useEmulator && (!clientEmail || !privateKey)) {
    return null;
  }

  try {
    if (getApps().length > 0) {
      adminApp = getApps()[0];
    } else if (useEmulator) {
      adminApp = initializeApp({ projectId: emulatorProjectId });
    } else {
      adminApp = initializeApp({
        credential: cert({ projectId, clientEmail, privateKey }),
      });
    }
  } catch (error: unknown) {
    adminApp = null;
    logWarn('Firebase Admin başlatılamadı; istemci yoluna düşülecek', {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  return adminApp;
}

export function getAdminAuth(): Auth | null {
  const app = resolveAdminApp();
  if (!app) return null;
  try {
    return getAuth(app);
  } catch (error: unknown) {
    logWarn('Firebase Admin Auth alınamadı', {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

export function getAdminDb(): Firestore | null {
  const app = resolveAdminApp();
  if (!app) return null;
  try {
    return getFirestore(app);
  } catch (error: unknown) {
    logWarn('Firebase Admin Firestore alınamadı', {
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

export type FirebaseTokenVerification =
  | { status: 'valid'; userId: string; role: UserRole }
  | { status: 'invalid' }
  | { status: 'unavailable' };

/**
 * Firebase ID token doğrular ve kullanıcının rolünü Firestore `users/{uid}` belgesinden okur.
 * Rol istemciden değil sunucudaki kullanıcı belgesinden türetilir.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<FirebaseTokenVerification> {
  const auth = getAdminAuth();
  const db = getAdminDb();
  if (!auth || !db) {
    return { status: 'unavailable' };
  }

  try {
    const decoded = await auth.verifyIdToken(idToken);
    const userSnap = await db.collection('users').doc(decoded.uid).get();
    const userData: Record<string, unknown> = userSnap.exists
      ? (userSnap.data() as Record<string, unknown>)
      : {};
    const claimRole = (decoded as unknown as Record<string, unknown>).role;
    const rawRole =
      typeof userData.role === 'string'
        ? userData.role
        : typeof claimRole === 'string'
          ? claimRole
          : 'user';
    const role: UserRole = KNOWN_ROLES.has(rawRole) ? (rawRole as UserRole) : 'user';
    return { status: 'valid', userId: decoded.uid, role };
  } catch {
    return { status: 'invalid' };
  }
}
