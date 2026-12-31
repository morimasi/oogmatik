import { AppError } from '../utils/AppError.js';
/**
 * BDMIND - JWT Token Verification
 * Secure API authentication with JSON Web Tokens
 */

import jwt from 'jsonwebtoken';

import { logError, logWarn } from '../utils/logger.js';
import { db, collection, query, where, getDocs } from './firebaseClient.js';
export interface TokenPayload {
    userId: string;
    email: string;
    name: string;
    role: 'admin' | 'teacher' | 'parent' | 'student';
    iat: number;
    exp: number;
}

/**
 * JWT Service for token generation and verification
 */
export class JWTService {
    private static get SECRET_KEY(): string {
        const env = process.env.NODE_ENV || 'production';
        
        // Production: JWT_SECRET is required
        if (env === 'production' && !process.env.JWT_SECRET) {
            throw new AppError(
                'JWT_SECRET environment variable is missing in production!',
                'CONFIG_ERROR',
                500
            );
        }
        
        // Development: use dev key if JWT_SECRET not set
        if ((env === 'development' || env === 'test') && !process.env.JWT_SECRET) {
            return 'dev-secret-key-do-not-use-in-production';
        }
        
        // Use JWT_SECRET if available, fallback to default
        return process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    }
    
    private static readonly EXPIRATION_TIME = '24h'; // 24 hours
    private static readonly REFRESH_EXPIRATION = '7d'; // 7 days

    /**
     * Generate JWT token
     */
    static generateToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
        try {
            return jwt.sign(payload, this.SECRET_KEY, {
                expiresIn: this.EXPIRATION_TIME,
                algorithm: 'HS256',
            });
        } catch (error: unknown) {
            logError('[JWT] Error generating token', { error });
            throw new AppError('Token generation failed', 'INTERNAL_ERROR', 500);
        }
    }

    /**
     * Generate refresh token
     */
    static generateRefreshToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
        try {
            return jwt.sign(payload, this.SECRET_KEY, {
                expiresIn: this.REFRESH_EXPIRATION,
                algorithm: 'HS256',
            });
        } catch (error: unknown) {
            logError('[JWT] Error generating refresh token', { error });
            throw new AppError('Refresh token generation failed', 'INTERNAL_ERROR', 500);
        }
    }

    /**
     * Verify and decode token
     */
    static verifyToken(token: string): TokenPayload {
        try {
            const decoded = jwt.verify(token, this.SECRET_KEY, {
                algorithms: ['HS256'],
            }) as TokenPayload;

            return decoded;
        } catch (error: unknown) {
            if (error instanceof Error && error.name === 'TokenExpiredError') {
                throw new AppError('Token has expired', 'INTERNAL_ERROR', 500);
            }
            if (error instanceof Error && error.name === 'JsonWebTokenError') {
                throw new AppError('Geçersiz oturum belirteci', 'INTERNAL_ERROR', 500);
            }
            throw new AppError('Token verification failed', 'INTERNAL_ERROR', 500);
        }
    }

    /**
     * Decode token without verification (for debugging)
     */
    static decodeToken(token: string): TokenPayload | null {
        try {
            return jwt.decode(token) as TokenPayload;
        } catch (error: unknown) {
            logError('[JWT] Error decoding token', { error });
            return null;
        }
    }

    /**
     * Check if token is expired
     */
    static isTokenExpired(token: string): boolean {
        try {
            const decoded = this.decodeToken(token);
            if (!decoded) return true;
            return decoded.exp * 1000 < Date.now();
        } catch {
            return true;
        }
    }

    /**
     * Refresh token
     */
    static refreshToken(refreshToken: string): { token: string; refreshToken: string } {
        try {
            const decoded = this.verifyToken(refreshToken);
            const payload = {
                userId: decoded.userId,
                email: decoded.email,
                name: decoded.name,
                role: decoded.role,
            };

            return {
                token: this.generateToken(payload),
                refreshToken: this.generateRefreshToken(payload),
            };
        } catch (error: unknown) {
            logError('[JWT] Error refreshing token', { error });
            throw new AppError('Token refresh failed', 'INTERNAL_ERROR', 500);
        }
    }
}

/**
 * Extract token from Authorization header
 */
export const extractTokenFromHeader = (authHeader: string | undefined): string | null => {
    if (!authHeader) return null;
    
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
        return null;
    }
    
    return parts[1];
};

interface JwtRequest {
    headers: Record<string, string | undefined>;
    body?: Record<string, unknown>;
    user?: { userId: string; email: string; name: string; role: TokenPayload['role'] };
}
interface JwtResponse {
    status: (code: number) => { json: (data: unknown) => unknown };
}
type JwtNext = () => void;

/**
 * API Middleware: Verify JWT token
 */
export const jwtMiddleware = (req: JwtRequest, res: JwtResponse, next: JwtNext) => {
    try {
        const authHeader = req.headers.authorization;
        const token = extractTokenFromHeader(authHeader);

        if (!token) {
            return res.status(401).json({
                error: {
                    message: 'Missing authentication token',
                    code: 'AUTH_MISSING',
                },
            });
        }

        const payload = JWTService.verifyToken(token);

        // Attach user info to request
        req.user = {
            userId: payload.userId,
            email: payload.email,
            name: payload.name,
            role: payload.role,
        };

        next();
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Token verification failed';
            logError('[JWT] Token verification middleware error', { error });
            return res.status(401).json({
                error: {
                    message,
                    code: 'AUTH_INVALID',
                },
            });
    }
};

/**
 * Optional middleware: Verify token but don't fail if missing
 */
export const optionalJWTMiddleware = (req: JwtRequest, res: JwtResponse, next: JwtNext) => {
    try {
        const authHeader = req.headers.authorization;
        const token = extractTokenFromHeader(authHeader);

        if (token) {
            const payload = JWTService.verifyToken(token);
            req.user = {
                userId: payload.userId,
                email: payload.email,
                name: payload.name,
                role: payload.role,
            };
        }
        } catch (error: unknown) {
            // Ignore errors in optional middleware
            logWarn('[JWT] Optional token verification failed', { error });
    }

    next();
};

/**
 * Login endpoint - generates tokens
 */
export const loginHandler = async (req: JwtRequest, res: JwtResponse) => {
    try {
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({
                error: {
                    message: 'E-posta ve şifre gerekli',
                    code: 'VALIDATION_ERROR',
                },
            });
        }

        // Firestore'da email ile kullanıcı ara
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", email));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return res.status(401).json({
                error: {
                    message: 'Kullanıcı bulunamadı',
                    code: 'AUTH_USER_NOT_FOUND',
                },
            });
        }

        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();

        const user: Omit<TokenPayload, 'iat' | 'exp'> = {
            userId: userDoc.id,
            email: typeof userData.email === 'string' && userData.email ? userData.email : String(email),
            name: typeof userData.name === 'string' && userData.name ? userData.name : 'Kullanıcı',
            role: (typeof userData.role === 'string' ? userData.role : 'teacher') as TokenPayload['role'],
        };

        const token = JWTService.generateToken(user);
        const refreshToken = JWTService.generateRefreshToken(user);

        return res.status(200).json({
            success: true,
            data: {
                token,
                refreshToken,
                user,
            },
            timestamp: new Date().toISOString(),
        });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Login failed';
            return res.status(500).json({
                error: {
                    message,
                    code: 'LOGIN_ERROR',
                },
            });
    }
};

/**
 * Refresh token endpoint
 */
export const refreshTokenHandler = async (req: JwtRequest, res: JwtResponse) => {
    try {
        const { refreshToken } = req.body || {};

        if (typeof refreshToken !== 'string' || !refreshToken) {
            return res.status(400).json({
                error: {
                    message: 'Yenileme belirteci gerekli',
                    code: 'VALIDATION_ERROR',
                },
            });
        }

        const { token: newToken, refreshToken: newRefreshToken } =
            JWTService.refreshToken(refreshToken);

        return res.status(200).json({
            success: true,
            data: {
                token: newToken,
                refreshToken: newRefreshToken,
            },
            timestamp: new Date().toISOString(),
        });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Token refresh failed';
            return res.status(401).json({
                error: {
                    message,
                    code: 'REFRESH_ERROR',
                },
            });
    }
};

/**
 * Logout endpoint
 */
export const logoutHandler = async (req: JwtRequest, res: JwtResponse) => {
    // In production, add token to blacklist or remove from whitelist
    return res.status(200).json({
        success: true,
        message: 'Logged out successfully',
        timestamp: new Date().toISOString(),
    });
};

/**
 * Token validation endpoint (for testing)
 */
export const validateTokenHandler = async (req: JwtRequest, res: JwtResponse) => {
    try {
        const authHeader = req.headers.authorization;
        const token = extractTokenFromHeader(authHeader);

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided',
            });
        }

        const payload = JWTService.verifyToken(token);

        return res.status(200).json({
            success: true,
            data: {
                valid: true,
                payload,
                expiresAt: new Date(payload.exp * 1000),
            },
        });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Geçersiz oturum belirteci';
            return res.status(401).json({
                success: false,
                message,
            });
    }
};

/**
 * Export for use in other modules
 */
export default {
    JWTService,
    extractTokenFromHeader,
    jwtMiddleware,
    optionalJWTMiddleware,
    loginHandler,
    refreshTokenHandler,
    logoutHandler,
    validateTokenHandler,
};
