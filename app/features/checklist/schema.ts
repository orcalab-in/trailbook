import { z } from "zod";

import { CHECKLIST_CATEGORIES, CHECKLIST_STATUSES } from "./checklist-category";

// Same reasoning as app/features/trips/schema.ts.
const optionalText = (max: number, message?: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((v) => (v === "" ? null : v));

export const checklistItemFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(150),
  description: optionalText(2000),
  category: z.enum(CHECKLIST_CATEGORIES),
  priority: z.enum(["1", "2", "3"]).transform((v) => Number(v) as 1 | 2 | 3),
  status: z.enum(CHECKLIST_STATUSES),
  due_date: optionalText(10),
  notes: optionalText(2000),
  linked_booking_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v)),
  linked_document_id: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v)),
});

export type ChecklistItemFormValues = z.input<typeof checklistItemFormSchema>;
export type ChecklistItemFormData = z.output<typeof checklistItemFormSchema>;

/** Validates the already-transformed JSON body the client submits — see
 * app/features/trips/schema.ts's `tripPayloadSchema`. */
export const checklistItemPayloadSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(150),
  description: z.string().trim().max(2000).nullable(),
  category: z.enum(CHECKLIST_CATEGORIES),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  status: z.enum(CHECKLIST_STATUSES),
  due_date: z.string().trim().max(10).nullable(),
  notes: z.string().trim().max(2000).nullable(),
  linked_booking_id: z.string().nullable(),
  linked_document_id: z.string().nullable(),
});
