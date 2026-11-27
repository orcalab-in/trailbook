import { z } from "zod";

export const TRIP_STATUSES = [
  "idea",
  "planning",
  "booked",
  "upcoming",
  "in_progress",
  "completed",
] as const;

export type TripStatus = (typeof TRIP_STATUSES)[number];

// "archived" is a valid value in the database check constraint, but the
// app never writes it directly — archiving is archived_at, set via a
// dedicated action, orthogonal to status. See DECISIONS.md M2-01.

const destinationSchema = z.object({
  name: z.string().trim().min(1, "Destination name is required.").max(120),
  city: z
    .string()
    .trim()
    .max(80)
    .nullish()
    .transform((v) => (v ? v : null)),
  country: z
    .string()
    .trim()
    .max(80)
    .nullish()
    .transform((v) => (v ? v : null)),
});

// Form fields are always plain strings (controlled inputs never produce
// null/undefined) — these use `.transform()`, not `.preprocess()`, so
// `z.input<typeof tripFormSchema>` stays a concrete `string` instead of
// collapsing to `unknown` (which `preprocess` does by design).
const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

export const tripFormSchema = z
  .object({
    name: z.string().trim().min(1, "Trip name is required.").max(120),
    description: optionalText(2000),
    status: z.enum(TRIP_STATUSES),
    start_date: optionalText(10),
    end_date: optionalText(10),
    dates_tentative: z.boolean(),
    budget_amount: z
      .string()
      .trim()
      .transform((v, ctx) => {
        if (v === "") return null;
        const amount = Number(v);
        if (Number.isNaN(amount)) {
          ctx.addIssue({ code: "custom", message: "Enter a valid number." });
          return z.NEVER;
        }
        return amount;
      })
      .pipe(z.number().nonnegative("Budget cannot be negative.").nullable()),
    budget_currency: z
      .string()
      .trim()
      .toUpperCase()
      .transform((v) => (v === "" ? null : v))
      .pipe(
        z
          .string()
          .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. USD.")
          .nullable(),
      ),
    home_timezone: optionalText(64),
    tags: z.array(z.string().trim().min(1).max(40)).max(20, "Too many tags.").default([]),
    destinations: z
      .array(destinationSchema)
      .max(20, "Too many destinations.")
      .default([]),
  })
  .refine(
    (trip) => !trip.start_date || !trip.end_date || trip.end_date >= trip.start_date,
    { message: "End date cannot be before start date.", path: ["end_date"] },
  );

export type TripFormValues = z.input<typeof tripFormSchema>;
export type TripFormData = z.output<typeof tripFormSchema>;

const destinationPayloadSchema = z.object({
  name: z.string().trim().min(1, "Destination name is required.").max(120),
  city: z.string().trim().max(80).nullable(),
  country: z.string().trim().max(80).nullable(),
});

/** Validates the JSON body actions receive, i.e. `TripFormData` — the
 * *already-transformed* shape `tripFormSchema` produces client-side
 * (nulls instead of "", a number instead of a numeric string). Re-running
 * `tripFormSchema` itself server-side would fail, since its fields expect
 * the pre-transform raw strings, not the output they produce. Still
 * independent, real validation (never trust the client) — just against
 * the right shape. Kept in sync with `tripFormSchema`'s invariants. */
export const tripPayloadSchema = z
  .object({
    name: z.string().trim().min(1, "Trip name is required.").max(120),
    description: z.string().trim().max(2000).nullable(),
    status: z.enum(TRIP_STATUSES),
    start_date: z.string().nullable(),
    end_date: z.string().nullable(),
    dates_tentative: z.boolean(),
    budget_amount: z.number().nonnegative("Budget cannot be negative.").nullable(),
    budget_currency: z
      .string()
      .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. USD.")
      .nullable(),
    home_timezone: z.string().trim().max(64).nullable(),
    tags: z.array(z.string().trim().min(1).max(40)).max(20, "Too many tags."),
    destinations: z.array(destinationPayloadSchema).max(20, "Too many destinations."),
  })
  .refine(
    (trip) => !trip.start_date || !trip.end_date || trip.end_date >= trip.start_date,
    { message: "End date cannot be before start date.", path: ["end_date"] },
  );
