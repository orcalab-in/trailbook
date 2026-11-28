import { useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";

import {
  BOOKING_CATEGORIES,
  BOOKING_CATEGORY_LABELS,
  BOOKING_PAYMENT_STATUSES,
  BOOKING_PAYMENT_STATUS_LABELS,
  BOOKING_STATUS_LABELS,
  BOOKING_STATUSES,
} from "./booking-category";
import {
  type BookingFormData,
  type BookingFormValues,
  bookingFormSchema,
} from "./schema";

const emptyDefaults: BookingFormValues = {
  title: "",
  category: "flight",
  provider: "",
  reference_number: "",
  status: "researching",
  start_date: "",
  start_time: "",
  end_date: "",
  end_time: "",
  timezone: "",
  location_text: "",
  cost: "",
  currency: "",
  payment_status: "",
  cancellation_deadline: "",
  url: "",
  notes: "",
};

export function BookingForm({
  defaultValues,
  submitLabel,
  serverError,
  cancelTo,
}: {
  defaultValues?: Partial<BookingFormValues>;
  submitLabel: string;
  serverError?: string;
  cancelTo: string;
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const form = useForm<BookingFormValues, unknown, BookingFormData>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: { ...emptyDefaults, ...defaultValues },
  });

  const onValid = (values: BookingFormData) => {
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
        <Input id="title" {...form.register("title")} placeholder="Flight to Lisbon" />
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
            {BOOKING_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {BOOKING_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...form.register("status")}>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {BOOKING_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="provider">Provider</Label>
          <Input
            id="provider"
            {...form.register("provider")}
            placeholder="TAP Air Portugal"
          />
        </div>
        <div>
          <Label htmlFor="reference_number">Confirmation / reference number</Label>
          <Input id="reference_number" {...form.register("reference_number")} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div>
          <Label htmlFor="start_date">Start date</Label>
          <Input id="start_date" type="date" {...form.register("start_date")} />
          {form.formState.errors.start_date && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.start_date.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="start_time">Start time</Label>
          <Input id="start_time" type="time" {...form.register("start_time")} />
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
        <div>
          <Label htmlFor="end_time">End time</Label>
          <Input id="end_time" type="time" {...form.register("end_time")} />
        </div>
      </div>

      <div>
        <Label htmlFor="timezone">Timezone</Label>
        <Input id="timezone" {...form.register("timezone")} placeholder="Europe/Lisbon" />
      </div>

      <div>
        <Label htmlFor="location_text">Location</Label>
        <Input id="location_text" {...form.register("location_text")} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="cost">Cost</Label>
          <Input id="cost" type="number" min={0} step="0.01" {...form.register("cost")} />
          {form.formState.errors.cost && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.cost.message}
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
            placeholder="EUR"
          />
          {form.formState.errors.currency && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.currency.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="payment_status">Payment status</Label>
          <Select id="payment_status" {...form.register("payment_status")}>
            <option value="">Not set</option>
            {BOOKING_PAYMENT_STATUSES.map((p) => (
              <option key={p} value={p}>
                {BOOKING_PAYMENT_STATUS_LABELS[p]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="cancellation_deadline">Cancellation deadline</Label>
          <Input
            id="cancellation_deadline"
            type="date"
            {...form.register("cancellation_deadline")}
          />
        </div>
        <div>
          <Label htmlFor="url">Booking link</Label>
          <Input id="url" {...form.register("url")} />
        </div>
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" rows={3} {...form.register("notes")} />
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
