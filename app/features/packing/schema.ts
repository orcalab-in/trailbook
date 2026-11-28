import { z } from "zod";

import { PACKING_CATEGORIES } from "./packing-category";

// Same reasoning as app/features/trips/schema.ts.
const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

export const packingItemFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  category: z.enum(PACKING_CATEGORIES),
  quantity: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = Number(v);
      if (v === "" || Number.isNaN(n) || !Number.isInteger(n)) {
        ctx.addIssue({ code: "custom", message: "Enter a whole number." });
        return z.NEVER;
      }
      return n;
    })
    .pipe(z.number().positive("Quantity must be at least 1.")),
  optional: z.boolean(),
  notes: optionalText(2000),
});

export type PackingItemFormValues = z.input<typeof packingItemFormSchema>;
export type PackingItemFormData = z.output<typeof packingItemFormSchema>;

/** Validates the already-transformed JSON body the client submits — see
 * app/features/trips/schema.ts's `tripPayloadSchema`. */
export const packingItemPayloadSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  category: z.enum(PACKING_CATEGORIES),
  quantity: z.number().int().positive(),
  optional: z.boolean(),
  notes: z.string().trim().max(2000).nullable(),
});
