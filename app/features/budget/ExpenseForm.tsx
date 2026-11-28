import { useForm } from "react-hook-form";
import { Link, useNavigation, useSubmit } from "react-router";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { Select } from "~/components/ui/Select";
import { Textarea } from "~/components/ui/Textarea";
import { useOnlineStatus } from "~/lib/offline/online-status";

import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  EXPENSE_STATUSES,
  EXPENSE_STATUS_LABELS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
} from "./expense-category";
import {
  type ExpenseFormData,
  type ExpenseFormValues,
  expenseFormSchema,
} from "./schema";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function emptyDefaults(tripCurrency: string | null): ExpenseFormValues {
  return {
    title: "",
    amount: "",
    currency: tripCurrency ?? "",
    category: "other",
    date: todayIso(),
    time: "",
    merchant: "",
    payment_method: "",
    status: "actual",
    notes: "",
    place_id: "",
    booking_id: "",
    base_amount: "",
    base_currency: "",
    exchange_rate: "",
    exchange_rate_date: "",
    exchange_rate_source: "",
  };
}

export function ExpenseForm({
  defaultValues,
  submitLabel,
  serverError,
  tripCurrency,
  places,
  bookings,
  cancelTo,
  onOfflineSubmit,
}: {
  defaultValues?: Partial<ExpenseFormValues>;
  submitLabel: string;
  serverError?: string;
  tripCurrency: string | null;
  places: { id: string; name: string }[];
  bookings: { id: string; title: string }[];
  cancelTo: string;
  /** When provided, called instead of a normal form submission while
   * offline — only the "create" flow passes this (see
   * budget-expense-new.tsx); editing offline isn't queued (spec section
   * 10 only names expense *creation* — DECISIONS.md M7-02). */
  onOfflineSubmit?: (values: ExpenseFormData) => void;
}) {
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const isOnline = useOnlineStatus();

  const form = useForm<ExpenseFormValues, unknown, ExpenseFormData>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: { ...emptyDefaults(tripCurrency), ...defaultValues },
  });

  const onValid = (values: ExpenseFormData) => {
    if (!isOnline && onOfflineSubmit) {
      onOfflineSubmit(values);
      return;
    }
    void submit(values, { method: "post", encType: "application/json" });
  };

  return (
    <form
      onSubmit={form.handleSubmit(onValid)}
      className="max-w-2xl space-y-6"
      noValidate
    >
      {/* Quick-add essentials first, so the common phone flow (title,
          amount, currency, category, date) never needs scrolling past
          the optional fields below. */}
      <div>
        <Label htmlFor="title">Title</Label>
        <Input id="title" {...form.register("title")} placeholder="Taxi to airport" />
        {form.formState.errors.title && (
          <p role="alert" className="text-danger mt-1 text-sm">
            {form.formState.errors.title.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="amount">Amount</Label>
          <Input
            id="amount"
            type="number"
            step="any"
            inputMode="decimal"
            {...form.register("amount")}
          />
          {form.formState.errors.amount && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.amount.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            {...form.register("currency")}
            placeholder="USD"
            maxLength={3}
          />
          {form.formState.errors.currency && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.currency.message}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="category">Category</Label>
          <Select id="category" {...form.register("category")}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {EXPENSE_CATEGORY_LABELS[c]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" {...form.register("status")}>
            {EXPENSE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {EXPENSE_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" {...form.register("date")} />
          {form.formState.errors.date && (
            <p role="alert" className="text-danger mt-1 text-sm">
              {form.formState.errors.date.message}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="time">Time (optional)</Label>
          <Input id="time" type="time" {...form.register("time")} />
        </div>
      </div>

      <div>
        <Label htmlFor="merchant">Merchant</Label>
        <Input id="merchant" {...form.register("merchant")} placeholder="Optional" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="payment_method">Payment method</Label>
          <Select id="payment_method" {...form.register("payment_method")}>
            <option value="">Not set</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="place_id">Place</Label>
          <Select id="place_id" {...form.register("place_id")}>
            <option value="">None</option>
            {places.map((place) => (
              <option key={place.id} value={place.id}>
                {place.name}
              </option>
            ))}
          </Select>
        </div>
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
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" rows={3} {...form.register("notes")} />
      </div>

      <fieldset className="border-border space-y-4 rounded-lg border p-4">
        <legend className="text-foreground px-1 text-sm font-medium">
          Currency conversion (optional)
        </legend>
        <p className="text-muted-foreground -mt-2 text-xs">
          No conversion is done automatically — enter the amount and rate you already
          know, and it's kept exactly as entered (spec 7.11).
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="base_amount">Amount in your home currency</Label>
            <Input
              id="base_amount"
              type="number"
              step="any"
              inputMode="decimal"
              {...form.register("base_amount")}
            />
            {form.formState.errors.base_amount && (
              <p role="alert" className="text-danger mt-1 text-sm">
                {form.formState.errors.base_amount.message}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="base_currency">Home currency</Label>
            <Input
              id="base_currency"
              {...form.register("base_currency")}
              placeholder="USD"
              maxLength={3}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="exchange_rate">Exchange rate</Label>
            <Input
              id="exchange_rate"
              type="number"
              step="any"
              inputMode="decimal"
              {...form.register("exchange_rate")}
            />
          </div>
          <div>
            <Label htmlFor="exchange_rate_date">Rate date</Label>
            <Input
              id="exchange_rate_date"
              type="date"
              {...form.register("exchange_rate_date")}
            />
          </div>
          <div>
            <Label htmlFor="exchange_rate_source">Rate source</Label>
            <Input
              id="exchange_rate_source"
              {...form.register("exchange_rate_source")}
              placeholder="e.g. my bank, xe.com"
            />
          </div>
        </div>
      </fieldset>

      {serverError && (
        <p role="alert" className="text-danger text-sm">
          {serverError}
        </p>
      )}

      {!isOnline && onOfflineSubmit && (
        <p className="text-muted-foreground text-sm">
          You&apos;re offline — this will be saved and synced automatically once
          you&apos;re back online.
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "Saving…"
            : !isOnline && onOfflineSubmit
              ? "Save offline"
              : submitLabel}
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
