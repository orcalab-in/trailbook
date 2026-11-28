import { useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";

import {
  MUST_TRY_CATEGORIES,
  MUST_TRY_CATEGORY_LABELS,
  type MustTryFormData,
  type MustTryFormValues,
  MUST_TRY_STATUS_LABELS,
  MUST_TRY_STATUSES,
  mustTryFormSchema,
} from "./schema";

const PRIORITY_LABELS: Record<string, string> = {
  "1": "High",
  "2": "Medium",
  "3": "Low",
};

const emptyDefaults: MustTryFormValues = {
  name: "",
  category: "other",
  description: "",
  status: "want_to_try",
  priority: "2",
  estimated_cost: "",
  currency: "",
  notes: "",
  trip_id: "",
  place_id: "",
};

export function MustTryForm({
  defaultValues,
  submitLabel,
  serverError,
  trips,
  places,
}: {
  defaultValues?: Partial<MustTryFormValues>;
  submitLabel: string;
  serverError?: string;
  trips: { id: string; name: string }[];
  places: { id: string; name: string }[];
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<MustTryFormValues, unknown, MustTryFormData>({
    resolver: zodResolver(mustTryFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const onValid = (values: MustTryFormData) => {
    void submit(values, { method: "post", encType: "application/json" });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onValid)}
      className="max-w-2xl space-y-6"
      noValidate
    >
      <div>
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          {...form.register("name")}
          placeholder="Momos at the old market"
        />
        {form.formState.errors.name && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="category">Type</Label>
          <Select id="category" {...form.register("category")}>
            {MUST_TRY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {MUST_TRY_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...form.register("status")}>
            {MUST_TRY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {MUST_TRY_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="priority">Priority</Label>
          <Select id="priority" {...form.register("priority")}>
            {["1", "2", "3"].map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="trip_id">Trip</Label>
          <Select id="trip_id" {...form.register("trip_id")}>
            <option value="">No trip (global)</option>
            {trips.map((trip) => (
              <option key={trip.id} value={trip.id}>
                {trip.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="place_id">Linked place</Label>
          <Select id="place_id" {...form.register("place_id")}>
            <option value="">Not linked to a saved place</option>
            {places.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={3} {...form.register("description")} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="estimated_cost">Estimated cost</Label>
          <Input
            id="estimated_cost"
            type="number"
            min={0}
            step="0.01"
            {...form.register("estimated_cost")}
          />
          {form.formState.errors.estimated_cost && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.estimated_cost.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            maxLength={3}
            className="uppercase"
            {...form.register("currency")}
            placeholder="INR"
          />
          {form.formState.errors.currency && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.currency.message}
            </p>
          )}
        </div>
      </div>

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
          to="/explore/must-try"
          className="text-muted-foreground hover:text-foreground text-sm font-medium"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
