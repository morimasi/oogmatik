import type { VercelRequest, VercelResponse } from '@vercel/node';
import { progressService } from '../src/services/progressService.js';
import { progressAdminService } from '../src/server/progressAdminService.js';
import { getAdminDb } from '../src/server/firebaseAdmin.js';
import { createServerRateLimiter } from '../src/server/apiRateLimiter.js';
import type { ActivityCompletion } from '../src/types/progress.js';
import { permissionService } from '../src/middleware/permissionValidator.js';
import type { PermissionModule, PermissionAction } from '../src/types/rbac-advanced.js';
import { validateActivityCompletionRequest } from '../src/utils/schemas.js';
import { AuthorizationError, toAppError } from '../src/utils/AppError.js';
import { logError } from '../src/utils/errorHandler.js';
import { rbacService } from '../src/services/rbacService.js';
import { corsMiddleware } from '../src/utils/cors.js';
import { db, doc, getDoc } from '../src/services/firebaseClient.js';

const rateLimiter = createServerRateLimiter();
const ADMIN_ROLES: ReadonlySet<string> = new Set(['admin', 'superadmin']);

interface StudentAccessFields {
  teacherId?: unknown;
  assignedTeachers?: unknown;
}

const hasTeacherAccess = (data: StudentAccessFields, userId: string): boolean =>
  data.teacherId === userId ||
  (Array.isArray(data.assignedTeachers) && data.assignedTeachers.includes(userId));

/**
 * Öğrenci ilerlemesine erişim yetkisini doğrular.
 * firestore.rules içindeki students/{studentId} kuralıyla aynı mantık:
 * yönetici, öğrencinin kendisi veya öğrenciye atanmış öğretmen erişebilir.
 */
async function assertStudentAccess(userId: string, role: string, studentId: string): Promise<void> {
  if (ADMIN_ROLES.has(role)) return;
  if (userId === studentId) return;

  if (role === 'teacher') {
    const adminDb = getAdminDb();
    if (adminDb) {
      const snap = await adminDb.doc(`students/${studentId}`).get();
      if (snap.exists) {
        const data = (snap.data() ?? {}) as StudentAccessFields;
        if (hasTeacherAccess(data, userId)) return;
      }
    } else {
      const snap = await getDoc(doc(db, 'students', studentId));
      if (snap.exists()) {
        const data = snap.data() as StudentAccessFields;
        if (hasTeacherAccess(data, userId)) return;
      }
    }
  }

  throw new AuthorizationError('Bu öğrencinin ilerleme verisine erişim yetkiniz yok');
}

/**
 * Öğrenci İlerleme API'si
 * GET  /api/progress?studentId=:id - snapshot getirir
 * POST /api/progress - yeni aktivite tamamlama kaydı ekler
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> {
  if (!corsMiddleware(req, res)) return;
  res.setHeader('Content-Type', 'application/json');

  try {
    const { method, query } = req;
    const identity = await permissionService.resolveRateLimitIdentity(req);

    await rateLimiter.enforceLimit(identity.userId, identity.tier, 'apiQuery');

    const progress = getAdminDb() ? progressAdminService : progressService;

    if (method === 'GET') {
      const studentId = query.studentId as string;
      if (!studentId) {
        return res.status(400).json({ error: { message: 'studentId gereklidir', code: 'BAD_REQUEST' } });
      }

      const user = await permissionService.authenticate(req);
      await assertStudentAccess(user.userId, user.role, studentId);

      const snapshot = await progress.getStudentProgress(studentId);
      return res.status(200).json({ success: true, data: snapshot, timestamp: new Date().toISOString() });

    } else if (method === 'POST') {
      const user = await permissionService.authenticate(req);
      if (!rbacService.hasPermission(user.role, 'activity-studio' as PermissionModule, 'update' as PermissionAction)) {
        return res.status(403).json({ error: { message: 'Bu işlem için yetkiniz yok', code: 'PERMISSION_DENIED' } });
      }

      const validation = validateActivityCompletionRequest(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: { message: 'Geçersiz ilerleme verisi', code: 'BAD_REQUEST', details: validation.errors } });
      }
      const completionData = req.body as ActivityCompletion;
      await assertStudentAccess(user.userId, user.role, completionData.studentId);
      await progress.logActivityCompletion(completionData);

      return res.status(201).json({ success: true, message: 'İlerleme kaydedildi', timestamp: new Date().toISOString() });

    } else {
      return res.status(405).json({ error: { message: 'Method Not Allowed', code: 'METHOD_NOT_ALLOWED' } });
    }
  } catch (error) {
    const appError = toAppError(error);
    logError(appError, { context: 'api/progress', path: req.url });
    return res.status(appError.httpStatus).json({
      error: { message: appError.userMessage, code: appError.code }
    });
  }
}
