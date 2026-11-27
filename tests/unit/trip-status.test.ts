import { describe, expect, it } from "vitest";

import { bucketTrips, isPastTrip } from "~/features/trips/trip-status";

const today = new Date("2027-06-15T12:00:00Z");

describe("isPastTrip", () => {
  it("is past once status is completed, regardless of dates", () => {
    expect(
      isPastTrip(
        {
          status: "completed",
          start_date: "2027-07-01",
          end_date: null,
          archived_at: null,
        },
        today,
      ),
    ).toBe(true);
  });

  it("is past when end_date is before today", () => {
    expect(
      isPastTrip(
        {
          status: "planning",
          start_date: null,
          end_date: "2027-06-01",
          archived_at: null,
        },
        today,
      ),
    ).toBe(true);
  });

  it("is not past when end_date is today or later", () => {
    expect(
      isPastTrip(
        {
          status: "planning",
          start_date: null,
          end_date: "2027-06-15",
          archived_at: null,
        },
        today,
      ),
    ).toBe(false);
  });

  it("falls back to start_date when end_date is unset", () => {
    expect(
      isPastTrip(
        { status: "idea", start_date: "2027-01-01", end_date: null, archived_at: null },
        today,
      ),
    ).toBe(true);
  });

  it("is not past when no dates are set and status isn't completed", () => {
    expect(
      isPastTrip(
        { status: "idea", start_date: null, end_date: null, archived_at: null },
        today,
      ),
    ).toBe(false);
  });
});

describe("bucketTrips", () => {
  const trips = [
    {
      id: "a",
      status: "idea",
      start_date: "2027-08-01",
      end_date: null,
      archived_at: null,
    },
    {
      id: "b",
      status: "completed",
      start_date: "2027-01-01",
      end_date: null,
      archived_at: null,
    },
    {
      id: "c",
      status: "planning",
      start_date: null,
      end_date: null,
      archived_at: "2027-01-01",
    },
  ];

  it("returns only archived trips for the archived filter, regardless of dates", () => {
    expect(bucketTrips(trips, "archived", today).map((t) => t.id)).toEqual(["c"]);
  });

  it("excludes archived trips from active and past", () => {
    const active = bucketTrips(trips, "active", today).map((t) => t.id);
    const past = bucketTrips(trips, "past", today).map((t) => t.id);
    expect(active).not.toContain("c");
    expect(past).not.toContain("c");
  });

  it("splits non-archived trips into active and past", () => {
    expect(bucketTrips(trips, "active", today).map((t) => t.id)).toEqual(["a"]);
    expect(bucketTrips(trips, "past", today).map((t) => t.id)).toEqual(["b"]);
  });
});
