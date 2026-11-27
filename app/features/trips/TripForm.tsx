import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";

import {
  TRIP_STATUSES,
  type TripFormData,
  type TripFormValues,
  tripFormSchema,
} from "./schema";
import { TRIP_STATUS_LABELS } from "./trip-status";

const emptyDefaults: TripFormValues = {
  name: "",
  description: "",
  status: "idea",
  start_date: "",
  end_date: "",
  dates_tentative: false,
  budget_amount: "",
  budget_currency: "",
  home_timezone: "",
  tags: [],
  destinations: [],
};

export function TripForm({
  defaultValues,
  submitLabel,
  serverError,
}: {
  defaultValues?: Partial<TripFormValues>;
  submitLabel: string;
  serverError?: string;
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<TripFormValues, unknown, TripFormData>({
    resolver: zodResolver(tripFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const destinations = useFieldArray({ control: form.control, name: "destinations" });

  const onValid = (values: TripFormData) => {
    void submit(values, { method: "post", encType: "application/json" });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onValid)}
      className="max-w-2xl space-y-6"
      noValidate
    >
      <div>
        <Label htmlFor="name">Trip name</Label>
        <Input id="name" {...form.register("name")} placeholder="Ladakh road trip" />
        {form.formState.errors.name && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          rows={3}
          {...form.register("description")}
          placeholder="What's this trip about?"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...form.register("status")}>
            {TRIP_STATUSES.map((status) => (
              <option key={status} value={status}>
                {TRIP_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-end pb-2.5">
          <label className="text-foreground flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4"
              {...form.register("dates_tentative")}
            />
            Dates are tentative
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="start_date">Start date</Label>
          <Input id="start_date" type="date" {...form.register("start_date")} />
        </div>
        <div>
          <Label htmlFor="end_date">End date</Label>
          <Input id="end_date" type="date" {...form.register("end_date")} />
          {form.formState.errors.end_date && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.end_date.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="budget_amount">Budget</Label>
          <Input
            id="budget_amount"
            type="number"
            min={0}
            step="0.01"
            {...form.register("budget_amount")}
          />
          {form.formState.errors.budget_amount && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.budget_amount.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="budget_currency">Currency</Label>
          <Input
            id="budget_currency"
            maxLength={3}
            className="uppercase"
            {...form.register("budget_currency")}
            placeholder="INR"
          />
          {form.formState.errors.budget_currency && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.budget_currency.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="home_timezone">Home timezone</Label>
          <Input
            id="home_timezone"
            {...form.register("home_timezone")}
            placeholder="Asia/Kolkata"
          />
        </div>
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
              placeholder="mountains, roadtrip, budget"
            />
          )}
        />
        <p className="text-muted-foreground mt-1 text-xs">Comma-separated.</p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-foreground text-sm font-medium">Destinations</span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => destinations.append({ name: "", city: "", country: "" })}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add destination
          </Button>
        </div>

        {destinations.fields.length === 0 && (
          <p className="text-muted-foreground text-sm">
            No destinations yet — add one now, or save as a draft and add it later.
          </p>
        )}

        {destinations.fields.map((field, index) => (
          <div
            key={field.id}
            className="border-border flex items-start gap-2 rounded-md border p-3"
          >
            <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
              <div>
                <Input
                  {...form.register(`destinations.${index}.name`)}
                  placeholder="Destination name"
                  aria-label={`Destination ${index + 1} name`}
                />
                {form.formState.errors.destinations?.[index]?.name && (
                  <p role="alert" className="text-danger mt-1 text-sm">
                    {form.formState.errors.destinations[index]?.name?.message}
                  </p>
                )}
              </div>
              <Input
                {...form.register(`destinations.${index}.city`)}
                placeholder="City (optional)"
                aria-label={`Destination ${index + 1} city`}
              />
              <Input
                {...form.register(`destinations.${index}.country`)}
                placeholder="Country (optional)"
                aria-label={`Destination ${index + 1} country`}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={index === 0}
                onClick={() => destinations.move(index, index - 1)}
                aria-label={`Move destination ${index + 1} up`}
              >
                <ChevronUp aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={index === destinations.fields.length - 1}
                onClick={() => destinations.move(index, index + 1)}
                aria-label={`Move destination ${index + 1} down`}
              >
                <ChevronDown aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => destinations.remove(index)}
                aria-label={`Remove destination ${index + 1}`}
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </div>
        ))}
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
          to="/trips"
          className="text-muted-foreground hover:text-foreground text-sm font-medium"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
