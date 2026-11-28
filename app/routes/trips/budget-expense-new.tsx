import { useState } from "react";
import { Link, data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Button } from "~/components/ui/Button";

import { toExpenseAt } from "~/features/budget/budget-helpers";
import { ExpenseForm } from "~/features/budget/ExpenseForm";
import { expensePayloadSchema } from "~/features/budget/schema";
import { enqueueExpenseCreate } from "~/lib/offline/mutation-queue";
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
  const expense_at = toExpenseAt(date, time);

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
  const [savedOffline, setSavedOffline] = useState(false);

  if (savedOffline) {
    return (
      <div>
        <BackLink to={`/trips/${trip.id}/budget`} label="Budget & expenses" />
        <PageHeader title="Add expense" />
        {/* Deliberately doesn't auto-navigate to the budget page: unlike
            the 4 routes with their own offline view cache (trip
            overview, itinerary, checklist, packing — see
            DECISIONS.md M7-04), the budget page has no offline fallback
            yet, so jumping there now would show an error instead of a
            confirmation. */}
        <p className="text-foreground text-sm">
          Saved on this device — it&apos;ll sync to the budget once you&apos;re back
          online.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setSavedOffline(false)}
          >
            Add another
          </Button>
          <Link
            to={`/trips/${trip.id}/budget`}
            className="text-muted-foreground hover:text-foreground text-sm font-medium"
          >
            Back to budget
          </Link>
        </div>
      </div>
    );
  }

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
        onOfflineSubmit={(values) => {
          const { date, time, ...rest } = values;
          void enqueueExpenseCreate(trip.id, {
            ...rest,
            expense_at: toExpenseAt(date, time),
          });
          setSavedOffline(true);
        }}
      />
    </div>
  );
}
