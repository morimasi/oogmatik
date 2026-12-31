/**
 * BDMIND - Kalıcı kota deposu (Firebase Admin Firestore)
 *
 * RateLimiter için atomik "oku → doldur → kontrol et → azalt → yaz" kovası.
 * Firestore transaction kullanır; böylece aynı kullanıcının paralel istekleri
 * farklı sunucu örneklerine düşse bile kota tam olarak bir kez tüketilir.
 */

import type { Firestore } from 'firebase-admin/firestore';
import {
  applyTokenRefill,
  RATE_LIMIT_PRESETS,
  type LimitKey,
  type QuotaConsumption,
  type QuotaStore,
  type RateLimitConfig,
} from '../services/rateLimiter.js';
import { getAdminDb } from './firebaseAdmin.js';

const quotaDocPath = (userId: string, limitKey: LimitKey): [string, string] => [
  'user_quotas',
  `${userId}_${limitKey}`,
];

export function createAdminQuotaStore(): QuotaStore {
  return {
    async consume(
      userId: string,
      limitKey: LimitKey,
      config: RateLimitConfig,
      cost: number,
      now: number
    ): Promise<QuotaConsumption | null> {
      const db = getAdminDb();
      if (!db) return null;

      const [collectionName, docId] = quotaDocPath(userId, limitKey);
      const ref = db.collection(collectionName).doc(docId);

      return db.runTransaction(async (transaction) => {
        const snap = await transaction.get(ref);
        const data = snap.exists ? (snap.data() as Record<string, unknown> | undefined) : undefined;

        const storedTokens =
          data && typeof data.tokens === 'number' && Number.isFinite(data.tokens)
            ? data.tokens
            : config.tokens;
        const storedRefill =
          data && typeof data.lastRefill === 'number' && Number.isFinite(data.lastRefill)
            ? data.lastRefill
            : now;

        const refilled = applyTokenRefill(storedTokens, storedRefill, config, now);
        const allowed = refilled.tokens >= cost;
        const remaining = allowed && cost > 0 ? refilled.tokens - cost : refilled.tokens;

        transaction.set(ref, {
          userId,
          limitKey,
          tokens: remaining,
          lastRefill: refilled.lastRefill,
          updatedAt: now,
        });

        return { tokens: remaining, lastRefill: refilled.lastRefill, allowed };
      });
    },

    async reset(userId: string, keys: LimitKey[], now: number): Promise<void> {
      const db = getAdminDb();
      if (!db) return;

      const batch = db.batch();
      for (const key of keys) {
        const [collectionName, docId] = quotaDocPath(userId, key);
        batch.set(db.collection(collectionName).doc(docId), {
          userId,
          limitKey: key,
          tokens: RATE_LIMIT_PRESETS.free[key].tokens,
          lastRefill: now,
          updatedAt: now,
        });
      }
      await batch.commit();
    },
  };
}

export type AdminQuotaFirestore = Firestore;
