/**
 * BDMIND - Worksheets API
 * CRUD operations with permission validation
 *
 * Vercel API endpoint routes:
 * POST   /api/worksheets          - createWorksheet
 * GET    /api/worksheets          - getUserWorksheets
 * GET    /api/worksheets?id=:id   - getWorksheet
 * PUT    /api/worksheets?id=:id   - updateWorksheet
 * DELETE /api/worksheets?id=:id   - deleteWorksheet
 * POST   /api/worksheets?id=:id/share - shareWorksheet
 * GET    /api/worksheets/shared/with-me - getSharedWithMe
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { SavedWorksheet } from '../src/types/core.js';
import type { SingleWorksheetData } from '../src/types/core.js';
import type { StyleSettings } from '../src/types/common.js';
import type { StudentProfile } from '../src/types/student.js';
import { worksheetService } from '../src/services/worksheetService.js';
import { worksheetAdminService } from '../src/server/worksheetAdminService.js';
import { getAdminDb } from '../src/server/firebaseAdmin.js';
import { createServerRateLimiter } from '../src/server/apiRateLimiter.js';
import { permissionService } from '../src/middleware/permissionValidator.js';
import { validateSaveWorksheetRequest } from '../src/utils/schemas.js';
import { toAppError } from '../src/utils/AppError.js';
import { logError } from '../src/utils/errorHandler.js';
import { rbacService } from '../src/services/rbacService.js';
import { RateLimitError } from '../src/utils/AppError.js';
import { corsMiddleware } from '../src/utils/cors.js';


type WorksheetApiService = Pick<
  typeof worksheetService,
  | 'saveWorksheet'
  | 'getUserWorksheets'
  | 'getWorksheetById'
  | 'updateWorksheet'
  | 'deleteWorksheet'
  | 'shareWorksheet'
  | 'getSharedWithMe'
>;

const rateLimiter = createServerRateLimiter();
const getWorksheetApi = (): WorksheetApiService =>
  getAdminDb() ? worksheetAdminService : worksheetService;

/**
 * Main API handler - routes requests to appropriate handler
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> {
  // CORS Security
  if (!corsMiddleware(req, res)) {
    return;
  }

  res.setHeader('Content-Type', 'application/json');

  try {
    const identity = await permissionService.resolveRateLimitIdentity(req);

    try {
      await rateLimiter.enforceLimit(identity.userId, identity.tier, 'apiQuery');
    } catch (error) {
      if (error instanceof RateLimitError) {
        res.status(429).json({ error: { message: error.userMessage, code: error.code } });
        return;
      }
      throw error;
    }

    const { method, query } = req;
    const worksheetId = query.id as string;

    // Route to appropriate handler
    if (method === 'GET' && (query.sharedWithMe || req.url?.includes('/shared/with-me') || req.url?.includes('sharedWithMe'))) {
      return await getSharedWithMe(req, res);
    } else if (method === 'POST' && !query.share) {
      return await createWorksheet(req, res);
    } else if (method === 'GET' && !worksheetId) {
      return await getUserWorksheets(req, res);
    } else if (method === 'GET' && worksheetId) {
      return await getWorksheet(req, res);
    } else if (method === 'PUT' && worksheetId) {
      return await updateWorksheet(req, res);
    } else if (method === 'DELETE' && worksheetId) {
      return await deleteWorksheet(req, res);
    } else if (method === 'POST' && query.share) {
      return await shareWorksheet(req, res);
    } else {
      return res.status(404).json({
        error: { message: 'Endpoint bulunamadı', code: 'NOT_FOUND' },
      });
    }
  } catch (error) {
    const appError = toAppError(error);
    return res.status(appError.httpStatus).json({
      error: { message: appError.userMessage, code: appError.code },
    });
  }
}

/**
 * POST /api/worksheets - Create worksheet
 * Permission: create:worksheet
 */
const createWorksheet = async (req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> => {
  try {
    // 1. Authenticate
    let user;
    try {
      user = await permissionService.authenticate(req);
    } catch {
      return res.status(401).json({
        error: { message: 'Kimlik doğrulama gereklidir', code: 'AUTH_ERROR' },
      });
    }

    // 2. Check permission
    if (!rbacService.hasPermission(user.role, 'activity-studio', 'create')) {
      return res.status(403).json({
        error: { message: 'Bu işlem için izniniz yok', code: 'PERMISSION_DENIED' },
      });
    }

    // 3. Validate input
    const body = req.body as Record<string, unknown>;
    const name = body.name as string;
    const activityType = body.activityType as string as import('../src/types/activity.js').ActivityType;
    const data = body.data;
    const icon = (body.icon as string) || '';
    const category = (body.category as { id: string; title: string }) || { id: '', title: '' };
    const styleSettings = body.styleSettings as StyleSettings | undefined;
    const studentProfile = body.studentProfile as StudentProfile | undefined;
    const studentId = body.studentId as string | undefined;

    try {
      validateSaveWorksheetRequest({
        name,
        activityType,
        worksheetData: data,
        icon,
        category,
      });
    } catch (error) {
      const appError = toAppError(error);
      return res.status(appError.httpStatus).json({
        error: {
          message: appError.userMessage,
          code: appError.code,
        },
      });
    }

    // 4. Save worksheet
    const worksheet = await getWorksheetApi().saveWorksheet(
      user.userId,
      name,
      activityType,
      data as SingleWorksheetData[],
      icon,
      category,
      styleSettings,
      studentProfile,
      studentId
    );

    return res.status(201).json({
      success: true,
      data: worksheet,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const appError = toAppError(error);
    logError(appError, {
      context: 'createWorksheet API',
      path: req.url,
      method: req.method,
    });

    return res.status(appError.httpStatus).json({
      error: {
        message: appError.userMessage,
        code: appError.code,
      },
    });
  }
};

/**
 * GET /api/worksheets - Get user's worksheets
 * Permission: read:worksheet
 */
const getUserWorksheets = async (req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> => {
  try {
    // 1. Authenticate
    let user;
    try {
      user = await permissionService.authenticate(req);
    } catch {
      return res.status(401).json({
        error: { message: 'Kimlik doğrulama gereklidir', code: 'AUTH_ERROR' },
      });
    }

    // 2. Check permission
    if (!rbacService.hasPermission(user.role, 'activity-studio', 'view')) {
      return res.status(403).json({
        error: { message: 'Bu işlem için izniniz yok', code: 'PERMISSION_DENIED' },
      });
    }

    // 3. Parse query parameters
    const page = parseInt((req.query.page as string) || '0');
    const pageSize = parseInt((req.query.pageSize as string) || '20');
    const categoryId = req.query.categoryId as string;

    // 4. Fetch worksheets
    const result = await getWorksheetApi().getUserWorksheets(
      user.userId,
      page,
      pageSize,
      categoryId
    );

    return res.status(200).json({
      success: true,
      data: {
        items: result.items,
        count: result.count,
        page,
        pageSize,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const appError = toAppError(error);
    logError(appError, {
      context: 'getUserWorksheets API',
      path: req.url,
      method: req.method,
    });

    return res.status(appError.httpStatus).json({
      error: {
        message: appError.userMessage,
        code: appError.code,
      },
    });
  }
};

/**
 * GET /api/worksheets/:id - Get single worksheet
 * Permission: read:worksheet
 */
const getWorksheet = async (req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> => {
  try {
    // 1. Authenticate
    let user;
    try {
      user = await permissionService.authenticate(req);
    } catch {
      return res.status(401).json({
        error: { message: 'Kimlik doğrulama gereklidir', code: 'AUTH_ERROR' },
      });
    }

    // 2. Check permission
    if (!rbacService.hasPermission(user.role, 'activity-studio', 'view')) {
      return res.status(403).json({
        error: { message: 'Bu işlem için izniniz yok', code: 'PERMISSION_DENIED' },
      });
    }

    // 3. Get worksheet
    const worksheetId = req.query.id as string;
    const worksheet = await getWorksheetApi().getWorksheetById(worksheetId, user.userId);

    return res.status(200).json({
      success: true,
      data: worksheet,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const appError = toAppError(error);
    logError(appError, {
      context: 'getWorksheet API',
      path: req.url,
      method: req.method,
    });

    return res.status(appError.httpStatus).json({
      error: {
        message: appError.userMessage,
        code: appError.code,
      },
    });
  }
};

/**
 * PUT /api/worksheets/:id - Update worksheet
 * Permission: update:worksheet
 * Owner check: Must be worksheet owner
 */
const updateWorksheet = async (req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> => {
  try {
    // 1. Authenticate
    let user;
    try {
      user = await permissionService.authenticate(req);
    } catch {
      return res.status(401).json({
        error: { message: 'Kimlik doğrulama gereklidir', code: 'AUTH_ERROR' },
      });
    }

    // 2. Check permission
    if (!rbacService.hasPermission(user.role, 'activity-studio', 'edit')) {
      return res.status(403).json({
        error: { message: 'Bu işlem için izniniz yok', code: 'PERMISSION_DENIED' },
      });
    }

    // 3. Update worksheet
    const worksheetId = req.query.id as string;
    const updateData = req.body as Partial<SavedWorksheet>;

    const updated = await getWorksheetApi().updateWorksheet(worksheetId, user.userId, updateData);

    return res.status(200).json({
      success: true,
      data: updated,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const appError = toAppError(error);
    logError(appError, {
      context: 'updateWorksheet API',
      path: req.url,
      method: req.method,
    });

    return res.status(appError.httpStatus).json({
      error: {
        message: appError.userMessage,
        code: appError.code,
      },
    });
  }
};

/**
 * DELETE /api/worksheets/:id - Delete worksheet
 * Permission: delete:worksheet
 * Owner check: Must be worksheet owner
 */
const deleteWorksheet = async (req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> => {
  try {
    // 1. Authenticate
    let user;
    try {
      user = await permissionService.authenticate(req);
    } catch {
      return res.status(401).json({
        error: { message: 'Kimlik doğrulama gereklidir', code: 'AUTH_ERROR' },
      });
    }

    // 2. Check permission
    if (!rbacService.hasPermission(user.role, 'activity-studio', 'delete')) {
      return res.status(403).json({
        error: { message: 'Bu işlem için izniniz yok', code: 'PERMISSION_DENIED' },
      });
    }

    // 3. Delete worksheet
    const worksheetId = req.query.id as string;
    await getWorksheetApi().deleteWorksheet(worksheetId, user.userId);

    return res.status(200).json({
      success: true,
      message: 'Çalışma başarıyla silindi',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const appError = toAppError(error);
    logError(appError, {
      context: 'deleteWorksheet API',
      path: req.url,
      method: req.method,
    });

    return res.status(appError.httpStatus).json({
      error: {
        message: appError.userMessage,
        code: appError.code,
      },
    });
  }
};

/**
 * POST /api/worksheets/:id/share - Share worksheet
 * Permission: share:worksheet
 * Owner check: Must be worksheet owner
 */
const shareWorksheet = async (req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> => {
  try {
    // 1. Authenticate
    let user;
    try {
      user = await permissionService.authenticate(req);
    } catch {
      return res.status(401).json({
        error: { message: 'Kimlik doğrulama gereklidir', code: 'AUTH_ERROR' },
      });
    }

    // 2. Check permission
    if (!rbacService.hasPermission(user.role, 'activity-studio', 'assign')) {
      return res.status(403).json({
        error: { message: 'Bu işlem için izniniz yok', code: 'PERMISSION_DENIED' },
      });
    }

    // 3. Share worksheet
    const worksheetId = req.query.id as string;
    const { recipientId, ownerName } = req.body as { recipientId: string; ownerName: string };

    await getWorksheetApi().shareWorksheet(worksheetId, user.userId, ownerName, recipientId);

    return res.status(200).json({
      success: true,
      message: 'Çalışma başarıyla paylaşıldı',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const appError = toAppError(error);
    logError(appError, {
      context: 'shareWorksheet API',
      path: req.url,
      method: req.method,
    });

    return res.status(appError.httpStatus).json({
      error: {
        message: appError.userMessage,
        code: appError.code,
      },
    });
  }
};

/**
 * GET /api/worksheets/shared/with-me - Get worksheets shared with user
 * Permission: read:worksheet
 */
const getSharedWithMe = async (req: VercelRequest, res: VercelResponse): Promise<VercelResponse | void> => {
  try {
    // 1. Authenticate
    let user;
    try {
      user = await permissionService.authenticate(req);
    } catch {
      return res.status(401).json({
        error: { message: 'Kimlik doğrulama gereklidir', code: 'AUTH_ERROR' },
      });
    }

    // 2. Check permission
    if (!rbacService.hasPermission(user.role, 'activity-studio', 'view')) {
      return res.status(403).json({
        error: { message: 'Bu işlem için izniniz yok', code: 'PERMISSION_DENIED' },
      });
    }

    // 3. Get shared worksheets
    const page = parseInt((req.query.page as string) || '0');
    const pageSize = parseInt((req.query.pageSize as string) || '20');

    const result = await getWorksheetApi().getSharedWithMe(user.userId, page, pageSize);

    return res.status(200).json({
      success: true,
      data: {
        items: result.items,
        count: result.count,
        page,
        pageSize,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const appError = toAppError(error);
    logError(appError, {
      context: 'getSharedWithMe API',
      path: req.url,
      method: req.method,
    });

    return res.status(appError.httpStatus).json({
      error: {
        message: appError.userMessage,
        code: appError.code,
      },
    });
  }
};

