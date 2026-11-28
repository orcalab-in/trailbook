import { describe, expect, it } from "vitest";

import { utcToZonedParts, zonedTimeToUtc } from "~/lib/datetime/zoned";

describe("zonedTimeToUtc", () => {
  it("converts a non-DST offset (India, UTC+5:30)", () => {
    expect(zonedTimeToUtc("2027-06-15", "09:00", "Asia/Kolkata").toISOString()).toBe(
      "2027-06-15T03:30:00.000Z",
    );
  });

  it("converts during daylight saving time (New York, UTC-4 in July)", () => {
    expect(zonedTimeToUtc("2027-07-01", "09:00", "America/New_York").toISOString()).toBe(
      "2027-07-01T13:00:00.000Z",
    );
  });

  it("converts outside daylight saving time (New York, UTC-5 in January)", () => {
    expect(zonedTimeToUtc("2027-01-01", "09:00", "America/New_York").toISOString()).toBe(
      "2027-01-01T14:00:00.000Z",
    );
  });
});

describe("utcToZonedParts", () => {
  it("round-trips through zonedTimeToUtc", () => {
    const instant = zonedTimeToUtc("2027-07-01", "09:00", "America/New_York");
    expect(utcToZonedParts(instant, "America/New_York")).toEqual({
      date: "2027-07-01",
      time: "09:00",
    });
  });

  it("formats a known UTC instant in a different zone", () => {
    expect(utcToZonedParts(new Date("2027-06-15T03:30:00Z"), "Asia/Kolkata")).toEqual({
      date: "2027-06-15",
      time: "09:00",
    });
  });
});
