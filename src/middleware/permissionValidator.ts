/**
 * BDMIND - Permission Validation Middleware
 * Enforce permissions before operations
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { AppError, AuthenticationError, AuthorizationError } from '../utils/AppError.js';
import { UserRole } from '../types/user.js';
import type { PermissionModule, PermissionAction } from '../types/rbac-advanced.js';
import { rbacService } from '../services/rbacService.js';
import { logError } from '../utils/errorHandler.js';
import { JWTService } from '../services/jwtService.js';

/**
 * Extract user info from request headers or JWT token
 */
export const extractUserInfo = (req: VercelRequest): {
    userId: string | null;
    role: UserRole | null;
} => {
    try {
        // Try to get from headers
        const userId = req.headers['x-user-id'] as string;
        const role = req.headers['x-user-role'] as UserRole;

        // Verify JWT token from Authorization header (Primary Method)
        const authHeader = req.headers.authorization as string | undefined;
        if (authHeader?.startsWith('Bearer ')) {
            try {
                const token = authHeader.substring(7);
                const decoded = JWTService.verifyToken(token);
                if (decoded && decoded.userId && decoded.role) {
                    return {
                        userId: decoded.userId,
                        role: decoded.role as UserRole,
                    };
                }
            } catch (err) {
                logError(new AuthenticationError('Geçersiz veya süresi dolmuş token'), { context: 'extractUserInfo.verify', error: err });
                // Invalid token: Disable fallback (security reason in production + test expectations)
                return { userId: null, role: null };
            }
        }

        // Production modunda header fallback engellenir, sadece JWT kabul edilir
        if (typeof process !== 'undefined' && process.env.NODE_ENV === 'production') {
            return { userId: null, role: null };
        }

        // Development modunda fallback
        return {
            userId: userId || null,
            role: role || null,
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
export const authenticate = (req: VercelRequest): {
    userId: string;
    role: UserRole;
} => {
    const { userId, role } = extractUserInfo(req);

    if (!userId || !role) {
        throw new AuthenticationError('Kimlik doğrulama gereklidir. Lütfen giriş yapınız.');
    }

    return { userId, role };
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
    return (req: VercelRequest, _res: VercelResponse): { userId: string; role: UserRole } | null => {
        try {
            const { userId, role } = authenticate(req);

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
    return (req: VercelRequest, _res: VercelResponse): { userId: string; role: UserRole } | null => {
        try {
            const { userId, role } = authenticate(req);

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
