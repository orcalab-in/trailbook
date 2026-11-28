import { viewCacheStore } from "./db";

interface CachedView<T> {
  key: string;
  data: T;
  cachedAt: string;
}

export async function putCachedView<T>(key: string, data: T): Promise<void> {
  await viewCacheStore.put<CachedView<T>>({
    key,
    data,
    cachedAt: new Date().toISOString(),
  });
}

export async function getCachedView<T>(
  key: string,
): Promise<{ data: T; cachedAt: string } | null> {
  const record = await viewCacheStore.get<CachedView<T>>(key);
  return record ? { data: record.data, cachedAt: record.cachedAt } : null;
}

/** One cache key per trip-scoped page, so each page's cached snapshot
 * doesn't collide with another's or another trip's. Centralized here so
 * the route's own `clientLoader` and any background warm-up code never
 * drift apart on the key format. */
export const viewCacheKeys = {
  session: () => "session",
  tripOverview: (tripId: string) => `trip-overview:${tripId}`,
  itinerary: (tripId: string) => `itinerary:${tripId}`,
  checklist: (tripId: string) => `checklist:${tripId}`,
  packing: (tripId: string) => `packing:${tripId}`,
};

/** Runs a route's `serverLoader`, caching the result for offline reuse
 * on success. On failure (offline, or any other network error) falls
 * back to the last cached snapshot, labeled with when it was cached —
 * never silently replayed as if it were live (spec section 10 / the
 * `.data`-caching trap documented in DECISIONS.md M7-04). Throws a 503
 * if there's no cached snapshot to fall back to yet. */
export type WithOfflineInfo<T> = T &
  ({ offline: false; cachedAt: null } | { offline: true; cachedAt: string });

/** A route with both `loader` and `clientLoader` (no `hydrate`) gets a
 * `loaderData` type that's a union: the plain server shape on first
 * render, `WithOfflineInfo<T>` on later client navigations. Destructure
 * shared fields straight off `loaderData` (TS allows that across a
 * union), and read the offline-specific ones through this — `"offline"
 * in loaderData` is what lets TS narrow the union at all. */
export function offlineInfo<T extends object>(
  loaderData: T | WithOfflineInfo<T>,
): { offline: boolean; cachedAt: string | null } {
  return "offline" in loaderData && loaderData.offline
    ? { offline: true, cachedAt: loaderData.cachedAt }
    : { offline: false, cachedAt: null };
}

export async function loadWithOfflineFallback<T extends object>(
  key: string,
  serverLoader: () => Promise<T>,
): Promise<WithOfflineInfo<T>> {
  try {
    const data = await serverLoader();
    await putCachedView(key, data);
    return { ...data, offline: false, cachedAt: null };
  } catch (error) {
    const cached = await getCachedView<T>(key);
    if (!cached) throw error;
    return { ...cached.data, offline: true, cachedAt: cached.cachedAt };
  }
}
