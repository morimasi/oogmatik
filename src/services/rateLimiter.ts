/**
 * BDMIND - Rate Limiting Service
 * Token bucket with a pluggable persistent store.
 *
 * Sunucu: Firestore Admin transaction kovası (paralel örneklerde tam kota).
 * İstemci / depo yoksa: yalnızca bellek içi kova (düşük gecikme).
 * Kalıcı depo hata verirse istekler bellek kovasına düşer (kullanılabilirlik).
 */

import { RateLimitError } from '../utils/AppError.js';
import { logWarn } from '../utils/logger.js';

interface TokenBucket {
  tokens: number;           // Mevcut token sayısı
  lastRefill: number;       // Son refill zamanı (timestamp)
  createdAt?: number;
}

export interface RateLimitConfig {
  tokens: number;           // Başlangıç token sayısı
  windowMs: number;         // Zaman penceresi (ms)
}

export interface QuotaSnapshot {
  tokens: number;
  lastRefill: number;
}

export interface QuotaConsumption extends QuotaSnapshot {
  allowed: boolean;
}

/**
 * Kalıcı kota deposu sözleşmesi. `consume` atomik olmalıdır:
 * oku → doldur → kontrol et → azalt → yaz. Depo yapılandırılmadıysa `null` döner.
 */
export interface QuotaStore {
  consume(
    userId: string,
    limitKey: LimitKey,
    config: RateLimitConfig,
    cost: number,
    now: number
  ): Promise<QuotaConsumption | null>;
  reset(userId: string, keys: LimitKey[], now: number): Promise<void>;
}

export const RATE_LIMIT_PRESETS = {
  free: {
    apiGeneration: { tokens: 20, windowMs: 3600000 },    // 20 req/hour
    apiQuery: { tokens: 100, windowMs: 3600000 },        // 100 req/hour
    worksheetSave: { tokens: 50, windowMs: 3600000 },    // 50/hour
    ocrScan: { tokens: 5, windowMs: 3600000 },           // 5/hour
    apiFsProxy: { tokens: 20, windowMs: 3600000 }        // 20/hour
  },
  pro: {
    apiGeneration: { tokens: 200, windowMs: 3600000 },   // 200 req/hour
    apiQuery: { tokens: 1000, windowMs: 3600000 },       // 1000 req/hour
    worksheetSave: { tokens: 500, windowMs: 3600000 },   // 500/hour
    ocrScan: { tokens: 50, windowMs: 3600000 },          // 50/hour
    apiFsProxy: { tokens: 200, windowMs: 3600000 }       // 200/hour
  },
  admin: {
    apiGeneration: { tokens: 10000, windowMs: 3600000 },
    apiQuery: { tokens: 10000, windowMs: 3600000 },
    worksheetSave: { tokens: 10000, windowMs: 3600000 },
    ocrScan: { tokens: 10000, windowMs: 3600000 },
    apiFsProxy: { tokens: 10000, windowMs: 3600000 }
  }
};

export type LimitKey = keyof typeof RATE_LIMIT_PRESETS['free'];
export type UserTier = 'free' | 'pro' | 'admin';

export const ALL_LIMIT_KEYS: LimitKey[] = [
  'apiGeneration',
  'apiQuery',
  'worksheetSave',
  'ocrScan',
  'apiFsProxy',
];

const normalizeTier = (tier: string | undefined): UserTier => {
  if (!tier) return 'free';
  if (tier === 'admin') return 'admin';
  if (tier === 'pro' || tier === 'teacher' || tier === 'parent') return 'pro';
  if (tier === 'free') return 'free';
  return (tier in RATE_LIMIT_PRESETS) ? (tier as UserTier) : 'free';
};

/**
 * Belirli bir anda kova doldurmasını hesaplar (saf fonksiyon).
 * Negatif zaman farkında token yakmaz.
 */
export function applyTokenRefill(
  tokens: number,
  lastRefill: number,
  config: RateLimitConfig,
  now: number
): QuotaSnapshot {
  const elapsed = now - lastRefill;
  if (elapsed <= 0) {
    return { tokens: Math.min(Math.max(tokens, 0), config.tokens), lastRefill };
  }
  if (elapsed >= config.windowMs) {
    return { tokens: config.tokens, lastRefill: now };
  }
  const refillAmount = (elapsed / config.windowMs) * config.tokens;
  return { tokens: Math.min(tokens + refillAmount, config.tokens), lastRefill: now };
}

export class UserQuotaService {
  private static instance: UserQuotaService;

  private constructor() { }

  public static getInstance(): UserQuotaService {
    if (!UserQuotaService.instance) {
      UserQuotaService.instance = new UserQuotaService();
    }
    return UserQuotaService.instance;
  }

  async checkAndConsume(
    userId: string,
    tier: UserTier,
    limitKey: LimitKey,
    cost: number = 1
  ): Promise<{ allowed: boolean; remaining: number; resetAfterMs: number }> {
    return rateLimiter.checkLimit(userId, tier, limitKey, cost);
  }

  async enforce(
    userId: string,
    tier: UserTier,
    limitKey: LimitKey,
    cost: number = 1
  ): Promise<void> {
    return rateLimiter.enforceLimit(userId, tier, limitKey, cost);
  }
}

export class RateLimiter {
  private buckets = new Map<string, Map<LimitKey, TokenBucket>>();
  private store: QuotaStore | null;

  constructor(store: QuotaStore | null = null) {
    this.store = store;
  }

  async check(userId: string, tier: UserTier = 'free', limitKey: LimitKey = 'apiGeneration'): Promise<boolean> {
    const { allowed } = await this.checkLimit(userId, tier, limitKey);
    return allowed;
  }

  async checkLimit(
    userId: string,
    tier: UserTier = 'free',
    limitKey: LimitKey = 'apiGeneration',
    cost: number = 1
  ): Promise<{ allowed: boolean; remaining: number; resetAfterMs: number }> {
    if (!userId) return { allowed: true, remaining: 999, resetAfterMs: 0 };

    const safeTier = normalizeTier(tier);
    const config = RATE_LIMIT_PRESETS[safeTier]?.[limitKey] || RATE_LIMIT_PRESETS.free.apiQuery;
    const now = Date.now();

    if (this.store) {
      try {
        const consumed = await this.store.consume(userId, limitKey, config, cost, now);
        if (consumed) {
          this.mirrorBucket(userId, limitKey, consumed, now);
          return this.toResult(consumed, config, now, consumed.allowed);
        }
      } catch (error: unknown) {
        logWarn('Rate limit quota store failed; using local bucket', {
          userId,
          limitKey,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    const bucket = this.getOrCreateBucket(userId, limitKey, config);
    const refilled = applyTokenRefill(bucket.tokens, bucket.lastRefill, config, now);
    bucket.tokens = refilled.tokens;
    bucket.lastRefill = refilled.lastRefill;

    const allowed = bucket.tokens >= cost;
    if (allowed && cost > 0) {
      bucket.tokens -= cost;
    }

    return this.toResult({ tokens: bucket.tokens, lastRefill: bucket.lastRefill }, config, now, allowed);
  }

  async enforceLimit(
    userId: string,
    tier: UserTier = 'free',
    limitKey: LimitKey = 'apiGeneration',
    cost: number = 1
  ): Promise<void> {
    const { allowed, resetAfterMs } = await this.checkLimit(userId, tier, limitKey, cost);

    if (!allowed) {
      const resetAfterSec = Math.ceil(resetAfterMs / 1000);
      throw new RateLimitError(resetAfterSec, { retryAfter: resetAfterSec });
    }
  }

  getStatus(userId: string, tier: UserTier = 'free', limitKey: LimitKey = 'apiGeneration'): {
    remaining: number;
    total: number;
    resetAfterMs: number;
    resetsAt: Date;
    allowed: boolean;
  } {
    const safeTier = normalizeTier(tier);
    const config = RATE_LIMIT_PRESETS[safeTier]?.[limitKey] || RATE_LIMIT_PRESETS.free.apiGeneration;
    const bucket = this.getOrCreateBucket(userId, limitKey, config);
    const now = Date.now();

    const refilled = applyTokenRefill(bucket.tokens, bucket.lastRefill, config, now);
    bucket.tokens = refilled.tokens;
    bucket.lastRefill = refilled.lastRefill;

    const timeSinceRefill = now - bucket.lastRefill;
    const resetAfterMs = Math.max(0, config.windowMs - timeSinceRefill);
    const resetsAt = new Date(bucket.lastRefill + config.windowMs);

    return {
      remaining: Math.floor(bucket.tokens),
      total: config.tokens,
      resetAfterMs,
      resetsAt,
      allowed: bucket.tokens > 0
    };
  }

  reset(userId: string, limitKey?: LimitKey): void {
    if (limitKey) {
      const userBuckets = this.buckets.get(userId);
      if (userBuckets) {
        userBuckets.delete(limitKey);
      }
    } else {
      this.buckets.delete(userId);
    }

    if (this.store) {
      const keys = limitKey ? [limitKey] : ALL_LIMIT_KEYS;
      this.store.reset(userId, keys, Date.now()).catch((error: unknown) => {
        logWarn('Rate limit quota reset sync failed', {
          userId,
          error: error instanceof Error ? error.message : String(error),
        });
      });
    }
  }

  private toResult(
    snapshot: QuotaSnapshot,
    config: RateLimitConfig,
    now: number,
    allowed: boolean
  ): { allowed: boolean; remaining: number; resetAfterMs: number } {
    const remaining = Math.max(0, Math.floor(snapshot.tokens));
    const resetAfterMs = Math.max(0, config.windowMs - Math.max(0, now - snapshot.lastRefill));
    return { allowed, remaining, resetAfterMs };
  }

  private mirrorBucket(
    userId: string,
    limitKey: LimitKey,
    snapshot: QuotaSnapshot,
    now: number
  ): void {
    if (!this.buckets.has(userId)) {
      this.buckets.set(userId, new Map());
    }
    this.buckets.get(userId)!.set(limitKey, {
      tokens: snapshot.tokens,
      lastRefill: snapshot.lastRefill,
      createdAt: now,
    });
  }

  private getOrCreateBucket(
    userId: string,
    limitKey: LimitKey,
    config: RateLimitConfig
  ): TokenBucket {
    if (!this.buckets.has(userId)) {
      this.buckets.set(userId, new Map());
    }

    const userBuckets = this.buckets.get(userId)!;

    if (!userBuckets.has(limitKey)) {
      const now = Date.now();
      userBuckets.set(limitKey, {
        tokens: config.tokens,
        lastRefill: now,
        createdAt: now
      });
    }

    return userBuckets.get(limitKey)!;
  }
}

export const quotaService = UserQuotaService.getInstance();
export const rateLimiter = new RateLimiter();
export const enforceRateLimit = (userId: string, tier: UserTier, limitKey: LimitKey, cost: number = 1) =>
    rateLimiter.enforceLimit(userId, tier, limitKey, cost);
