import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../src/utils/AppError';

const mocks = vi.hoisted(() => ({
  currentUser: { uid: 'user-1', delete: vi.fn() },
  getAuth: vi.fn(),
  getDocs: vi.fn(),
  deleteDoc: vi.fn(),
  doc: vi.fn(),
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
}));

vi.mock('../src/services/firebaseClient', () => ({ auth: {}, db: {} }));
vi.mock('firebase/auth', () => ({
  getAuth: mocks.getAuth,
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  GoogleAuthProvider: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  query: mocks.query,
  where: mocks.where,
  getDocs: mocks.getDocs,
  deleteDoc: mocks.deleteDoc,
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  increment: vi.fn(),
  onSnapshot: vi.fn(),
  documentId: vi.fn(),
}));
vi.mock('../src/services/activityLogService', () => ({
  activityLogService: { log: vi.fn() },
}));
vi.mock('../src/utils/logger', () => ({
  logInfo: vi.fn(),
  logError: vi.fn(),
  logWarn: vi.fn(),
}));

import { authService } from '../src/services/authService';

describe('authService.deleteUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.currentUser.uid = 'user-1';
    mocks.getAuth.mockReturnValue({ currentUser: mocks.currentUser });
    mocks.collection.mockImplementation((_db: unknown, ...path: string[]) => ({ path: path.join('/') }));
    mocks.doc.mockImplementation((_db: unknown, ...path: string[]) => ({ path: path.join('/') }));
    mocks.query.mockImplementation((collectionRef: unknown, ...constraints: unknown[]) => ({ collectionRef, constraints }));
    mocks.where.mockImplementation((field: string, operator: string, value: string) => ({ field, operator, value }));
    mocks.getDocs.mockResolvedValue({ docs: [] });
    mocks.deleteDoc.mockResolvedValue(undefined);
    mocks.currentUser.delete.mockResolvedValue(undefined);
  });

  it('refuses to delete another user through the self-service path', async () => {
    await expect(authService.deleteUser('someone-else')).rejects.toBeInstanceOf(AppError);
    expect(mocks.getDocs).not.toHaveBeenCalled();
    expect(mocks.deleteDoc).not.toHaveBeenCalled();
    expect(mocks.currentUser.delete).not.toHaveBeenCalled();
  });

  it('does not delete an account while student records still depend on it', async () => {
    mocks.getDocs.mockResolvedValueOnce({ size: 1, docs: [{ ref: { path: 'students/student-1' } }] });

    await expect(authService.deleteUser('user-1')).rejects.toMatchObject({
      code: 'ACCOUNT_STUDENT_TRANSFER_REQUIRED',
    });
    expect(mocks.deleteDoc).not.toHaveBeenCalled();
    expect(mocks.currentUser.delete).not.toHaveBeenCalled();
  });

  it('keeps the account and authentication record when a cleanup stage fails, and marks the operation retryable', async () => {
    mocks.getDocs
      .mockResolvedValueOnce({ size: 0, docs: [] })
      .mockResolvedValueOnce({ size: 0, docs: [] })
      .mockRejectedValueOnce(new Error('Firestore unavailable'));

    await expect(authService.deleteUser('user-1')).rejects.toMatchObject({
      code: 'ACCOUNT_DELETION_FAILED',
      isRetryable: true,
    });
    expect(mocks.deleteDoc).not.toHaveBeenCalled();
    expect(mocks.currentUser.delete).not.toHaveBeenCalled();
  });

  it('deletes the authentication account only after profile data cleanup succeeds', async () => {
    await authService.deleteUser('user-1');

    expect(mocks.deleteDoc).toHaveBeenCalledWith(expect.objectContaining({ path: 'users/user-1' }));
    expect(mocks.currentUser.delete).toHaveBeenCalledOnce();
  });
});
