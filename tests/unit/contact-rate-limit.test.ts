import { describe, expect, it } from 'vitest';
import { createRateLimiter } from '../../src/lib/contact/rate-limit';

describe('createRateLimiter', () => {
  it('allows the limit per window, per key', () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => now });

    expect(limiter.hit('a')).toBe(true);
    expect(limiter.hit('a')).toBe(true);
    expect(limiter.hit('a')).toBe(false);
    expect(limiter.hit('b')).toBe(true);

    now = 999;
    expect(limiter.hit('a')).toBe(false);

    now = 1000;
    expect(limiter.hit('a')).toBe(true);
  });

  it('bounded memory', () => {
    const limiter = createRateLimiter({ limit: 5, windowMs: 60_000, maxKeys: 10_000, now: () => 0 });
    for (let i = 0; i < 20_000; i++) limiter.hit(`203.0.113.${i}`);
    expect(limiter.size()).toBeLessThanOrEqual(10_000);
  });

  it('defaults to 10 000 keys', () => {
    const limiter = createRateLimiter({ limit: 5, windowMs: 60_000, now: () => 0 });
    for (let i = 0; i < 12_000; i++) limiter.hit(`key-${i}`);
    expect(limiter.size()).toBe(10_000);
  });
});
