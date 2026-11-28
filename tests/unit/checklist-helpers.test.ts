import { describe, expect, it } from "vitest";

import {
  groupChecklistByCategory,
  summarizeChecklist,
} from "~/features/checklist/checklist-helpers";

describe("groupChecklistByCategory", () => {
  it("groups by the fixed category order, skipping categories with no items", () => {
    const groups = groupChecklistByCategory([
      { id: "1", category: "money", status: "pending", sequence_order: 1 },
      { id: "2", category: "documents", status: "done", sequence_order: 0 },
      { id: "3", category: "documents", status: "pending", sequence_order: 1 },
    ]);

    // "documents" comes before "money" in CHECKLIST_CATEGORIES, even
    // though a "money" item was pushed first — the group order must
    // follow the fixed category order, not arrival order.
    expect(groups.map((g) => g.category)).toEqual(["documents", "money"]);
    const [documentsGroup] = groups;
    expect(documentsGroup?.items.map((i) => i.id)).toEqual(["2", "3"]);
    expect(documentsGroup?.doneCount).toBe(1);
    expect(documentsGroup?.totalCount).toBe(2);
  });

  it("returns no groups for an empty list", () => {
    expect(groupChecklistByCategory([])).toEqual([]);
  });
});

describe("summarizeChecklist", () => {
  it("computes a rounded completion percentage", () => {
    const summary = summarizeChecklist([
      { id: "1", category: "other", status: "done", sequence_order: 0 },
      { id: "2", category: "other", status: "pending", sequence_order: 1 },
      { id: "3", category: "other", status: "skipped", sequence_order: 2 },
    ]);
    expect(summary).toEqual({ totalCount: 3, doneCount: 1, percentDone: 33 });
  });

  it("is 0% done for an empty list, not NaN", () => {
    expect(summarizeChecklist([])).toEqual({
      totalCount: 0,
      doneCount: 0,
      percentDone: 0,
    });
  });
});
