import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { ExpenseForm } from "~/features/budget/ExpenseForm";
import { type ExpenseFormValues, expensePayloadSchema } from "~/features/budget/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/budget-expense-edit";

export const meta: Route.MetaFunction = () => [{ title: "Edit expense — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: expense, error }, { data: places }, { data: bookings }] =
    await Promise.all([
      supabase.from("expenses").select("*").eq("id", params.expenseId).single(),
      supabase
        .from("places")
        .select("id, name")
        .or(`trip_id.eq.${params.tripId},trip_id.is.null`)
        .order("name"),
      supabase
        .from("bookings")
        .select("id, title")
        .eq("trip_id", params.tripId!)
        .order("title"),
    ]);

  if (error || !expense) throw new Response("Expense not found.", { status: 404 });

  return { expense, places: places ?? [], bookings: bookings ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = expensePayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { date, time, ...rest } = parsed.data;
  const expense_at = new Date(`${date}T${time || "12:00"}:00Z`).toISOString();

  const { error } = await supabase
    .from("expenses")
    .update({ ...rest, expense_at })
    .eq("id", params.expenseId);

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/budget/expenses/${params.expenseId}`, {
    headers,
  });
}

export default function EditExpense({ loaderData, actionData }: Route.ComponentProps) {
  const { expense, places, bookings } = loaderData;

  const expenseAt = new Date(expense.expense_at);
  const date = expenseAt.toISOString().slice(0, 10);
  const time = expenseAt.toISOString().slice(11, 16);

  const defaultValues: ExpenseFormValues = {
    title: expense.title,
    amount: String(expense.amount),
    currency: expense.currency,
    category: expense.category as ExpenseFormValues["category"],
    date,
    time,
    merchant: expense.merchant ?? "",
    payment_method: (expense.payment_method ?? "") as ExpenseFormValues["payment_method"],
    status: expense.status as ExpenseFormValues["status"],
    notes: expense.notes ?? "",
    place_id: expense.place_id ?? "",
    booking_id: expense.booking_id ?? "",
    base_amount: expense.base_amount != null ? String(expense.base_amount) : "",
    base_currency: expense.base_currency ?? "",
    exchange_rate: expense.exchange_rate != null ? String(expense.exchange_rate) : "",
    exchange_rate_date: expense.exchange_rate_date ?? "",
    exchange_rate_source: expense.exchange_rate_source ?? "",
  };

  return (
    <div>
      <BackLink
        to={`/trips/${expense.trip_id}/budget/expenses/${expense.id}`}
        label="Expense"
      />
      <PageHeader title="Edit expense" />
      <ExpenseForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        tripCurrency={expense.currency}
        places={places}
        bookings={bookings}
        cancelTo={`/trips/${expense.trip_id}/budget/expenses/${expense.id}`}
        defaultValues={defaultValues}
      />
    </div>
  );
}
