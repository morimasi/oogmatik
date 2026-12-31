import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { VercelRequest } from '@vercel/node';

const verifyFirebaseIdTokenMock = vi.fn();

vi.mock('../src/server/firebaseAdmin', () => ({
    verifyFirebaseIdToken: (...args: unknown[]) => verifyFirebaseIdTokenMock(...args),
}));

import { extractUserInfo, resolveRateLimitIdentity, tierForRole } from '../src/middleware/permissionValidator';
import { JWTService } from '../src/services/jwtService';

const firebaseShapedToken = (): string => {
    const header = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'test-kid' })).toString('base64url');
    const body = Buffer.from(JSON.stringify({ sub: 'firebase-user' })).toString('base64url');
    return `${header}.${body}.signature`;
};

const asRequest = (headers: Record<string, string>): VercelRequest =>
    ({ headers } as unknown as VercelRequest);

describe('Auth Middleware Security', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        vi.clearAllMocks();
        process.env = { ...originalEnv, JWT_SECRET: 'test-secret', NODE_ENV: 'test' };
        verifyFirebaseIdTokenMock.mockResolvedValue({ status: 'unavailable' });
    });

    it('should prioritize custom JWT over unverified headers', async () => {
        const user = { userId: 'real-user', email: 'real@user.com', name: 'Real', role: 'teacher' as const };
        const token = JWTService.generateToken(user);

        const result = await extractUserInfo(asRequest({
            authorization: `Bearer ${token}`,
            'x-user-id': 'attacker',
            'x-user-role': 'admin',
        }));

        expect(result.userId).toBe('real-user');
        expect(result.role).toBe('teacher');
    });

    it('should return null if an invalid non-Firebase token is provided (no fallback)', async () => {
        const result = await extractUserInfo(asRequest({
            authorization: 'Bearer invalid-token',
            'x-user-id': 'dev-user',
            'x-user-role': 'teacher',
        }));

        expect(result.userId).toBeNull();
        expect(result.role).toBeNull();
        expect(verifyFirebaseIdTokenMock).not.toHaveBeenCalled();
    });

    it('should accept a valid Firebase ID token and use the server-side role', async () => {
        verifyFirebaseIdTokenMock.mockResolvedValue({ status: 'valid', userId: 'firebase-user', role: 'admin' });

        const result = await extractUserInfo(asRequest({
            authorization: `Bearer ${firebaseShapedToken()}`,
            'x-user-id': 'attacker',
            'x-user-role': 'student',
        }));

        expect(verifyFirebaseIdTokenMock).toHaveBeenCalledTimes(1);
        expect(result).toEqual({ userId: 'firebase-user', role: 'admin' });
    });

    it('should reject an invalid Firebase ID token even in development', async () => {
        verifyFirebaseIdTokenMock.mockResolvedValue({ status: 'invalid' });

        const result = await extractUserInfo(asRequest({
            authorization: `Bearer ${firebaseShapedToken()}`,
            'x-user-id': 'dev-user',
            'x-user-role': 'teacher',
        }));

        expect(result.userId).toBeNull();
        expect(result.role).toBeNull();
    });

    it('should disable header fallback in production', async () => {
        process.env.NODE_ENV = 'production';

        const result = await extractUserInfo(asRequest({
            'x-user-id': 'dev-user',
            'x-user-role': 'teacher',
        }));

        expect(result.userId).toBeNull();
        expect(result.role).toBeNull();
    });

    it('should not fall back to headers in production when Firebase admin is unavailable', async () => {
        process.env.NODE_ENV = 'production';

        const result = await extractUserInfo(asRequest({
            authorization: `Bearer ${firebaseShapedToken()}`,
            'x-user-id': 'attacker',
            'x-user-role': 'admin',
        }));

        expect(result.userId).toBeNull();
        expect(result.role).toBeNull();
    });

    it('should allow header fallback in development when Firebase admin is unavailable', async () => {
        process.env.NODE_ENV = 'development';

        const result = await extractUserInfo(asRequest({
            'x-user-id': 'dev-user',
            'x-user-role': 'teacher',
        }));

        expect(result.userId).toBe('dev-user');
        expect(result.role).toBe('teacher');
    });
});

describe('Rate limit identity', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        vi.clearAllMocks();
        process.env = { ...originalEnv, JWT_SECRET: 'test-secret', NODE_ENV: 'test' };
        verifyFirebaseIdTokenMock.mockResolvedValue({ status: 'unavailable' });
    });

    it('derives the quota tier from the verified role', () => {
        expect(tierForRole('admin')).toBe('admin');
        expect(tierForRole('superadmin')).toBe('admin');
        expect(tierForRole('teacher')).toBe('pro');
        expect(tierForRole('parent')).toBe('pro');
        expect(tierForRole('student')).toBe('free');
        expect(tierForRole(null)).toBe('free');
    });

    it('uses the verified user id and role tier for authenticated requests', async () => {
        const token = JWTService.generateToken({
            userId: 'teacher-1',
            email: 't@example.com',
            name: 'Teacher',
            role: 'teacher',
        });

        const identity = await resolveRateLimitIdentity(asRequest({
            authorization: `Bearer ${token}`,
            'x-user-id': 'someone-else',
            'x-user-tier': 'admin',
        }));

        expect(identity).toEqual({ userId: 'teacher-1', tier: 'pro' });
    });

    it('ignores spoofed tier headers in production and falls back to the client IP', async () => {
        process.env.NODE_ENV = 'production';

        const identity = await resolveRateLimitIdentity(asRequest({
            'x-forwarded-for': '203.0.113.7, 10.0.0.1',
            'x-user-id': 'fake-user',
            'x-user-tier': 'admin',
        }));

        expect(identity).toEqual({ userId: 'ip:203.0.113.7', tier: 'free' });
    });
});
