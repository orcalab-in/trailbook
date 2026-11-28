import { Controller, useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";

import {
  BUCKET_LIST_CATEGORIES,
  BUCKET_LIST_CATEGORY_LABELS,
  BUCKET_LIST_DIFFICULTIES,
  BUCKET_LIST_DIFFICULTY_LABELS,
  BUCKET_LIST_STATUS_LABELS,
  BUCKET_LIST_STATUSES,
} from "./bucket-list-category";
import {
  type BucketListFormData,
  type BucketListFormValues,
  bucketListFormSchema,
} from "./schema";

const PRIORITY_LABELS: Record<string, string> = {
  "1": "High",
  "2": "Medium",
  "3": "Low",
};

const emptyDefaults: BucketListFormValues = {
  name: "",
  description: "",
  category: "adventure",
  status: "idea",
  destination: "",
  region: "",
  country: "",
  latitude: "",
  longitude: "",
  difficulty: "",
  estimated_cost: "",
  estimated_currency: "",
  estimated_duration: "",
  best_season: "",
  priority: "2",
  tags: [],
  reference_urls: [],
  linked_trip_id: "",
  completed_at: "",
  completion_notes: "",
};

export function BucketListForm({
  defaultValues,
  submitLabel,
  serverError,
  trips,
  cancelTo,
}: {
  defaultValues?: Partial<BucketListFormValues>;
  submitLabel: string;
  serverError?: string;
  trips: { id: string; name: string }[];
  cancelTo: string;
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<BucketListFormValues, unknown, BucketListFormData>({
    resolver: zodResolver(bucketListFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const onValid = (values: BucketListFormData) => {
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
          placeholder="Trek to Everest Base Camp"
        />
        {form.formState.errors.name && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="category">Category</Label>
          <Select id="category" {...form.register("category")}>
            {BUCKET_LIST_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {BUCKET_LIST_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...form.register("status")}>
            {BUCKET_LIST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {BUCKET_LIST_STATUS_LABELS[s]}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="destination">Destination</Label>
          <Input id="destination" {...form.register("destination")} />
        </div>
        <div>
          <Label htmlFor="region">Region</Label>
          <Input id="region" {...form.register("region")} />
        </div>
        <div>
          <Label htmlFor="country">Country</Label>
          <Input id="country" {...form.register("country")} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="latitude">Latitude</Label>
          <Input id="latitude" type="number" step="any" {...form.register("latitude")} />
          {form.formState.errors.latitude && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.latitude.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="longitude">Longitude</Label>
          <Input
            id="longitude"
            type="number"
            step="any"
            {...form.register("longitude")}
          />
          {form.formState.errors.longitude && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.longitude.message}
            </p>
          )}
        </div>
      </div>
      <p className="text-muted-foreground -mt-2 text-xs">
        Set both to show this goal on the map view.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="difficulty">Difficulty</Label>
          <Select id="difficulty" {...form.register("difficulty")}>
            <option value="">Not set</option>
            {BUCKET_LIST_DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {BUCKET_LIST_DIFFICULTY_LABELS[d]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="estimated_duration">Estimated duration</Label>
          <Input
            id="estimated_duration"
            {...form.register("estimated_duration")}
            placeholder="e.g. 2 weeks"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
          <Label htmlFor="estimated_currency">Currency</Label>
          <Input
            id="estimated_currency"
            maxLength={3}
            className="uppercase"
            {...form.register("estimated_currency")}
            placeholder="USD"
          />
          {form.formState.errors.estimated_currency && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.estimated_currency.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="best_season">Best season</Label>
          <Input
            id="best_season"
            {...form.register("best_season")}
            placeholder="e.g. March–May"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" rows={3} {...form.register("description")} />
      </div>

      <div>
        <Label htmlFor="tags">Tags</Label>
        <Controller
          control={form.control}
          name="tags"
          render={({ field }) => (
            <Input
              id="tags"
              value={(field.value ?? []).join(", ")}
              onChange={(e) =>
                field.onChange(
                  e.target.value
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean),
                )
              }
              placeholder="bucket-list, once-in-a-lifetime"
            />
          )}
        />
        <p className="text-muted-foreground mt-1 text-xs">Comma-separated.</p>
      </div>

      <div>
        <Label htmlFor="reference_urls">Reference links</Label>
        <Controller
          control={form.control}
          name="reference_urls"
          render={({ field }) => (
            <Textarea
              id="reference_urls"
              rows={2}
              value={(field.value ?? []).join("\n")}
              onChange={(e) =>
                field.onChange(
                  e.target.value
                    .split("\n")
                    .map((t) => t.trim())
                    .filter(Boolean),
                )
              }
              placeholder="One link per line"
            />
          )}
        />
      </div>

      <div>
        <Label htmlFor="linked_trip_id">Linked trip</Label>
        <Select id="linked_trip_id" {...form.register("linked_trip_id")}>
          <option value="">Not linked to a trip</option>
          {trips.map((trip) => (
            <option key={trip.id} value={trip.id}>
              {trip.name}
            </option>
          ))}
        </Select>
      </div>

      <fieldset className="border-border space-y-4 rounded-lg border p-4">
        <legend className="text-foreground px-1 text-sm font-medium">
          Completion (once done)
        </legend>
        <div>
          <Label htmlFor="completed_at">Completion date</Label>
          <Input id="completed_at" type="date" {...form.register("completed_at")} />
        </div>
        <div>
          <Label htmlFor="completion_notes">Completion notes</Label>
          <Textarea
            id="completion_notes"
            rows={2}
            {...form.register("completion_notes")}
          />
        </div>
      </fieldset>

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
