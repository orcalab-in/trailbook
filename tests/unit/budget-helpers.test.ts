import { describe, expect, it } from "vitest";

import {
  computeCategoryBreakdown,
  computeDailySpend,
  summarizeBudget,
} from "~/features/budget/budget-helpers";

describe("summarizeBudget", () => {
  it("sums actual+reimbursable separately from planned, excludes void", () => {
    const summary = summarizeBudget(
      1000,
      "USD",
      [{ category: "food", amount: 200 }],
      [
        {
          amount: 100,
          currency: "USD",
          category: "food",
          status: "actual",
          expense_at: "2027-06-01T10:00:00Z",
        },
        {
          amount: 50,
          currency: "USD",
          category: "food",
          status: "reimbursable",
          expense_at: "2027-06-01T10:00:00Z",
        },
        {
          amount: 300,
          currency: "USD",
          category: "flights",
          status: "planned",
          expense_at: "2027-06-02T10:00:00Z",
        },
        {
          amount: 9999,
          currency: "USD",
          category: "other",
          status: "void",
          expense_at: "2027-06-03T10:00:00Z",
        },
      ],
    );
    expect(summary.actualTotal).toBe(150);
    expect(summary.plannedTotal).toBe(300);
    expect(summary.allocatedTotal).toBe(200);
    expect(summary.remaining).toBe(550);
    expect(summary.otherCurrencyTotals).toEqual({});
  });

  it("keeps expenses in another currency separate rather than converting them", () => {
    const summary = summarizeBudget(
      1000,
      "USD",
      [],
      [
        {
          amount: 500,
          currency: "INR",
          category: "food",
          status: "actual",
          expense_at: "2027-06-01T10:00:00Z",
        },
      ],
    );
    expect(summary.actualTotal).toBe(0);
    expect(summary.otherCurrencyTotals).toEqual({ INR: 500 });
  });

  it("has no remaining figure when the trip has no budget amount", () => {
    const summary = summarizeBudget(null, null, [], []);
    expect(summary.remaining).toBeNull();
  });
});

describe("computeCategoryBreakdown", () => {
  it("pairs allocated and actual per category, omitting untouched categories", () => {
    const rows = computeCategoryBreakdown(
      "USD",
      [{ category: "food", amount: 200 }],
      [
        {
          amount: 80,
          currency: "USD",
          category: "food",
          status: "actual",
          expense_at: "2027-06-01T10:00:00Z",
        },
        {
          amount: 20,
          currency: "INR",
          category: "food",
          status: "actual",
          expense_at: "2027-06-01T10:00:00Z",
        },
      ],
    );
    expect(rows).toEqual([{ category: "food", allocated: 200, actual: 80 }]);
  });
});

describe("computeDailySpend", () => {
  it("buckets live, matching-currency expenses by calendar day, sorted", () => {
    const points = computeDailySpend("USD", [
      {
        amount: 10,
        currency: "USD",
        category: "food",
        status: "actual",
        expense_at: "2027-06-02T10:00:00Z",
      },
      {
        amount: 5,
        currency: "USD",
        category: "food",
        status: "actual",
        expense_at: "2027-06-01T22:00:00Z",
      },
      {
        amount: 5,
        currency: "USD",
        category: "food",
        status: "actual",
        expense_at: "2027-06-01T08:00:00Z",
      },
      {
        amount: 999,
        currency: "USD",
        category: "food",
        status: "void",
        expense_at: "2027-06-01T08:00:00Z",
      },
    ]);
    expect(points).toEqual([
      { date: "2027-06-01", amount: 10 },
      { date: "2027-06-02", amount: 10 },
    ]);
  });
});
