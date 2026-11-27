import { describe, expect, it } from "vitest";

import { tripFormSchema, tripPayloadSchema } from "~/features/trips/schema";

const baseValues = {
  name: "Ladakh road trip",
  description: "",
  status: "idea" as const,
  start_date: "",
  end_date: "",
  dates_tentative: false,
  budget_amount: "",
  budget_currency: "",
  home_timezone: "",
  tags: [],
  destinations: [],
};

describe("tripFormSchema", () => {
  it("accepts a minimal draft trip with everything else blank", () => {
    const result = tripFormSchema.safeParse(baseValues);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toMatchObject({
        name: "Ladakh road trip",
        description: null,
        start_date: null,
        budget_amount: null,
        budget_currency: null,
      });
    }
  });

  it("rejects an empty name", () => {
    const result = tripFormSchema.safeParse({ ...baseValues, name: "" });
    expect(result.success).toBe(false);
  });

  it("rejects an end date before the start date", () => {
    const result = tripFormSchema.safeParse({
      ...baseValues,
      start_date: "2027-06-10",
      end_date: "2027-06-01",
    });
    expect(result.success).toBe(false);
  });

  it("accepts an end date on or after the start date", () => {
    const result = tripFormSchema.safeParse({
      ...baseValues,
      start_date: "2027-06-01",
      end_date: "2027-06-01",
    });
    expect(result.success).toBe(true);
  });

  it("uppercases a valid 3-letter currency code", () => {
    const result = tripFormSchema.safeParse({ ...baseValues, budget_currency: "usd" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.budget_currency).toBe("USD");
  });

  it("rejects a currency code that isn't 3 letters", () => {
    const result = tripFormSchema.safeParse({ ...baseValues, budget_currency: "US" });
    expect(result.success).toBe(false);
  });

  it("rejects a non-numeric budget", () => {
    const result = tripFormSchema.safeParse({ ...baseValues, budget_amount: "lots" });
    expect(result.success).toBe(false);
  });

  it("rejects a negative budget", () => {
    const result = tripFormSchema.safeParse({ ...baseValues, budget_amount: "-5" });
    expect(result.success).toBe(false);
  });

  it("requires a name on every destination but allows city/country to be blank", () => {
    const result = tripFormSchema.safeParse({
      ...baseValues,
      destinations: [{ name: "Leh", city: "", country: "" }],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.destinations).toEqual([
        { name: "Leh", city: null, country: null },
      ]);
    }
  });

  it("rejects a destination with no name", () => {
    const result = tripFormSchema.safeParse({
      ...baseValues,
      destinations: [{ name: "", city: "", country: "" }],
    });
    expect(result.success).toBe(false);
  });
});

describe("tripPayloadSchema", () => {
  it("accepts exactly what tripFormSchema outputs — the client always sends its own output, never raw form values", () => {
    const formResult = tripFormSchema.safeParse({
      ...baseValues,
      budget_amount: "1500",
      budget_currency: "usd",
      destinations: [{ name: "Leh", city: "", country: "India" }],
    });
    expect(formResult.success).toBe(true);
    if (!formResult.success) return;

    const payloadResult = tripPayloadSchema.safeParse(formResult.data);
    expect(payloadResult.success).toBe(true);
  });

  it("rejects an end date before the start date", () => {
    const result = tripPayloadSchema.safeParse({
      ...baseValues,
      description: null,
      start_date: "2027-06-10",
      end_date: "2027-06-01",
      budget_amount: null,
      budget_currency: null,
      home_timezone: null,
    });
    expect(result.success).toBe(false);
  });
});
