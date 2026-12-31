import { readFile } from 'node:fs/promises';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { JWTService } from '../src/services/jwtService.js';

/**
 * API uçlarının Firestore'a Admin SDK ile eriştiğini gerçek emülatörde doğrular.
 * Emülatör yoksa atlanır; çalıştırmak için: npm run test:rules
 */

const projectId = 'demo-hardening-rules';

let testEnv: RulesTestEnvironment | null = null;
let progressHandler: ((req: VercelRequest, res: VercelResponse) => Promise<VercelResponse | void>) | null = null;
let worksheetsHandler: ((req: VercelRequest, res: VercelResponse) => Promise<VercelResponse | void>) | null = null;

beforeAll(async () => {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    testEnv = null;
    return;
  }

  process.env.FIREBASE_ADMIN_PROJECT_ID = projectId;
  process.env.JWT_SECRET = 'test-secret';
  process.env.NODE_ENV = 'test';

  const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
  try {
    testEnv = await initializeTestEnvironment({ projectId, firestore: { rules } });
  } catch {
    testEnv = null;
    console.warn('[adminApi.emulator] Firestore emülatörü yok; testler atlandı.');
    return;
  }

  progressHandler = (await import('../api/progress.js')).default;
  worksheetsHandler = (await import('../api/worksheets.js')).default;
});

beforeEach(async () => {
  if (!testEnv) return;
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'users/teacher-1'), { role: 'teacher' });
    await setDoc(doc(db, 'users/teacher-2'), { role: 'teacher' });
    await setDoc(doc(db, 'users/admin-1'), { role: 'admin' });
    await setDoc(doc(db, 'students/student-1'), {
      teacherId: 'teacher-1',
      assignedTeachers: ['teacher-1'],
    });
    await setDoc(doc(db, 'students/student-1/progress_summary/current'), {
      studentId: 'student-1',
      overallScore: 80,
      totalTimeSpent: 1,
      activitiesCompleted: 1,
      skillDistribution: [],
      weeklyActivity: [],
      recentActivities: [],
      achievements: [],
      lastUpdated: '2026-01-01T00:00:00.000Z',
    });
    await setDoc(doc(db, 'saved_worksheets/ws-1'), {
      userId: 'teacher-1',
      name: 'İlk Çalışma',
      activityType: 'DYSLEXIA_SYLLABLE_BREAK',
      worksheetData: '[]',
      icon: 'fa-solid fa-file',
      category: { id: 'uncategorized', title: 'Kategorisiz' },
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });
});

afterAll(async () => {
  if (testEnv) await testEnv.cleanup();
});

const itEmulator = (name: string, fn: () => Promise<void>) =>
  it(name, async (ctx) => {
    if (!testEnv) ctx.skip();
    await fn();
  });

const tokenFor = (userId: string, role: 'admin' | 'teacher' | 'parent' | 'student'): string =>
  JWTService.generateToken({
    userId,
    email: `${userId}@example.com`,
    name: userId,
    role,
  });

interface Captured {
  statusCode: number;
  body: unknown;
}

const invoke = async (
  handler: (req: VercelRequest, res: VercelResponse) => Promise<VercelResponse | void>,
  req: Partial<VercelRequest>
): Promise<Captured> => {
  let statusCode = 200;
  let body: unknown;
  const res = {
    setHeader: () => undefined,
    status: (code: number) => {
      statusCode = code;
      return res;
    },
    json: (payload: unknown) => {
      body = payload;
      return res;
    },
    end: () => res,
  } as unknown as VercelResponse;
  await handler(req as VercelRequest, res);
  return { statusCode, body };
};

describe('API Firestore access (Admin SDK, emulator)', () => {
  itEmulator('proves client SDK without auth is denied by Firestore rules', async () => {
    const env = testEnv!;
    const unauthDb = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(unauthDb, 'students/student-1/progress_summary/current')));
    await assertFails(getDoc(doc(unauthDb, 'students/student-1')));
  });

  itEmulator('GET /api/progress returns progress for the assigned teacher via Admin SDK', async () => {
    const result = await invoke(progressHandler!, {
      method: 'GET',
      url: '/api/progress?studentId=student-1',
      query: { studentId: 'student-1' },
      headers: { authorization: `Bearer ${tokenFor('teacher-1', 'teacher')}` },
    });

    expect(result.statusCode).toBe(200);
    const body = result.body as { success: boolean; data: { overallScore: number } };
    expect(body.success).toBe(true);
    expect(body.data.overallScore).toBe(80);
  });

  itEmulator('GET /api/progress denies a teacher who is not assigned to the student', async () => {
    const result = await invoke(progressHandler!, {
      method: 'GET',
      url: '/api/progress?studentId=student-1',
      query: { studentId: 'student-1' },
      headers: { authorization: `Bearer ${tokenFor('teacher-2', 'teacher')}` },
    });

    expect(result.statusCode).toBe(403);
  });

  itEmulator('GET /api/progress rejects requests without a valid token', async () => {
    const result = await invoke(progressHandler!, {
      method: 'GET',
      url: '/api/progress?studentId=student-1',
      query: { studentId: 'student-1' },
      headers: { authorization: 'Bearer invalid-token' },
    });

    expect(result.statusCode).toBe(401);
  });

  itEmulator('POST /api/progress writes history and updates snapshot via Admin SDK', async () => {
    const result = await invoke(progressHandler!, {
      method: 'POST',
      url: '/api/progress',
      query: {},
      headers: { authorization: `Bearer ${tokenFor('admin-1', 'admin')}` },
      body: {
        id: 'completion-1',
        studentId: 'student-1',
        activityType: 'DYSLEXIA_SYLLABLE_BREAK',
        timestamp: '2026-01-02T00:00:00.000Z',
        duration: 1800,
        score: 60,
        difficulty: 'Orta',
        errors: [],
        targetSkills: [],
      },
    });

    expect(result.statusCode).toBe(201);

    const env = testEnv!;
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const snapshot = await getDoc(doc(db, 'students/student-1/progress_summary/current'));
      const history = await getDoc(doc(db, 'students/student-1/progress_history/completion-1'));
      const snapshotData = snapshot.data() as { activitiesCompleted: number; overallScore: number };
      expect(history.exists()).toBe(true);
      expect(snapshotData.activitiesCompleted).toBe(2);
      expect(snapshotData.overallScore).toBe(70);
    });
  });

  itEmulator('GET /api/worksheets lists the teacher archive via Admin SDK', async () => {
    const result = await invoke(worksheetsHandler!, {
      method: 'GET',
      url: '/api/worksheets?page=0&pageSize=20',
      query: { page: '0', pageSize: '20' },
      headers: { authorization: `Bearer ${tokenFor('teacher-1', 'teacher')}` },
    });

    expect(result.statusCode).toBe(200);
    const body = result.body as { success: boolean; data: { items: Array<{ id: string; name: string }>; count: number } };
    expect(body.success).toBe(true);
    expect(body.data.count).toBe(1);
    expect(body.data.items[0].id).toBe('ws-1');
    expect(body.data.items[0].name).toBe('İlk Çalışma');
  });

  itEmulator('PUT /api/worksheets updates the worksheet via Admin SDK', async () => {
    const result = await invoke(worksheetsHandler!, {
      method: 'PUT',
      url: '/api/worksheets?id=ws-1',
      query: { id: 'ws-1' },
      headers: { authorization: `Bearer ${tokenFor('teacher-1', 'teacher')}` },
      body: { name: 'Güncel Çalışma' },
    });

    expect(result.statusCode).toBe(200);

    const env = testEnv!;
    await env.withSecurityRulesDisabled(async (context) => {
      const snap = await getDoc(doc(context.firestore(), 'saved_worksheets/ws-1'));
      const data = snap.data() as { name: string };
      expect(data.name).toBe('Güncel Çalışma');
    });
  });
});
