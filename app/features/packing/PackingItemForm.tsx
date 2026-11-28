import { useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";

import { PACKING_CATEGORIES, PACKING_CATEGORY_LABELS } from "./packing-category";
import {
  type PackingItemFormData,
  type PackingItemFormValues,
  packingItemFormSchema,
} from "./schema";

const emptyDefaults: PackingItemFormValues = {
  name: "",
  category: "other",
  quantity: "1",
  optional: false,
  notes: "",
};

export function PackingItemForm({
  defaultValues,
  submitLabel,
  serverError,
  cancelTo,
}: {
  defaultValues?: Partial<PackingItemFormValues>;
  submitLabel: string;
  serverError?: string;
  cancelTo: string;
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<PackingItemFormValues, unknown, PackingItemFormData>({
    resolver: zodResolver(packingItemFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const onValid = (values: PackingItemFormData) => {
    void submit(values, { method: "post", encType: "application/json" });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onValid)}
      className="max-w-2xl space-y-6"
      noValidate
    >
      <div>
        <Label htmlFor="name">Item</Label>
        <Input id="name" {...form.register("name")} placeholder="Hiking boots" />
        {form.formState.errors.name && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">Category</Label>
          <Select id="category" {...form.register("category")}>
            {PACKING_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {PACKING_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="quantity">Quantity</Label>
          <Input
            id="quantity"
            type="number"
            min={1}
            step={1}
            {...form.register("quantity")}
          />
          {form.formState.errors.quantity && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.quantity.message}
            </p>
          )}
        </div>
      </div>

      <label className="text-foreground flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" {...form.register("optional")} />
        Optional (not strictly needed)
      </label>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" rows={2} {...form.register("notes")} />
      </div>

      {serverError && (
        <p role="alert" className="text-danger text-sm">
          {serverError}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
        <Link
          to={cancelTo}
          className="text-muted-foreground hover:text-foreground text-sm font-medium"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
