import { describe, it, expect, vi } from 'vitest';
import {
  RateLimiter,
  applyTokenRefill,
  RATE_LIMIT_PRESETS,
  type LimitKey,
  type QuotaConsumption,
  type QuotaStore,
  type RateLimitConfig,
} from '../src/services/rateLimiter.js';

/** İki ayrı sunucu örneği gibi davranan limiters paylaşılan tek depoyu kullanır. */
const createSharedStore = () => {
  const state = new Map<string, { tokens: number; lastRefill: number }>();
  let consumeCalls = 0;
  let resetCalls = 0;
  const resetKeys: LimitKey[][] = [];

  const store: QuotaStore = {
    async consume(
      userId: string,
      limitKey: LimitKey,
      config: RateLimitConfig,
      cost: number,
      now: number
    ): Promise<QuotaConsumption | null> {
      consumeCalls += 1;
      const key = `${userId}_${limitKey}`;
      const current = state.get(key);
      const refilled = applyTokenRefill(
        current?.tokens ?? config.tokens,
        current?.lastRefill ?? now,
        config,
        now
      );
      const allowed = refilled.tokens >= cost;
      const tokens = allowed && cost > 0 ? refilled.tokens - cost : refilled.tokens;
      state.set(key, { tokens, lastRefill: refilled.lastRefill });
      return { tokens, lastRefill: refilled.lastRefill, allowed };
    },
    async reset(userId: string, keys: LimitKey[], now: number): Promise<void> {
      resetCalls += 1;
      resetKeys.push(keys);
      for (const key of keys) {
        state.set(`${userId}_${key}`, {
          tokens: RATE_LIMIT_PRESETS.free[key].tokens,
          lastRefill: now,
        });
      }
    },
  };

  return {
    store,
    state,
    get consumeCalls() {
      return consumeCalls;
    },
    get resetCalls() {
      return resetCalls;
    },
    resetKeys,
  };
};

describe('RateLimiter persistent store', () => {
  it('enforces one exact quota across two independent limiter instances', async () => {
    const shared = createSharedStore();
    const instanceA = new RateLimiter(shared.store);
    const instanceB = new RateLimiter(shared.store);

    for (let i = 0; i < 20; i += 1) {
      const limiter = i % 2 === 0 ? instanceA : instanceB;
      const result = await limiter.checkLimit('user-shared', 'free', 'apiGeneration', 1);
      expect(result.allowed).toBe(true);
    }

    const denied = await instanceA.checkLimit('user-shared', 'free', 'apiGeneration', 1);
    expect(denied.allowed).toBe(false);
    expect(denied.remaining).toBe(0);
    expect(shared.consumeCalls).toBe(21);
  });

  it('does not consume tokens when the request is denied', async () => {
    const shared = createSharedStore();
    shared.state.set('user-denied_apiGeneration', { tokens: 0.5, lastRefill: Date.now() });
    const limiter = new RateLimiter(shared.store);

    const first = await limiter.checkLimit('user-denied', 'free', 'apiGeneration', 1);
    const second = await limiter.checkLimit('user-denied', 'free', 'apiGeneration', 1);

    expect(first.allowed).toBe(false);
    expect(second.allowed).toBe(false);
  });

  it('falls back to the local bucket when the store throws', async () => {
    const failingStore: QuotaStore = {
      consume: vi.fn(async () => {
        throw new Error('firestore unavailable');
      }),
      reset: vi.fn(async () => {
        throw new Error('firestore unavailable');
      }),
    };
    const limiter = new RateLimiter(failingStore);

    const result = await limiter.checkLimit('user-fallback', 'free', 'apiGeneration', 1);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(19);
    expect(failingStore.consume).toHaveBeenCalledTimes(1);
  });

  it('falls back to the local bucket when the store is not configured', async () => {
    const unconfiguredStore: QuotaStore = {
      consume: vi.fn(async () => null),
      reset: vi.fn(async () => undefined),
    };
    const limiter = new RateLimiter(unconfiguredStore);

    const result = await limiter.checkLimit('user-unconfigured', 'free', 'apiGeneration', 1);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(19);
  });

  it('propagates reset to the store', async () => {
    const shared = createSharedStore();
    shared.state.set('user-reset_apiGeneration', { tokens: 0, lastRefill: Date.now() });
    const limiter = new RateLimiter(shared.store);

    limiter.reset('user-reset', 'apiGeneration');

    expect(shared.resetCalls).toBe(1);
    expect(shared.resetKeys[0]).toEqual(['apiGeneration']);
    // Fire-and-forget: depo çağrısının tamamlanmasını bekle
    await Promise.resolve();
    const afterReset = await limiter.checkLimit('user-reset', 'free', 'apiGeneration', 1);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(19);
  });
});

describe('applyTokenRefill', () => {
  const config: RateLimitConfig = { tokens: 10, windowMs: 1000 };

  it('refills fully after the window', () => {
    expect(applyTokenRefill(2, 0, config, 1000)).toEqual({ tokens: 10, lastRefill: 1000 });
  });

  it('refills proportionally inside the window', () => {
    const result = applyTokenRefill(2, 0, config, 500);
    expect(result.tokens).toBe(7);
    expect(result.lastRefill).toBe(500);
  });

  it('does not burn tokens on negative elapsed time', () => {
    const result = applyTokenRefill(4, 2000, config, 1000);
    expect(result.tokens).toBe(4);
    expect(result.lastRefill).toBe(2000);
  });
});
