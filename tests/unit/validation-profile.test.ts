import { describe, expect, it } from "vitest";

import { profileUpdateSchema } from "~/lib/validation/profile";

describe("profileUpdateSchema", () => {
  it("uppercases the currency code and nulls out empty optional fields", () => {
    const result = profileUpdateSchema.safeParse({
      display_name: "",
      home_currency: "inr",
      date_format: "YYYY-MM-DD",
      timezone: null,
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        display_name: null,
        home_currency: "INR",
        date_format: "YYYY-MM-DD",
        timezone: null,
      });
    }
  });

  it("rejects a currency code that isn't 3 letters", () => {
    const result = profileUpdateSchema.safeParse({
      display_name: "Gopal",
      home_currency: "US",
      date_format: "YYYY-MM-DD",
      timezone: null,
    });
    expect(result.success).toBe(false);
  });

  it("rejects a date_format outside the allowed set", () => {
    const result = profileUpdateSchema.safeParse({
      display_name: "Gopal",
      home_currency: "USD",
      date_format: "bogus",
      timezone: null,
    });
    expect(result.success).toBe(false);
  });
});
