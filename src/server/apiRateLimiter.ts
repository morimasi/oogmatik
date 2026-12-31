/**
 * BDMIND - Sunucu API'leri için paylaşımlı kota sınırlayıcı.
 * Kalıcı depo olarak Firestore Admin transaction kovasını kullanır.
 */

import { RateLimiter } from '../services/rateLimiter.js';
import { createAdminQuotaStore } from './quotaStore.js';

export const createServerRateLimiter = (): RateLimiter =>
  new RateLimiter(createAdminQuotaStore());
