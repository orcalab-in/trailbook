export const PACKING_CATEGORIES = [
  "clothing",
  "toiletries",
  "electronics",
  "documents",
  "health",
  "gear",
  "other",
] as const;
export type PackingCategory = (typeof PACKING_CATEGORIES)[number];

export const PACKING_CATEGORY_LABELS: Record<PackingCategory, string> = {
  clothing: "Clothing",
  toiletries: "Toiletries",
  electronics: "Electronics",
  documents: "Documents",
  health: "Health",
  gear: "Gear",
  other: "Other",
};

export const PACKING_STATUSES = ["not_packed", "packed"] as const;
export type PackingStatus = (typeof PACKING_STATUSES)[number];
