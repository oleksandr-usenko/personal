export interface RateLimiter {
  /** Counts one request for `key`; true when it is allowed. */
  hit(key: string): boolean;
  size(): number;
}

/**
 * A fixed window per key, kept in memory. The map holds at most `maxKeys` entries: when it is full, the key whose
 * window started longest ago is dropped, so a flood of distinct addresses can't grow memory without bound.
 */
export function createRateLimiter(opts: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
}): RateLimiter {
  const { limit, windowMs, maxKeys = 10_000, now = Date.now } = opts;
  // Insertion order is window-start order: a key is deleted and re-added whenever its window restarts.
  const windows = new Map<string, { start: number; count: number }>();

  return {
    hit(key) {
      const time = now();
      const current = windows.get(key);
      if (current && time - current.start < windowMs) {
        if (current.count >= limit) return false;
        current.count += 1;
        return true;
      }

      windows.delete(key);
      if (windows.size >= maxKeys) {
        const oldest = windows.keys().next();
        if (!oldest.done) windows.delete(oldest.value);
      }
      windows.set(key, { start: time, count: 1 });
      return limit >= 1;
    },
    size: () => windows.size,
  };
}
