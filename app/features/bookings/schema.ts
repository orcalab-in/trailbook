import { z } from "zod";

import {
  BOOKING_CATEGORIES,
  BOOKING_PAYMENT_STATUSES,
  BOOKING_STATUSES,
} from "./booking-category";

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

function withScheduleRules<T extends z.ZodType<BookingShape>>(schema: T) {
  return schema
    .refine((v) => !v.start_time || (v.start_date && v.timezone), {
      message: "Pick a start date and timezone when setting a start time.",
      path: ["start_date"],
    })
    .refine((v) => !v.end_time || (v.end_date && v.timezone), {
      message: "Pick an end date and timezone when setting an end time.",
      path: ["end_date"],
    });
}

interface BookingShape {
  start_date: string | null;
  start_time: string | null;
  end_date: string | null;
  end_time: string | null;
  timezone: string | null;
}

export const bookingFormSchema = withScheduleRules(
  z.object({
    title: z.string().trim().min(1, "Title is required.").max(150),
    category: z.enum(BOOKING_CATEGORIES),
    provider: optionalText(160),
    reference_number: optionalText(100),
    status: z.enum(BOOKING_STATUSES),
    start_date: optionalText(10),
    start_time: optionalText(5),
    end_date: optionalText(10),
    end_time: optionalText(5),
    timezone: optionalText(64),
    location_text: optionalText(200),
    cost: optionalNonNegativeNumber("Cost cannot be negative."),
    currency: optionalCurrency,
    payment_status: optionalEnumOrEmpty(BOOKING_PAYMENT_STATUSES),
    cancellation_deadline: optionalText(10),
    url: optionalText(500),
    notes: optionalText(2000),
  }),
);

export type BookingFormValues = z.input<typeof bookingFormSchema>;
export type BookingFormData = z.output<typeof bookingFormSchema>;

/** Validates the already-transformed JSON body the client submits — see
 * app/features/trips/schema.ts's `tripPayloadSchema`. The route action
 * combines `start_date`/`start_time`/`timezone` into `start_at` (and
 * similarly for `end_at`) before insert/update. */
export const bookingPayloadSchema = withScheduleRules(
  z.object({
    title: z.string().trim().min(1, "Title is required.").max(150),
    category: z.enum(BOOKING_CATEGORIES),
    provider: z.string().trim().max(160).nullable(),
    reference_number: z.string().trim().max(100).nullable(),
    status: z.enum(BOOKING_STATUSES),
    start_date: z.string().nullable(),
    start_time: z.string().nullable(),
    end_date: z.string().nullable(),
    end_time: z.string().nullable(),
    timezone: z.string().trim().max(64).nullable(),
    location_text: z.string().trim().max(200).nullable(),
    cost: z.number().nonnegative().nullable(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .nullable(),
    payment_status: z.enum(BOOKING_PAYMENT_STATUSES).nullable(),
    cancellation_deadline: z.string().trim().max(10).nullable(),
    url: z.string().trim().max(500).nullable(),
    notes: z.string().trim().max(2000).nullable(),
  }),
);
