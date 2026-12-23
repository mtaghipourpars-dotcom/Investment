const g = globalThis as typeof globalThis & {
  __bpCache?: Map<string, { value: unknown; expiresAt: number }>;
  __bpInflight?: Map<string, Promise<unknown>>;
};

function getCache() {
  if (!g.__bpCache) g.__bpCache = new Map();
  return g.__bpCache;
}

function getInflight() {
  if (!g.__bpInflight) g.__bpInflight = new Map();
  return g.__bpInflight;
}

/**
 * Cache-first async helper with request coalescing and configurable negative TTL
 * so unreachable upstream providers (e.g. Iran-IP-only TSETMC) don't repeatedly stall SSR.
 */
export async function cachedFetch<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
  negativeTtlSeconds = 300
): Promise<T> {
  const now = Date.now();
  const cache = getCache();
  const hit = cache.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const inflight = getInflight();
  const pending = inflight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = loader()
    .then((result) => {
      const ttlMs = (result == null ? negativeTtlSeconds : ttlSeconds) * 1000;
      cache.set(key, { value: result, expiresAt: Date.now() + ttlMs });
      return result;
    })
    .catch(() => {
      cache.set(key, { value: null, expiresAt: Date.now() + negativeTtlSeconds * 1000 });
      return null as T;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}
