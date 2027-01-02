/**
 * BDMIND - User PaperSize API
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';

import { logError } from '../../src/utils/logger.js';
import { permissionService } from '../../src/middleware/permissionValidator.js';
import { createServerRateLimiter } from '../../src/server/apiRateLimiter.js';
import { RateLimitError } from '../../src/utils/AppError.js';
import { corsMiddleware } from '../../src/utils/cors.js';

let cachedRateLimiter: ReturnType<typeof createServerRateLimiter> | null = null;
const getRateLimiter = () => {
  if (cachedRateLimiter) return cachedRateLimiter;
  try {
    cachedRateLimiter = createServerRateLimiter();
  } catch {
    cachedRateLimiter = null;
  }
  return cachedRateLimiter;
};
const VALID_PAPER_SIZES = ['A4', 'Letter', 'Legal', 'Extreme_Yatay', 'Extreme_Dikey'] as const;
type PaperSize = (typeof VALID_PAPER_SIZES)[number];

// In-memory persistence (serverless cold-start'lar arasında sıfırlanır).
// Kullanıcı tercihleri aynı instance içinde korunur; kalıcı depolama için
// Firestore entegrasyonu bir sonraki iterasyonda planlanmaktadır.
const paperSizeStore = new Map<string, PaperSize>();

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS: whitelist tabanlı doğrulama, preflight ve güvenlik başlıkları
  if (!corsMiddleware(req, res)) {
    return;
  }

  try {
    res.setHeader('Content-Type', 'application/json');

    // Identify user (doğrulanmış token veya istemci IP'si)
    let userId = 'anonymous';
    let tier: Awaited<ReturnType<typeof permissionService.resolveRateLimitIdentity>>['tier'] | undefined;
    try {
      const identity = await permissionService.resolveRateLimitIdentity(req);
      userId = identity.userId || 'anonymous';
      tier = identity.tier;
    } catch {
      const forwarded = req.headers?.['x-forwarded-for'];
      userId =
        typeof forwarded === 'string'
          ? forwarded.split(',')[0].trim() || 'anonymous'
          : 'anonymous';
    }

    // Rate Limiting - with fallback to avoid 500 errors
    try {
      const limiter = getRateLimiter();
      if (limiter) {
        await limiter.enforceLimit(userId, tier, 'apiQuery');
      }
    } catch (error) {
      // RateLimitError -> 429, herhangi hata -> fallback to localStorage
      if (error instanceof RateLimitError) {
        return res.status(429).json({
          success: false,
          error: { message: error.userMessage, code: error.code },
        });
      }
      // Continue without server validation - use localStorage fallback
    }

    const key = `user:${userId}:paperSize`;

    // GET Handler
    if (req.method === 'GET') {
      const size = paperSizeStore.get(key) || 'A4';
      return res.status(200).json({ paperSize: size });
    }

    // POST Handler
    if (req.method === 'POST') {
      const body = (req.body || {}) as { paperSize?: string };
      const paperSize = body.paperSize as string;

      if (!paperSize || !(VALID_PAPER_SIZES as readonly string[]).includes(paperSize)) {
        return res.status(400).json({
          success: false,
          error: 'Hatalı kağıt boyutu',
          received: paperSize,
          allowed: VALID_PAPER_SIZES,
        });
      }

      paperSizeStore.set(key, paperSize as PaperSize);
      return res.status(200).json({
        success: true,
        paperSize,
        message: 'Tercih kaydedildi',
      });
    }

    return res.status(405).json({ success: false, error: 'Yöntem izni yok' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Bilinmeyen sunucu hatası';
    logError('[PaperSize API] Hata', { message });
    return res.status(500).json({
      success: false,
      error: 'Sunucu hatası',
      message,
    });
  }
}
