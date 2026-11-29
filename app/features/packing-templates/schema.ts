import { z } from "zod";

import { PACKING_CATEGORIES } from "~/features/packing/packing-category";

// Same reasoning as app/features/trips/schema.ts.
const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

export const packingTemplateFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  description: optionalText(2000),
});

export type PackingTemplateFormValues = z.input<typeof packingTemplateFormSchema>;
export type PackingTemplateFormData = z.output<typeof packingTemplateFormSchema>;

export const packingTemplatePayloadSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  description: z.string().trim().max(2000).nullable(),
});

export const packingTemplateItemFormSchema = z.object({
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
});

export type PackingTemplateItemFormValues = z.input<typeof packingTemplateItemFormSchema>;
export type PackingTemplateItemFormData = z.output<typeof packingTemplateItemFormSchema>;

export const packingTemplateItemPayloadSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(120),
  category: z.enum(PACKING_CATEGORIES),
  quantity: z.number().int().positive(),
  optional: z.boolean(),
});
