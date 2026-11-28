import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/budget-export";

const COLUMNS = [
  "Date",
  "Time",
  "Title",
  "Category",
  "Status",
  "Amount",
  "Currency",
  "Base amount",
  "Base currency",
  "Exchange rate",
  "Exchange rate date",
  "Exchange rate source",
  "Merchant",
  "Payment method",
  "Place",
  "Notes",
] as const;

function csvField(value: string | number | null | undefined): string {
  const s = value == null ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("name")
    .eq("id", params.tripId)
    .single();

  if (tripError || !trip) throw new Response("Trip not found.", { status: 404 });

  const { data: expenses, error } = await supabase
    .from("expenses")
    .select("*, places(name)")
    .eq("trip_id", params.tripId)
    .order("expense_at");

  if (error) throw new Response("Could not export expenses.", { status: 500 });

  const rows = (expenses ?? []).map((e) => {
    const expenseAt = new Date(e.expense_at);
    return [
      expenseAt.toISOString().slice(0, 10),
      expenseAt.toISOString().slice(11, 16),
      e.title,
      e.category,
      e.status,
      e.amount,
      e.currency,
      e.base_amount,
      e.base_currency,
      e.exchange_rate,
      e.exchange_rate_date,
      e.exchange_rate_source,
      e.merchant,
      e.payment_method,
      e.places?.name ?? null,
      e.notes,
    ];
  });

  const csv = [COLUMNS, ...rows].map((row) => row.map(csvField).join(",")).join("\r\n");

  const filename = `${trip.name.replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}-expenses.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
