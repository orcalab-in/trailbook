// Shared by places and itinerary_items so a place converts into an
// itinerary entry (or back) with no category remapping — see
// DECISIONS.md M3-xx (dual-schema / conversion notes).
export const LOCATION_CATEGORIES = [
  "activity",
  "transport",
  "accommodation",
  "food",
  "sightseeing",
  "rest",
  "shopping",
  "nature",
  "nightlife",
  "other",
] as const;

export type LocationCategory = (typeof LOCATION_CATEGORIES)[number];

export const LOCATION_CATEGORY_LABELS: Record<LocationCategory, string> = {
  activity: "Activity",
  transport: "Transport",
  accommodation: "Accommodation",
  food: "Food",
  sightseeing: "Sightseeing",
  rest: "Rest",
  shopping: "Shopping",
  nature: "Nature",
  nightlife: "Nightlife",
  other: "Other",
};
