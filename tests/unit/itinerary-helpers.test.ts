import { describe, expect, it } from "vitest";

import {
  findOverlappingIds,
  groupItemsByDay,
  listTripDays,
  summarizeDay,
} from "~/features/itinerary/itinerary-helpers";

describe("listTripDays", () => {
  it("lists every day in the trip range, inclusive", () => {
    expect(listTripDays([], "2027-06-01", "2027-06-03")).toEqual([
      "2027-06-01",
      "2027-06-02",
      "2027-06-03",
    ]);
  });

  it("includes an item's day even if it falls outside the trip range", () => {
    expect(
      listTripDays([{ day_date: "2027-07-01" }], "2027-06-01", "2027-06-02"),
    ).toEqual(["2027-06-01", "2027-06-02", "2027-07-01"]);
  });

  it("falls back to only the days items use when the trip has no dates", () => {
    expect(listTripDays([{ day_date: "2027-06-05" }], null, null)).toEqual([
      "2027-06-05",
    ]);
  });
});

describe("groupItemsByDay", () => {
  const items = [
    { id: "a", day_date: "2027-06-01", sequence_order: 1 },
    { id: "b", day_date: "2027-06-01", sequence_order: 0 },
    { id: "c", day_date: null, sequence_order: 0 },
  ];

  it("buckets items by day, sorted by sequence_order, with an unscheduled bucket", () => {
    const grouped = groupItemsByDay(items, ["2027-06-01", "2027-06-02"]);
    expect(grouped).toEqual([
      { day: "2027-06-01", items: [items[1], items[0]] },
      { day: "2027-06-02", items: [] },
      { day: null, items: [items[2]] },
    ]);
  });
});

describe("findOverlappingIds", () => {
  it("flags two items whose time ranges intersect", () => {
    const ids = findOverlappingIds([
      { id: "a", start_at: "2027-06-01T09:00:00Z", end_at: "2027-06-01T11:00:00Z" },
      { id: "b", start_at: "2027-06-01T10:00:00Z", end_at: "2027-06-01T12:00:00Z" },
    ]);
    expect(ids).toEqual(new Set(["a", "b"]));
  });

  it("does not flag adjacent, non-overlapping items", () => {
    const ids = findOverlappingIds([
      { id: "a", start_at: "2027-06-01T09:00:00Z", end_at: "2027-06-01T10:00:00Z" },
      { id: "b", start_at: "2027-06-01T10:00:00Z", end_at: "2027-06-01T11:00:00Z" },
    ]);
    expect(ids.size).toBe(0);
  });

  it("ignores items with no start_at", () => {
    const ids = findOverlappingIds([
      { id: "a", start_at: null, end_at: null },
      { id: "b", start_at: null, end_at: null },
    ]);
    expect(ids.size).toBe(0);
  });
});

describe("summarizeDay", () => {
  it("counts items and sums cost estimates per currency", () => {
    expect(
      summarizeDay([
        { cost_estimate: 10, cost_currency: "USD" },
        { cost_estimate: 5, cost_currency: "USD" },
        { cost_estimate: 20, cost_currency: "INR" },
        { cost_estimate: null, cost_currency: null },
      ]),
    ).toEqual({
      activityCount: 4,
      costsByCurrency: { USD: 15, INR: 20 },
    });
  });
});
