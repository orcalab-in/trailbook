import { describe, expect, it } from "vitest";

import { offlineInfo } from "~/lib/offline/view-cache";

describe("offlineInfo", () => {
  it("reports not-offline for plain server loader data with no offline field", () => {
    expect(offlineInfo({ trip: { id: "t1" } })).toEqual({
      offline: false,
      cachedAt: null,
    });
  });

  it("reports not-offline when the client loader ran live", () => {
    expect(offlineInfo({ trip: { id: "t1" }, offline: false, cachedAt: null })).toEqual({
      offline: false,
      cachedAt: null,
    });
  });

  it("reports offline with the cached timestamp when serving a cached snapshot", () => {
    expect(
      offlineInfo({
        trip: { id: "t1" },
        offline: true,
        cachedAt: "2026-01-01T00:00:00Z",
      }),
    ).toEqual({ offline: true, cachedAt: "2026-01-01T00:00:00Z" });
  });
});
