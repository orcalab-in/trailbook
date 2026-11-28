import { z } from "zod";

export const MUST_TRY_CATEGORIES = [
  "food_drink",
  "experience",
  "place",
  "shopping",
  "photo_spot",
  "local_culture",
  "other",
] as const;
export type MustTryCategory = (typeof MUST_TRY_CATEGORIES)[number];

export const MUST_TRY_STATUSES = [
  "want_to_try",
  "planned",
  "completed",
  "skipped",
] as const;
export type MustTryStatus = (typeof MUST_TRY_STATUSES)[number];

export const MUST_TRY_CATEGORY_LABELS: Record<MustTryCategory, string> = {
  food_drink: "Food & drink",
  experience: "Experience",
  place: "Place",
  shopping: "Shopping",
  photo_spot: "Photo spot",
  local_culture: "Local culture",
  other: "Other",
};

export const MUST_TRY_STATUS_LABELS: Record<MustTryStatus, string> = {
  want_to_try: "Want to try",
  planned: "Planned",
  completed: "Completed",
  skipped: "Skipped",
};

// Same reasoning as app/features/trips/schema.ts.
const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

export const mustTryFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  category: z.enum(MUST_TRY_CATEGORIES),
  description: optionalText(2000),
  status: z.enum(MUST_TRY_STATUSES),
  priority: z.enum(["1", "2", "3"]).transform((v) => Number(v) as 1 | 2 | 3),
  estimated_cost: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (Number.isNaN(n)) {
        ctx.addIssue({ code: "custom", message: "Enter a valid number." });
        return z.NEVER;
      }
      return n;
    })
    .pipe(z.number().nonnegative("Cost cannot be negative.").nullable()),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .transform((v) => (v === "" ? null : v))
    .pipe(
      z
        .string()
        .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code.")
        .nullable(),
    ),
  notes: optionalText(2000),
  trip_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v)),
  place_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v)),
});

export type MustTryFormValues = z.input<typeof mustTryFormSchema>;
export type MustTryFormData = z.output<typeof mustTryFormSchema>;

/** Validates the already-transformed JSON body the client submits — see
 * app/features/trips/schema.ts's `tripPayloadSchema`. */
export const mustTryPayloadSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  category: z.enum(MUST_TRY_CATEGORIES),
  description: z.string().trim().max(2000).nullable(),
  status: z.enum(MUST_TRY_STATUSES),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  estimated_cost: z.number().nonnegative().nullable(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable(),
  notes: z.string().trim().max(2000).nullable(),
  trip_id: z.string().nullable(),
  place_id: z.string().nullable(),
});
