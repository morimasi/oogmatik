import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const extractUserInfoMock = vi.fn();
const resolveRateLimitIdentityMock = vi.fn();
const enforceLimitMock = vi.fn();
const getAdminDbMock = vi.fn();

vi.mock('../src/middleware/permissionValidator', () => ({
  extractUserInfo: (...args: unknown[]) => extractUserInfoMock(...args),
  permissionService: {
    resolveRateLimitIdentity: (...args: unknown[]) => resolveRateLimitIdentityMock(...args),
    extractUserInfo: (...args: unknown[]) => extractUserInfoMock(...args),
  },
}));

vi.mock('../src/server/firebaseAdmin', () => ({
  getAdminDb: (...args: unknown[]) => getAdminDbMock(...args),
}));

vi.mock('../src/server/apiRateLimiter', () => ({
  createServerRateLimiter: () => ({ enforceLimit: (...args: unknown[]) => enforceLimitMock(...args) }),
}));

import { authGate, optionalAuthGate } from '../src/utils/authGate';
import paperSizeHandler from '../api/user/paperSize';

const asRequest = (overrides: Partial<VercelRequest>): VercelRequest =>
  ({ method: 'GET', headers: {}, url: '/api/test', ...overrides } as unknown as VercelRequest);

interface Captured {
  statusCode: number;
  body: unknown;
  headers: Record<string, string>;
  ended: boolean;
}

const createResponse = (): { res: VercelResponse; captured: Captured } => {
  const captured: Captured = { statusCode: 200, body: undefined, headers: {}, ended: false };
  const res = {
    setHeader: (name: string, value: string) => {
      captured.headers[name.toLowerCase()] = value;
    },
    status: (code: number) => {
      captured.statusCode = code;
      return res;
    },
    json: (payload: unknown) => {
      captured.body = payload;
      return res;
    },
    end: () => {
      captured.ended = true;
      return res;
    },
  } as unknown as VercelResponse;
  return { res, captured };
};

const mockUserDoc = (data: Record<string, unknown> | null) => {
  getAdminDbMock.mockReturnValue({
    collection: () => ({
      doc: () => ({
        get: async () => ({
          exists: data !== null,
          data: () => data,
        }),
      }),
    }),
  });
};

describe('authGate', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = { ...originalEnv, NODE_ENV: 'test' };
    extractUserInfoMock.mockResolvedValue({ userId: 'user-1', role: 'teacher' });
    mockUserDoc({ role: 'teacher', email: 't@example.com', name: 'Öğretmen', status: 'active' });
  });

  it('returns the verified user with record data from Admin SDK', async () => {
    const user = await authGate(asRequest({ headers: { authorization: 'Bearer token' } }));

    expect(user).toEqual({
      userId: 'user-1',
      role: 'teacher',
      email: 't@example.com',
      name: 'Öğretmen',
      status: 'active',
    });
  });

  it('rejects a suspended account', async () => {
    mockUserDoc({ role: 'teacher', status: 'suspended' });

    await expect(authGate(asRequest({}))).rejects.toMatchObject({ code: 'AUTH_ERROR' });
  });

  it('rejects when no verified identity is present', async () => {
    extractUserInfoMock.mockResolvedValue({ userId: null, role: null });

    await expect(authGate(asRequest({}))).rejects.toBeDefined();
    expect(getAdminDbMock).not.toHaveBeenCalled();
  });

  it('rejects a missing user document', async () => {
    mockUserDoc(null);

    await expect(authGate(asRequest({}))).rejects.toBeDefined();
  });

  it('fails closed in production when Admin SDK is unavailable', async () => {
    process.env.NODE_ENV = 'production';
    getAdminDbMock.mockReturnValue(null);

    await expect(authGate(asRequest({}))).rejects.toBeDefined();
  });

  it('optionalAuthGate returns null instead of throwing', async () => {
    mockUserDoc(null);

    await expect(optionalAuthGate(asRequest({}))).resolves.toBeNull();
  });
});

describe('paperSize CORS', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resolveRateLimitIdentityMock.mockResolvedValue({ userId: 'user-1', tier: 'pro' });
    enforceLimitMock.mockResolvedValue(undefined);
  });

  it('rejects a request from an origin that is not on the whitelist', async () => {
    const { res, captured } = createResponse();

    await paperSizeHandler(
      asRequest({ method: 'GET', headers: { origin: 'https://evil.example.com' } }),
      res
    );

    expect(captured.statusCode).toBe(403);
    expect(captured.headers['access-control-allow-origin']).toBeUndefined();
    expect(resolveRateLimitIdentityMock).not.toHaveBeenCalled();
  });

  it('reflects a whitelisted origin and returns the paper size', async () => {
    const { res, captured } = createResponse();

    await paperSizeHandler(
      asRequest({ method: 'GET', headers: { origin: 'https://bdmind.com' } }),
      res
    );

    expect(captured.statusCode).toBe(200);
    expect(captured.headers['access-control-allow-origin']).toBe('https://bdmind.com');
    expect(captured.headers['x-content-type-options']).toBe('nosniff');
    expect(captured.body).toEqual({ paperSize: 'A4' });
  });

  it('answers OPTIONS preflight for a whitelisted origin', async () => {
    const { res, captured } = createResponse();

    await paperSizeHandler(
      asRequest({ method: 'OPTIONS', headers: { origin: 'http://localhost:5173' } }),
      res
    );

    expect(captured.statusCode).toBe(200);
    expect(captured.ended).toBe(true);
    expect(resolveRateLimitIdentityMock).not.toHaveBeenCalled();
  });
});
