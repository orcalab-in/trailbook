import { PACKING_CATEGORIES, type PackingCategory } from "./packing-category";

interface PackingItemLike {
  id: string;
  category: string;
  status: string;
  name: string;
}

export interface PackingGroup<T extends PackingItemLike> {
  category: PackingCategory;
  items: T[];
  packedCount: number;
  totalCount: number;
}

/** Groups items by category in `PACKING_CATEGORIES`' fixed order,
 * skipping categories with no items, sorted alphabetically by name
 * within each group. */
export function groupPackingByCategory<T extends PackingItemLike>(
  items: T[],
): PackingGroup<T>[] {
  return PACKING_CATEGORIES.map((category) => {
    const categoryItems = items
      .filter((item) => item.category === category)
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      category,
      items: categoryItems,
      packedCount: categoryItems.filter((item) => item.status === "packed").length,
      totalCount: categoryItems.length,
    };
  }).filter((group) => group.totalCount > 0);
}

export interface PackingSummary {
  totalCount: number;
  packedCount: number;
  percentPacked: number;
}

export function summarizePacking<T extends { status: string }>(
  items: T[],
): PackingSummary {
  const totalCount = items.length;
  const packedCount = items.filter((item) => item.status === "packed").length;
  return {
    totalCount,
    packedCount,
    percentPacked: totalCount === 0 ? 0 : Math.round((packedCount / totalCount) * 100),
  };
}
