import { describe, expect, it } from "vitest";

import {
  describeMutation,
  resolveSyncOutcome,
  type QueuedMutation,
} from "~/lib/offline/mutation-types";

const checklistMutation: QueuedMutation = {
  id: "m1",
  tripId: "trip1",
  createdAt: "2026-01-01T00:00:00Z",
  status: "pending",
  attempts: 0,
  type: "checklist_toggle",
  payload: {
    itemId: "item1",
    itemTitle: "Pack passport",
    nextStatus: "done",
    capturedUpdatedAt: "2026-01-01T00:00:00Z",
  },
};

const expenseMutation: QueuedMutation = {
  id: "m2",
  tripId: "trip1",
  createdAt: "2026-01-01T00:00:00Z",
  status: "pending",
  attempts: 0,
  type: "expense_create",
  payload: {
    title: "Taxi",
    amount: 42,
    currency: "USD",
    category: "transport",
    status: "actual",
    expense_at: "2026-01-01T00:00:00Z",
    merchant: null,
    payment_method: null,
    notes: null,
    place_id: null,
    booking_id: null,
    base_amount: null,
    base_currency: null,
    exchange_rate: null,
    exchange_rate_date: null,
    exchange_rate_source: null,
  },
};

describe("describeMutation", () => {
  it("describes a checklist toggle to done", () => {
    expect(describeMutation(checklistMutation)).toBe(
      'Checklist: Mark done — "Pack passport"',
    );
  });

  it("describes a checklist toggle to not done", () => {
    expect(
      describeMutation({
        ...checklistMutation,
        payload: { ...checklistMutation.payload, nextStatus: "pending" },
      }),
    ).toBe('Checklist: Mark not done — "Pack passport"');
  });

  it("describes an expense creation with its amount", () => {
    expect(describeMutation(expenseMutation)).toBe("Expense: Taxi — USD 42");
  });
});

describe("resolveSyncOutcome", () => {
  it("resolves a Supabase error to the error status with its message", () => {
    expect(
      resolveSyncOutcome({ error: { message: "network down" }, data: null }),
    ).toEqual({
      status: "error",
      message: "network down",
    });
  });

  it("resolves a null data with no error to a conflict (conditional update matched nothing)", () => {
    expect(resolveSyncOutcome({ error: null, data: null })).toEqual({
      status: "conflict",
    });
  });

  it("resolves non-null data with no error to synced", () => {
    expect(resolveSyncOutcome({ error: null, data: { id: "item1" } })).toEqual({
      status: "synced",
    });
  });
});
