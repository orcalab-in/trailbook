import { z } from "zod";

import {
  BUCKET_LIST_CATEGORIES,
  BUCKET_LIST_DIFFICULTIES,
  BUCKET_LIST_STATUSES,
} from "./bucket-list-category";

// Same reasoning as app/features/trips/schema.ts.
const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

const optionalNonNegativeNumber = (message: string) =>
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
    .pipe(z.number().nonnegative(message).nullable());

const optionalLatLng = (min: number, max: number, message: string) =>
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

const optionalCurrency = z
  .string()
  .trim()
  .toUpperCase()
  .transform((v) => (v === "" ? null : v))
  .pipe(
    z
      .string()
      .regex(/^[A-Z]{3}$/, "Use a 3-letter currency code.")
      .nullable(),
  );

const optionalEnumOrEmpty = <T extends readonly string[]>(values: T) =>
  z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .pipe(z.enum(values as unknown as [string, ...string[]]).nullable());

const tagArray = z
  .array(z.string().trim().min(1).max(40))
  .max(20, "Too many tags.")
  .default([]);

// Rejects `javascript:`/`data:` etc. — these are rendered as a raw
// `<a href>` on the detail page (bucket-list/item.tsx), so only http(s)
// is safe to accept.
const httpUrl = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((v) => {
    try {
      const protocol = new URL(v).protocol;
      return protocol === "http:" || protocol === "https:";
    } catch {
      return false;
    }
  }, "Links must be http:// or https:// URLs.");

const urlArray = z.array(httpUrl).max(10, "Too many links.").default([]);

export const bucketListFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(150),
  description: optionalText(2000),
  category: z.enum(BUCKET_LIST_CATEGORIES),
  status: z.enum(BUCKET_LIST_STATUSES),
  destination: optionalText(150),
  region: optionalText(150),
  country: optionalText(100),
  latitude: optionalLatLng(-90, 90, "Latitude must be between -90 and 90."),
  longitude: optionalLatLng(-180, 180, "Longitude must be between -180 and 180."),
  difficulty: optionalEnumOrEmpty(BUCKET_LIST_DIFFICULTIES),
  estimated_cost: optionalNonNegativeNumber("Cost cannot be negative."),
  estimated_currency: optionalCurrency,
  estimated_duration: optionalText(60),
  best_season: optionalText(60),
  priority: z.enum(["1", "2", "3"]).transform((v) => Number(v) as 1 | 2 | 3),
  tags: tagArray,
  reference_urls: urlArray,
  linked_trip_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v)),
  completed_at: optionalText(10),
  completion_notes: optionalText(2000),
});

export type BucketListFormValues = z.input<typeof bucketListFormSchema>;
export type BucketListFormData = z.output<typeof bucketListFormSchema>;

/** Validates the already-transformed JSON body the client submits — see
 * app/features/trips/schema.ts's `tripPayloadSchema`. */
export const bucketListPayloadSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(150),
  description: z.string().trim().max(2000).nullable(),
  category: z.enum(BUCKET_LIST_CATEGORIES),
  status: z.enum(BUCKET_LIST_STATUSES),
  destination: z.string().trim().max(150).nullable(),
  region: z.string().trim().max(150).nullable(),
  country: z.string().trim().max(100).nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  difficulty: z.enum(BUCKET_LIST_DIFFICULTIES).nullable(),
  estimated_cost: z.number().nonnegative().nullable(),
  estimated_currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable(),
  estimated_duration: z.string().trim().max(60).nullable(),
  best_season: z.string().trim().max(60).nullable(),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  tags: z.array(z.string().trim().min(1).max(40)).max(20, "Too many tags."),
  reference_urls: z.array(httpUrl).max(10, "Too many links."),
  linked_trip_id: z.string().nullable(),
  completed_at: z.string().trim().max(10).nullable(),
  completion_notes: z.string().trim().max(2000).nullable(),
});
