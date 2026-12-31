/**
 * BDMIND — Authentication Gate Middleware
 *
 * Mandatory authentication for protected routes.
 * Uses the shared verification pipeline (custom JWT + Firebase ID token)
 * and reads the user document only through the Admin SDK on the server.
 *
 * Usage:
 * - API routes: call authGate(req)
 * - Role checks: requireRole(...), requireAdmin(), requireTeacherOrAbove()
 */

import type { VercelRequest } from '@vercel/node';
import { extractUserInfo } from '../middleware/permissionValidator.js';
import { getAdminDb } from '../server/firebaseAdmin.js';
import { AppError, AuthenticationError } from './AppError.js';
import { logError, logInfo } from './logger.js';

/**
 * User info extracted from a verified token and the server-side user record
 */
export interface AuthenticatedUser {
  userId: string;
  role: string;
  email: string;
  name: string;
  status: 'active' | 'suspended' | 'inactive';
}

const asString = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;

/**
 * Authentication Gate
 * Validates the token, loads the user record via Admin SDK and checks the account status.
 */
export async function authGate(req: VercelRequest): Promise<AuthenticatedUser> {
  try {
    // 1. Verify custom JWT or Firebase ID token (production: no header fallback)
    const { userId, role } = await extractUserInfo(req);
    if (!userId || !role) {
      throw new AuthenticationError('Kimlik doğrulama gereklidir. Lütfen giriş yapınız.');
    }

    // 2. Load user record through Admin SDK
    const db = getAdminDb();
    let userData: Record<string, unknown> = {};

    if (db) {
      const userSnap = await db.collection('users').doc(userId).get();
      if (!userSnap.exists) {
        throw new AuthenticationError('Kullanıcı bulunamadı');
      }
      userData = (userSnap.data() ?? {}) as Record<string, unknown>;
    } else if (process.env.NODE_ENV === 'production') {
      throw new AuthenticationError('Kullanıcı doğrulama servisi kullanılamıyor');
    }

    // 3. Check user status
    const rawStatus = userData.status;
    const status: AuthenticatedUser['status'] =
      rawStatus === 'suspended' || rawStatus === 'inactive' ? rawStatus : 'active';

    if (status === 'suspended') {
      throw new AuthenticationError(
        'Hesabınız askıya alınmıştır. Lütfen yönetici ile iletişime geçin.'
      );
    }

    if (status === 'inactive') {
      throw new AuthenticationError('Hesabınız aktif değil. Lütfen giriş yapın.');
    }

    // 4. Return authenticated user (role comes from the verified token / server record)
    const user: AuthenticatedUser = {
      userId,
      role,
      email: asString(userData.email),
      name: asString(userData.name, 'Kullanıcı'),
      status,
    };

    logInfo('Authentication successful', {
      userId: user.userId,
      role: user.role,
      path: req.url,
      method: req.method,
      timestamp: new Date().toISOString(),
    });

    return user;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    logError(new AuthenticationError('Authentication gate error'));

    throw new AuthenticationError('Kimlik doğrulama başarısız oldu');
  }
}

/**
 * Optional authentication (doesn't fail if no token)
 * Returns null if not authenticated
 */
export async function optionalAuthGate(
  req: VercelRequest
): Promise<AuthenticatedUser | null> {
  try {
    return await authGate(req);
  } catch {
    return null;
  }
}

/**
 * Require specific role(s)
 */
export function requireRole(...allowedRoles: string[]) {
  return async (req: VercelRequest): Promise<AuthenticatedUser> => {
    const user = await authGate(req);

    if (!allowedRoles.includes(user.role)) {
      throw new AppError(
        `Bu işlem için ${allowedRoles.join(' veya ')} rolü gereklidir`,
        'INSUFFICIENT_ROLE'
      );
    }

    return user;
  };
}

/**
 * Require admin role (shorthand)
 */
export const requireAdmin = () => requireRole('admin', 'superadmin');

/**
 * Require teacher or above (shorthand)
 */
export const requireTeacherOrAbove = () =>
  requireRole('teacher', 'admin', 'superadmin');
