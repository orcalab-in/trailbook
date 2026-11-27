import { describe, expect, it } from "vitest";

import { primaryNavItems } from "~/components/layout/nav-items";

describe("primaryNavItems", () => {
  it("has exactly the 5 primary destinations from the spec", () => {
    expect(primaryNavItems.map((item) => item.label)).toEqual([
      "Home",
      "Trips",
      "Explore",
      "Bucket List",
      "More",
    ]);
  });

  it("has a unique route for every item", () => {
    const paths = primaryNavItems.map((item) => item.to);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
