export const CHECKLIST_CATEGORIES = [
  "documents",
  "booking",
  "health_safety",
  "money",
  "connectivity",
  "home_preparation",
  "activity_preparation",
  "other",
] as const;
export type ChecklistCategory = (typeof CHECKLIST_CATEGORIES)[number];

export const CHECKLIST_CATEGORY_LABELS: Record<ChecklistCategory, string> = {
  documents: "Documents",
  booking: "Booking",
  health_safety: "Health & safety",
  money: "Money",
  connectivity: "Connectivity",
  home_preparation: "Home preparation",
  activity_preparation: "Activity preparation",
  other: "Other",
};

export const CHECKLIST_STATUSES = ["pending", "in_progress", "done", "skipped"] as const;
export type ChecklistStatus = (typeof CHECKLIST_STATUSES)[number];

export const CHECKLIST_STATUS_LABELS: Record<ChecklistStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  done: "Done",
  skipped: "Skipped",
};

// Shared with app/features/bucket-list/bucket-list-category.ts — same
// 1/2/3 scheme already established by must-try items.
export const PRIORITY_LABELS: Record<string, string> = {
  "1": "High",
  "2": "Medium",
  "3": "Low",
};
