import { z } from "zod";

import { LOCATION_CATEGORIES } from "~/features/shared/location-category";

export const ITINERARY_STATUSES = [
  "idea",
  "planned",
  "confirmed",
  "completed",
  "skipped",
] as const;
export type ItineraryStatus = (typeof ITINERARY_STATUSES)[number];

export const ITINERARY_STATUS_LABELS: Record<ItineraryStatus, string> = {
  idea: "Idea",
  planned: "Planned",
  confirmed: "Confirmed",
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

function withScheduleRules<T extends z.ZodType<ItineraryShape>>(schema: T) {
  return schema
    .refine((v) => !v.start_time || v.day, {
      message: "Pick a day when setting a start time.",
      path: ["day"],
    })
    .refine((v) => !v.start_time || v.timezone, {
      message: "Set a timezone when scheduling a specific time.",
      path: ["timezone"],
    })
    .refine((v) => !v.start_time || !v.end_time || v.end_time >= v.start_time, {
      message: "End time cannot be before the start time.",
      path: ["end_time"],
    });
}

interface ItineraryShape {
  day: string | null;
  start_time: string | null;
  end_time: string | null;
  timezone: string | null;
}

export const itineraryItemFormSchema = withScheduleRules(
  z.object({
    title: z.string().trim().min(1, "Title is required.").max(150),
    description: optionalText(2000),
    category: z.enum(LOCATION_CATEGORIES),
    status: z.enum(ITINERARY_STATUSES),
    day: optionalText(10),
    start_time: optionalText(5),
    end_time: optionalText(5),
    timezone: optionalText(64),
    place_id: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v)),
    booking_id: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : v)),
    location_text: optionalText(200),
    cost_estimate: z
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
    cost_currency: z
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
    url: optionalText(500),
  }),
);

export type ItineraryItemFormValues = z.input<typeof itineraryItemFormSchema>;
export type ItineraryItemFormData = z.output<typeof itineraryItemFormSchema>;

/** Validates the already-transformed JSON body the client submits — see
 * app/features/trips/schema.ts's `tripPayloadSchema`. */
export const itineraryItemPayloadSchema = withScheduleRules(
  z.object({
    title: z.string().trim().min(1, "Title is required.").max(150),
    description: z.string().trim().max(2000).nullable(),
    category: z.enum(LOCATION_CATEGORIES),
    status: z.enum(ITINERARY_STATUSES),
    day: z.string().nullable(),
    start_time: z.string().nullable(),
    end_time: z.string().nullable(),
    timezone: z.string().trim().max(64).nullable(),
    place_id: z.string().nullable(),
    booking_id: z.string().nullable(),
    location_text: z.string().trim().max(200).nullable(),
    cost_estimate: z.number().nonnegative().nullable(),
    cost_currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .nullable(),
    url: z.string().trim().max(500).nullable(),
  }),
);
