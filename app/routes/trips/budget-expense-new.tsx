import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { ExpenseForm } from "~/features/budget/ExpenseForm";
import { expensePayloadSchema } from "~/features/budget/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/budget-expense-new";

export const meta: Route.MetaFunction = () => [{ title: "Add expense — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: trip, error }, { data: places }, { data: bookings }] = await Promise.all(
    [
      supabase
        .from("trips")
        .select("id, name, budget_currency")
        .eq("id", params.tripId)
        .single(),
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
    ],
  );

  if (error || !trip) throw new Response("Trip not found.", { status: 404 });

  return { trip, places: places ?? [], bookings: bookings ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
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

  const { error } = await supabase.from("expenses").insert({
    ...rest,
    expense_at,
    trip_id: params.tripId!,
    user_id: userId!,
  });

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/budget`, { headers });
}

export default function NewExpense({ loaderData, actionData }: Route.ComponentProps) {
  const { trip, places, bookings } = loaderData;

  return (
    <div>
      <BackLink to={`/trips/${trip.id}/budget`} label="Budget & expenses" />
      <PageHeader title="Add expense" />
      <ExpenseForm
        submitLabel="Add expense"
        serverError={actionData?.error}
        tripCurrency={trip.budget_currency}
        places={places}
        bookings={bookings}
        cancelTo={`/trips/${trip.id}/budget`}
      />
    </div>
  );
}
