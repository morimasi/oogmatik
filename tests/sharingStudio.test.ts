import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockGetDoc = vi.fn();
const mockUpdateDoc = vi.fn();
const mockDeleteDoc = vi.fn();
const mockGetDocs = vi.fn();

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, name) => ({ name })),
  doc: vi.fn((_db, col, id) => ({ col, id })),
  query: vi.fn((...args) => args),
  where: vi.fn((...args) => args),
  orderBy: vi.fn((...args) => args),
  limit: vi.fn((n) => n),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  getDocs: (...args: unknown[]) => mockGetDocs(...args),
  updateDoc: (...args: unknown[]) => mockUpdateDoc(...args),
  deleteDoc: (...args: unknown[]) => mockDeleteDoc(...args),
  addDoc: vi.fn(),
  onSnapshot: vi.fn(() => vi.fn()),
  Timestamp: { now: () => ({ toDate: () => new Date('2026-01-01T00:00:00.000Z') }) },
  increment: vi.fn((n) => n),
}));

vi.mock('../src/services/firebaseClient.js', () => ({ db: {} }));
vi.mock('../src/services/firebaseClient', () => ({ db: {} }));
vi.mock('../src/constants.js', () => ({ ACTIVITY_CATEGORIES: [], ACTIVITIES: [] }));
vi.mock('../src/constants', () => ({ ACTIVITY_CATEGORIES: [], ACTIVITIES: [] }));

import { worksheetService } from '../src/services/worksheetService';
import { assessmentService } from '../src/services/assessmentService';
import { profileShareService } from '../src/services/profileShareService';

describe('Sharing Studio Services', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('unshareWorksheet removes only the current user from sharedWith array', async () => {
    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({ sharedWith: ['user-1', 'user-2'] }),
    });
    mockUpdateDoc.mockResolvedValueOnce(undefined);

    const result = await worksheetService.unshareWorksheet('ws-123', 'user-1');

    expect(result).toBe(true);
    expect(mockUpdateDoc).toHaveBeenCalledWith(
      { col: 'saved_worksheets', id: 'ws-123' },
      expect.objectContaining({ sharedWith: ['user-2'] })
    );
    expect(mockDeleteDoc).not.toHaveBeenCalled();
  });

  it('removeSharedAssessment deletes assessment when sharedWith matches userId', async () => {
    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({ sharedWith: 'user-1', userId: 'owner-1' }),
    });
    mockDeleteDoc.mockResolvedValueOnce(undefined);

    const result = await assessmentService.removeSharedAssessment('ass-1', 'user-1');

    expect(result).toBe(true);
    expect(mockDeleteDoc).toHaveBeenCalledWith({ col: 'saved_assessments', id: 'ass-1' });
  });

  it('removeSharedAssessment returns false when user is not authorized', async () => {
    mockGetDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({ sharedWith: 'other-user', userId: 'owner-1' }),
    });

    const result = await assessmentService.removeSharedAssessment('ass-1', 'user-1');

    expect(result).toBe(false);
    expect(mockDeleteDoc).not.toHaveBeenCalled();
  });

  it('profileShareService.removeShare deletes share document', async () => {
    mockDeleteDoc.mockResolvedValueOnce(undefined);

    const result = await profileShareService.removeShare('share-1');

    expect(result).toBe(true);
    expect(mockDeleteDoc).toHaveBeenCalledWith({ col: 'shared_profile_content', id: 'share-1' });
  });
});
