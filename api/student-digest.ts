import { z } from 'zod';
import { buildPositiveParentDigest } from '../src/services/parentNotificationService';
import { defineStudentAbilityFor, PlatformRole } from '../src/services/studentRbac';
import { AppError } from '../src/utils/AppError';

const DigestRequestSchema = z.object({
  studentFirstName: z.string().min(1, 'Öğrenci adı gerekli'),
  completedActivitiesCount: z.number().int().min(0),
  highlightSkill: z.string().min(1, 'Öne çıkan beceri gerekli'),
  role: z.enum(['admin', 'teacher', 'parent', 'student']).default('teacher'),
});

import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: { message: 'Yalnızca POST desteklenir.', code: 'METHOD_NOT_ALLOWED' },
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const parsed = DigestRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('Geçersiz istek verisi.', 'VALIDATION_ERROR', 400, parsed.error.flatten());
    }

    const ability = defineStudentAbilityFor(parsed.data.role as PlatformRole);
    if (!ability.can('read', 'Analytics')) {
      throw new AppError('Bu işlem için yetkiniz yok.', 'FORBIDDEN', 403);
    }

    const digest = buildPositiveParentDigest(
      parsed.data.studentFirstName,
      parsed.data.completedActivitiesCount,
      parsed.data.highlightSkill
    );

    return res.status(200).json({
      success: true,
      data: digest,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    if (err instanceof AppError) {
      return res.status(err.httpStatus).json({
        success: false,
        error: { message: err.userMessage, code: err.code },
        timestamp: new Date().toISOString(),
      });
    }
    return res.status(500).json({
      success: false,
      error: { message: 'Beklenmeyen bir sunucu hatası oluştu.', code: 'INTERNAL_ERROR' },
      timestamp: new Date().toISOString(),
    });
  }
}
