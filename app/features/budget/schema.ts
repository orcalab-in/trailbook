import { z } from "zod";

import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUSES,
  PAYMENT_METHODS,
} from "./expense-category";

// Same reasoning as app/features/trips/schema.ts: `.transform()` on a
// concrete base schema, not `.preprocess()`, so `z.input<>` stays typed
// as `string` instead of collapsing to `unknown` (a Zod v4 behavior).
const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

const optionalPositiveNumber = (message: string) =>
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
    .pipe(z.number().positive(message).nullable());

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

// Expenses have no timezone column (unlike itinerary_items — spec 7.11
// doesn't ask for timezone-correct expense times the way 7.6 does for
// the itinerary), so `date`/`time` are combined into `expense_at` as a
// literal UTC wall-clock instant by the route action, not re-interpreted
// through any particular timezone. See DECISIONS.md.
export const expenseFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(160),
  amount: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = Number(v);
      if (v === "" || Number.isNaN(n)) {
        ctx.addIssue({ code: "custom", message: "Enter a valid amount." });
        return z.NEVER;
      }
      return n;
    })
    .pipe(z.number().positive("Amount must be greater than zero.")),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. USD.")),
  category: z.enum(EXPENSE_CATEGORIES),
  date: z.string().trim().min(1, "Date is required."),
  time: z.string().trim(),
  merchant: optionalText(160),
  payment_method: optionalEnumOrEmpty(PAYMENT_METHODS),
  status: z.enum(EXPENSE_STATUSES),
  notes: optionalText(2000),
  place_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v)),
  booking_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v)),
  base_amount: optionalPositiveNumber("Base amount must be greater than zero."),
  base_currency: optionalCurrency,
  exchange_rate: optionalPositiveNumber("Exchange rate must be greater than zero."),
  exchange_rate_date: optionalText(10),
  exchange_rate_source: optionalText(120),
});

export type ExpenseFormValues = z.input<typeof expenseFormSchema>;
export type ExpenseFormData = z.output<typeof expenseFormSchema>;

/** Validates the already-transformed JSON body the client submits — see
 * app/features/trips/schema.ts's `tripPayloadSchema` for why a schema
 * with transforms can't safely re-validate its own output. The route
 * action combines `date`/`time` into `expense_at` before insert/update. */
export const expensePayloadSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(160),
  amount: z.number().positive("Amount must be greater than zero."),
  currency: z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code."),
  category: z.enum(EXPENSE_CATEGORIES),
  date: z.string().trim().min(1, "Date is required."),
  time: z.string().trim(),
  merchant: z.string().trim().max(160).nullable(),
  payment_method: z.enum(PAYMENT_METHODS).nullable(),
  status: z.enum(EXPENSE_STATUSES),
  notes: z.string().trim().max(2000).nullable(),
  place_id: z.string().nullable(),
  booking_id: z.string().nullable(),
  base_amount: z.number().positive().nullable(),
  base_currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable(),
  exchange_rate: z.number().positive().nullable(),
  exchange_rate_date: z.string().max(10).nullable(),
  exchange_rate_source: z.string().trim().max(120).nullable(),
});

/** One row per category, amount only — "other" categories with an empty
 * amount are simply not written (an allocation only exists where the
 * user set one). Validated server-side in the budget route's action. */
export const allocationsPayloadSchema = z.record(
  z.enum(EXPENSE_CATEGORIES),
  z.number().nonnegative("Allocation cannot be negative.").nullable(),
);
