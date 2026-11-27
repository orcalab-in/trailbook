import { z } from "zod";

export const profileUpdateSchema = z.object({
  display_name: z
    .string()
    .trim()
    .max(80, "Display name is too long.")
    .nullish()
    .transform((v) => (v ? v : null)),
  home_currency: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. USD.")),
  date_format: z.enum(["YYYY-MM-DD", "DD/MM/YYYY", "MM/DD/YYYY"]),
  timezone: z
    .string()
    .trim()
    .max(64, "Timezone is too long.")
    .nullish()
    .transform((v) => (v ? v : null)),
});
