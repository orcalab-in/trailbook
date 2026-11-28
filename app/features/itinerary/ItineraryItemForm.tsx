import { useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";

import {
  LOCATION_CATEGORIES,
  LOCATION_CATEGORY_LABELS,
} from "~/features/shared/location-category";

import {
  type ItineraryItemFormData,
  type ItineraryItemFormValues,
  ITINERARY_STATUS_LABELS,
  ITINERARY_STATUSES,
  itineraryItemFormSchema,
} from "./schema";

const emptyDefaults: ItineraryItemFormValues = {
  title: "",
  description: "",
  category: "activity",
  status: "idea",
  day: "",
  start_time: "",
  end_time: "",
  timezone: "",
  place_id: "",
  booking_id: "",
  location_text: "",
  cost_estimate: "",
  cost_currency: "",
  url: "",
};

export function ItineraryItemForm({
  defaultValues,
  submitLabel,
  serverError,
  places,
  bookings,
  cancelTo,
}: {
  defaultValues?: Partial<ItineraryItemFormValues>;
  submitLabel: string;
  serverError?: string;
  places: { id: string; name: string }[];
  bookings: { id: string; title: string }[];
  cancelTo: string;
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<ItineraryItemFormValues, unknown, ItineraryItemFormData>({
    resolver: zodResolver(itineraryItemFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const onValid = (values: ItineraryItemFormData) => {
    void submit(values, { method: "post", encType: "application/json" });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onValid)}
      className="max-w-2xl space-y-6"
      noValidate
    >
      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          {...form.register("title")}
          placeholder="Visit the old monastery"
        />
        {form.formState.errors.title && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.title.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">Category</Label>
          <Select id="category" {...form.register("category")}>
            {LOCATION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {LOCATION_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...form.register("status")}>
            {ITINERARY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {ITINERARY_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="day">Day</Label>
          <Input id="day" type="date" {...form.register("day")} />
          {form.formState.errors.day && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.day.message}
            </p>
          )}
          <p className="text-muted-foreground mt-1 text-xs">
            Leave blank to leave unscheduled.
          </p>
        </div>
        <div>
          <Label htmlFor="start_time">Start time</Label>
          <Input id="start_time" type="time" {...form.register("start_time")} />
        </div>
        <div>
          <Label htmlFor="end_time">End time</Label>
          <Input id="end_time" type="time" {...form.register("end_time")} />
          {form.formState.errors.end_time && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.end_time.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="timezone">Timezone</Label>
        <Input id="timezone" {...form.register("timezone")} placeholder="Asia/Kolkata" />
        {form.formState.errors.timezone && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.timezone.message}
          </p>
        )}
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

      <div>
        <Label htmlFor="booking_id">Linked booking</Label>
        <Select id="booking_id" {...form.register("booking_id")}>
          <option value="">Not linked to a booking</option>
          {bookings.map((booking) => (
            <option key={booking.id} value={booking.id}>
              {booking.title}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="location_text">Location</Label>
        <Input
          id="location_text"
          {...form.register("location_text")}
          placeholder="Manually entered location (if not linking a saved place)"
        />
      </div>

      <div>
        <Label htmlFor="description">Notes</Label>
        <Textarea id="description" rows={3} {...form.register("description")} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="cost_estimate">Cost estimate</Label>
          <Input
            id="cost_estimate"
            type="number"
            min={0}
            step="0.01"
            {...form.register("cost_estimate")}
          />
          {form.formState.errors.cost_estimate && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.cost_estimate.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="cost_currency">Currency</Label>
          <Input
            id="cost_currency"
            maxLength={3}
            className="uppercase"
            {...form.register("cost_currency")}
            placeholder="INR"
          />
          {form.formState.errors.cost_currency && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.cost_currency.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="url">Booking link</Label>
          <Input id="url" {...form.register("url")} />
        </div>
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
