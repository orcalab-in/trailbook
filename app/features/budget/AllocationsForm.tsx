import { Form, useNavigation } from "react-router";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";

import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS } from "./expense-category";

/** All 11 categories at once, in one plain form — allocations are a
 * small, flat set of optional numbers, not worth the dual Zod-schema/RHF
 * machinery the other entities use for many-field, often-nested forms. */
export function AllocationsForm({
  allocations,
  currency,
}: {
  allocations: Record<string, number>;
  currency: string | null;
}) {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <Form method="post" className="space-y-4">
      <input type="hidden" name="intent" value="save_allocations" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {EXPENSE_CATEGORIES.map((category) => (
          <div key={category} className="flex items-center gap-2">
            <label
              htmlFor={`category_${category}`}
              className="text-foreground w-32 shrink-0 text-sm font-medium"
            >
              {EXPENSE_CATEGORY_LABELS[category]}
            </label>
            <Input
              // Remounts whenever the server's own value changes (after a
              // successful save, or on first load) — `defaultValue` alone
              // only applies on mount, so without this the input would
              // keep showing whatever the user last typed even if the
              // save was rejected or normalized server-side.
              key={allocations[category] ?? ""}
              id={`category_${category}`}
              name={`category_${category}`}
              type="number"
              step="any"
              min={0}
              inputMode="decimal"
              defaultValue={allocations[category] ?? ""}
              placeholder={currency ? `0 ${currency}` : "0"}
            />
          </div>
        ))}
      </div>
      <Button type="submit" variant="secondary" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save allocations"}
      </Button>
    </Form>
  );
}
