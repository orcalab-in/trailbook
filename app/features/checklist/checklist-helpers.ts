import { CHECKLIST_CATEGORIES, type ChecklistCategory } from "./checklist-category";

interface ChecklistItemLike {
  id: string;
  category: string;
  status: string;
  sequence_order: number;
}

export interface ChecklistGroup<T extends ChecklistItemLike> {
  category: ChecklistCategory;
  items: T[];
  doneCount: number;
  totalCount: number;
}

/** Groups items by category in `CHECKLIST_CATEGORIES`' fixed order
 * (never the order items happen to arrive in), skipping categories with
 * no items, and sorts each group by `sequence_order`. */
export function groupChecklistByCategory<T extends ChecklistItemLike>(
  items: T[],
): ChecklistGroup<T>[] {
  return CHECKLIST_CATEGORIES.map((category) => {
    const categoryItems = items
      .filter((item) => item.category === category)
      .sort((a, b) => a.sequence_order - b.sequence_order);
    return {
      category,
      items: categoryItems,
      doneCount: categoryItems.filter((item) => item.status === "done").length,
      totalCount: categoryItems.length,
    };
  }).filter((group) => group.totalCount > 0);
}

export interface ChecklistSummary {
  totalCount: number;
  doneCount: number;
  percentDone: number;
}

export function summarizeChecklist<T extends { status: string }>(
  items: T[],
): ChecklistSummary {
  const totalCount = items.length;
  const doneCount = items.filter((item) => item.status === "done").length;
  return {
    totalCount,
    doneCount,
    percentDone: totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100),
  };
}
