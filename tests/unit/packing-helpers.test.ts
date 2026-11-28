import { describe, expect, it } from "vitest";

import {
  groupPackingByCategory,
  summarizePacking,
} from "~/features/packing/packing-helpers";

describe("groupPackingByCategory", () => {
  it("groups by the fixed category order and sorts items by name", () => {
    const groups = groupPackingByCategory([
      { id: "1", category: "electronics", status: "not_packed", name: "Charger" },
      { id: "2", category: "clothing", status: "packed", name: "Socks" },
      { id: "3", category: "clothing", status: "not_packed", name: "Jacket" },
    ]);

    // "clothing" comes before "electronics" in PACKING_CATEGORIES.
    expect(groups.map((g) => g.category)).toEqual(["clothing", "electronics"]);
    const [clothingGroup] = groups;
    expect(clothingGroup?.items.map((i) => i.name)).toEqual(["Jacket", "Socks"]);
    expect(clothingGroup?.packedCount).toBe(1);
    expect(clothingGroup?.totalCount).toBe(2);
  });
});

describe("summarizePacking", () => {
  it("computes a rounded packed percentage", () => {
    const summary = summarizePacking([
      { id: "1", category: "gear", status: "packed", name: "Tent" },
      { id: "2", category: "gear", status: "not_packed", name: "Stove" },
      { id: "3", category: "gear", status: "not_packed", name: "Mat" },
    ]);
    expect(summary).toEqual({ totalCount: 3, packedCount: 1, percentPacked: 33 });
  });

  it("is 0% packed for an empty list, not NaN", () => {
    expect(summarizePacking([])).toEqual({
      totalCount: 0,
      packedCount: 0,
      percentPacked: 0,
    });
  });
});
