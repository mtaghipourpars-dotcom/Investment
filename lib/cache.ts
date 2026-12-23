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
 * Cache-first async helper with request coalescing to prevent thundering herds
 * against upstream market providers (TGJU, Navasan, CoinGecko, TSETMC).
 */
export async function cachedFetch<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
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
      // Cache non-null results for full TTL; briefly cache nulls to protect upstream
      const ttlMs = result == null ? Math.min(ttlSeconds, 15) * 1000 : ttlSeconds * 1000;
      cache.set(key, { value: result, expiresAt: Date.now() + ttlMs });
      return result;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}
