import { ENV } from "./env";

type MemoryCacheEntry = { value: string; expiresAt: number };

const memoryCache = new Map<string, MemoryCacheEntry>();
const MAX_MEMORY_CACHE_ENTRIES = 1_000;

export function isRedisConfigured(): boolean {
  return false;
}

function pruneMemoryCache(now = Date.now()) {
  memoryCache.forEach((entry, key) => {
    if (entry.expiresAt <= now) memoryCache.delete(key);
  });

  while (memoryCache.size > MAX_MEMORY_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    memoryCache.delete(oldestKey);
  }
}

function memoryGet(key: string): string | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value;
}

function memorySet(key: string, value: string, ttlSeconds: number) {
  memoryCache.delete(key);
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + Math.max(1, Math.floor(ttlSeconds)) * 1_000,
  });
  if (memoryCache.size > MAX_MEMORY_CACHE_ENTRIES) pruneMemoryCache();
}

export async function redisGet(key: string): Promise<string | null> {
  return memoryGet(key);
}

export async function redisSet(
  key: string,
  value: string,
  ttlSeconds: number
): Promise<boolean> {
  memorySet(key, value, ttlSeconds);
  return true;
}

export async function redisDelete(key: string): Promise<boolean> {
  memoryCache.delete(key);
  return true;
}

export async function redisExists(key: string): Promise<boolean> {
  return memoryGet(key) !== null;
}

export async function closeRedis(): Promise<void> {
  memoryCache.clear();
}

export function redisKey(...parts: string[]): string {
  return [ENV.appId, ...parts]
    .map(part => part.replace(/[^a-zA-Z0-9:_-]/g, "_"))
    .join(":");
}

export function getRedisStatus() {
  return {
    configured: false,
    ready: false,
    memoryEntries: memoryCache.size,
  };
}
