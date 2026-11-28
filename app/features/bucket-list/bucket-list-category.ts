export const BUCKET_LIST_CATEGORIES = [
  "adventure",
  "nature",
  "culture",
  "food_drink",
  "sports",
  "wildlife",
  "landmark",
  "festival",
  "other",
] as const;
export type BucketListCategory = (typeof BUCKET_LIST_CATEGORIES)[number];

export const BUCKET_LIST_CATEGORY_LABELS: Record<BucketListCategory, string> = {
  adventure: "Adventure",
  nature: "Nature",
  culture: "Culture",
  food_drink: "Food & drink",
  sports: "Sports",
  wildlife: "Wildlife",
  landmark: "Landmark",
  festival: "Festival",
  other: "Other",
};

export const BUCKET_LIST_STATUSES = [
  "idea",
  "researching",
  "ready",
  "planned",
  "completed",
  "paused",
] as const;
export type BucketListStatus = (typeof BUCKET_LIST_STATUSES)[number];

export const BUCKET_LIST_STATUS_LABELS: Record<BucketListStatus, string> = {
  idea: "Idea",
  researching: "Researching",
  ready: "Ready",
  planned: "Planned",
  completed: "Completed",
  paused: "Paused",
};

export const BUCKET_LIST_DIFFICULTIES = [
  "easy",
  "moderate",
  "challenging",
  "extreme",
] as const;
export type BucketListDifficulty = (typeof BUCKET_LIST_DIFFICULTIES)[number];

export const BUCKET_LIST_DIFFICULTY_LABELS: Record<BucketListDifficulty, string> = {
  easy: "Easy",
  moderate: "Moderate",
  challenging: "Challenging",
  extreme: "Extreme",
};
