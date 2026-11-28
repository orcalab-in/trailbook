import { z } from "zod";

import { LOCATION_CATEGORIES } from "~/features/shared/location-category";

export const PLACE_STATUSES = ["saved", "planned", "visited", "dismissed"] as const;
export type PlaceStatus = (typeof PLACE_STATUSES)[number];

// Same reasoning as app/features/trips/schema.ts: `.transform()` on a
// concrete base schema, not `.preprocess()`, so `z.input<>` stays typed
// as `string` instead of collapsing to `unknown` (a Zod v4 behavior).
const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

const optionalInt = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v);
      if (!Number.isInteger(n)) {
        ctx.addIssue({ code: "custom", message: "Enter a whole number." });
        return z.NEVER;
      }
      return n;
    })
    .pipe(z.number().min(min, message).max(max, message).nullable());

const optionalCoordinate = (min: number, max: number, message: string) =>
  z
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
    .pipe(z.number().min(min, message).max(max, message).nullable());

export const placeFormSchema = z.object({
  name: z.string().trim().min(1, "Place name is required.").max(120),
  category: z.enum(LOCATION_CATEGORIES),
  description: optionalText(2000),
  address: optionalText(300),
  city: optionalText(80),
  region: optionalText(80),
  country: optionalText(80),
  latitude: optionalCoordinate(-90, 90, "Latitude must be between -90 and 90."),
  longitude: optionalCoordinate(-180, 180, "Longitude must be between -180 and 180."),
  url: optionalText(500),
  status: z.enum(PLACE_STATUSES),
  personal_rating: optionalInt(1, 5, "Rating must be between 1 and 5."),
  price_range: optionalInt(1, 4, "Price range must be between 1 and 4."),
  opening_hours_text: optionalText(500),
  must_try: z.boolean(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20, "Too many tags.").default([]),
  source_url: optionalText(500),
  trip_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v)),
});

export type PlaceFormValues = z.input<typeof placeFormSchema>;
export type PlaceFormData = z.output<typeof placeFormSchema>;

/** Validates the already-transformed JSON body the client submits — see
 * app/features/trips/schema.ts's `tripPayloadSchema` for why a schema
 * with transforms can't safely re-validate its own output. */
export const placePayloadSchema = z.object({
  name: z.string().trim().min(1, "Place name is required.").max(120),
  category: z.enum(LOCATION_CATEGORIES),
  description: z.string().trim().max(2000).nullable(),
  address: z.string().trim().max(300).nullable(),
  city: z.string().trim().max(80).nullable(),
  region: z.string().trim().max(80).nullable(),
  country: z.string().trim().max(80).nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  url: z.string().trim().max(500).nullable(),
  status: z.enum(PLACE_STATUSES),
  personal_rating: z.number().int().min(1).max(5).nullable(),
  price_range: z.number().int().min(1).max(4).nullable(),
  opening_hours_text: z.string().trim().max(500).nullable(),
  must_try: z.boolean(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20, "Too many tags."),
  source_url: z.string().trim().max(500).nullable(),
  trip_id: z.string().nullable(),
});
