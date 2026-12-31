/**
 * BDMIND - Permission Validation Middleware
 * Enforce permissions before operations
 *
 * Kimlik doğrulama yolu:
 * 1. Özel JWT (HS256, `JWTService`) — eski imzalama yolu.
 * 2. Firebase ID token (RS256) — istemcinin gönderdiği birincil token; Admin SDK doğrular.
 * 3. Yalnızca development/test: x-user-id / x-user-role başlık yedeği.
 * Production'da başlık yedeği kapalıdır.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { AppError, AuthenticationError, AuthorizationError } from '../utils/AppError.js';
import { UserRole } from '../types/user.js';
import type { PermissionModule, PermissionAction } from '../types/rbac-advanced.js';
import type { UserTier } from '../services/rateLimiter.js';
import { rbacService } from '../services/rbacService.js';
import { logError } from '../utils/errorHandler.js';
import { JWTService } from '../services/jwtService.js';
import { verifyFirebaseIdToken } from '../server/firebaseAdmin.js';

const isProduction = (): boolean =>
    typeof process !== 'undefined' && process.env.NODE_ENV === 'production';

/**
 * Firebase ID token'ları RS256 + `kid` başlığı taşır. İmzası doğrulanamayan bir
 * özel JWT/çöp token'ı "Admin yok" diye yorumlayıp development yedeğine düşmemek için
 * token şekli kontrol edilir.
 */
const looksLikeFirebaseIdToken = (token: string): boolean => {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    try {
        const base64 = parts[0].replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
        const header = JSON.parse(atob(padded)) as { alg?: unknown; kid?: unknown };
        return header.alg === 'RS256' && typeof header.kid === 'string';
    } catch {
        return false;
    }
};

/**
 * Extract user info from request headers or verified token
 */
export const extractUserInfo = async (req: VercelRequest): Promise<{
    userId: string | null;
    role: UserRole | null;
}> => {
    try {
        const headerUserId = req.headers['x-user-id'] as string | undefined;
        const headerRole = req.headers['x-user-role'] as UserRole | undefined;

        const authHeader = req.headers.authorization as string | undefined;
        if (authHeader?.startsWith('Bearer ')) {
            const token = authHeader.substring(7);

            // 1) Özel JWT (HS256)
            try {
                const decoded = JWTService.verifyToken(token);
                if (decoded && decoded.userId && decoded.role) {
                    return {
                        userId: decoded.userId,
                        role: decoded.role as UserRole,
                    };
                }
            } catch (err) {
                logError(new AuthenticationError('Geçersiz veya süresi dolmuş token'), {
                    context: 'extractUserInfo.verify',
                    error: err,
                });
            }

            // 2) Firebase ID token (RS256) — yalnızca Admin SDK ile doğrulanır
            if (!looksLikeFirebaseIdToken(token)) {
                return { userId: null, role: null };
            }

            const firebaseResult = await verifyFirebaseIdToken(token);
            if (firebaseResult.status === 'valid') {
                return { userId: firebaseResult.userId, role: firebaseResult.role };
            }
            if (firebaseResult.status === 'invalid') {
                logError(new AuthenticationError('Geçersiz veya süresi dolmuş token'), {
                    context: 'extractUserInfo.firebaseVerify',
                });
                return { userId: null, role: null };
            }

            // Admin yapılandırılmamış: production'da kesin ret, dev'de başlık yedeği
            if (isProduction()) {
                return { userId: null, role: null };
            }
        }

        // Production modunda header fallback engellenir, sadece doğrulanmış token kabul edilir
        if (isProduction()) {
            return { userId: null, role: null };
        }

        // Development/test fallback
        return {
            userId: headerUserId || null,
            role: headerRole || null,
        };
    } catch (error) {
        logError(
            new AuthenticationError('Kullanıcı bilgileri alınamadı'),
            { context: 'extractUserInfo', error }
        );
        return { userId: null, role: null };
    }
};

/**
 * Authenticate user - check if user is logged in
 */
export const authenticate = async (req: VercelRequest): Promise<{
    userId: string;
    role: UserRole;
}> => {
    const { userId, role } = await extractUserInfo(req);

    if (!userId || !role) {
        throw new AuthenticationError('Kimlik doğrulama gereklidir. Lütfen giriş yapınız.');
    }

    return { userId, role };
};

const ADMIN_ROLES: ReadonlySet<string> = new Set(['admin', 'superadmin']);
const PRO_ROLES: ReadonlySet<string> = new Set(['teacher', 'parent']);

/**
 * Doğrulanmış rolden kota kademesini türetir.
 */
export const tierForRole = (role: UserRole | null): UserTier => {
    if (!role) return 'free';
    if (ADMIN_ROLES.has(role)) return 'admin';
    if (PRO_ROLES.has(role)) return 'pro';
    return 'free';
};

export const getClientIp = (req: VercelRequest): string => {
    const forwarded = (req.headers['x-forwarded-for'] as string | undefined)
        ?.split(',')[0]
        ?.trim();
    if (forwarded) return forwarded;
    const realIp = req.headers['x-real-ip'] as string | undefined;
    if (realIp) return realIp;
    const socket = (req as VercelRequest & { socket?: { remoteAddress?: string } }).socket;
    return socket?.remoteAddress || 'unknown';
};

export interface RateLimitIdentity {
    userId: string;
    tier: UserTier;
}

/**
 * Rate limit kimliği yalnızca doğrulanmış kullanıcıdan (veya istemci IP'sinden) gelir.
 * `x-user-id` / `x-user-tier` başlıkları production'da kimlik veya kademe belirlemez.
 */
export const resolveRateLimitIdentity = async (req: VercelRequest): Promise<RateLimitIdentity> => {
    const { userId, role } = await extractUserInfo(req);
    if (userId && role) {
        return { userId, tier: tierForRole(role) };
    }
    return { userId: `ip:${getClientIp(req)}`, tier: 'free' };
};

/**
 * Parse old permission string (e.g. 'create:worksheet') into module+action for rbacService
 */
const parsePermission = (permission: string): { module: string; action: string } | null => {
    const [action, resource] = permission.split(':');
    if (!action || !resource) return null;

    const resourceMap: Record<string, string> = {
        worksheet: 'activity-studio',
        users: 'admin',
        content: 'admin',
        analytics: 'analytics',
        data: 'reports',
    };

    const actionMap: Record<string, string> = {
        create: 'create',
        read: 'view',
        update: 'edit',
        delete: 'delete',
        share: 'assign',
        manage: 'manage',
        view: 'view',
        export: 'export',
    };

    return {
        module: resourceMap[resource] || resource,
        action: actionMap[action] || action,
    };
};

/**
 * Middleware factory - check if user has required permission
 */
export const requirePermission = (
    requiredPermission: string | string[]
) => {
    return async (req: VercelRequest, _res: VercelResponse): Promise<{ userId: string; role: UserRole } | null> => {
        try {
            const { userId, role } = await authenticate(req);

            const checkSingle = (perm: string): boolean => {
                const parsed = parsePermission(perm);
                if (!parsed) return false;
                return rbacService.hasPermission(role, parsed.module as PermissionModule, parsed.action as PermissionAction);
            };

            const hasAccess = Array.isArray(requiredPermission)
                ? requiredPermission.some(checkSingle)
                : checkSingle(requiredPermission);

            if (!hasAccess) {
                const permStr = Array.isArray(requiredPermission)
                    ? requiredPermission.join(', ')
                    : requiredPermission;

                throw new AuthorizationError(
                    `Bu işlemi yapmaya yetkiniz yok. Gerekli: ${permStr}`
                );
            }

            return { userId, role };
        } catch (error) {
            logError(
                error instanceof AppError ? error : new AuthenticationError(),
                {
                    context: 'requirePermission',
                    path: req.url,
                    method: req.method,
                }
            );

            return null;
        }
    };
};

/**
 * Middleware factory - check if user has specific role
 */
export const requireRole = (requiredRole: UserRole | UserRole[]) => {
    return async (req: VercelRequest, _res: VercelResponse): Promise<{ userId: string; role: UserRole } | null> => {
        try {
            const { userId, role } = await authenticate(req);

            // Check role
            if (!rbacService.hasRole(role, requiredRole)) {
                const roleStr = Array.isArray(requiredRole)
                    ? requiredRole.join(', ')
                    : requiredRole;

                throw new AuthorizationError(
                    `Bu işlemi yapmaya yetkiniz yok. Gerekli rol: ${roleStr}`
                );
            }

            return { userId, role };
        } catch (error) {
            logError(
                error instanceof AppError ? error : new AuthenticationError(),
                {
                    context: 'requireRole',
                    path: req.url,
                    method: req.method,
                }
            );

            return null;
        }
    };
};

/**
 * Check resource ownership - used for CRUD operations
 */
export const checkResourceOwnership = async (
    userId: string,
    resourceOwnerId: string,
    resourceType: string = 'kaynak'
): Promise<void> => {
    if (userId !== resourceOwnerId) {
        throw new AuthorizationError(
            `${resourceType} sahibi değilsiniz, bu işlemi yapamazsınız.`
        );
    }
};

/**
 * Permission validation service
 */
export const permissionService = {
    extractUserInfo,
    authenticate,
    requirePermission,
    requireRole,
    checkResourceOwnership,
    resolveRateLimitIdentity,
    tierForRole,
    getClientIp,
};

/**
 * Helper function to handle permission errors in API responses
 */
export const handlePermissionError = (
    error: Error,
    res: VercelResponse
): VercelResponse => {
    res.setHeader('Content-Type', 'application/json');

    if (error instanceof AuthenticationError) {
        return res.status(401).json({
            error: {
                message: error.userMessage,
                code: error.code,
                retryable: false,
            }
        });
    }

    if (error instanceof AuthorizationError) {
        return res.status(403).json({
            error: {
                message: error.userMessage,
                code: error.code,
                retryable: false,
            }
        });
    }

    return res.status(500).json({
        error: {
            message: 'Yetkilendirme sırasında hata oluştu',
            code: 'PERMISSION_ERROR',
            retryable: false,
        }
    });
};
