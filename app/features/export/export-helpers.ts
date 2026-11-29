import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "~/lib/supabase/database.types";

/** Everything PROJECT_SPEC.md section 12 means by "JSON export of core
 * trip data" / "export individual trip data" — every table a trip's own
 * pages read from, minus the raw storage paths (those are surfaced
 * separately as signed download links by `listTripFiles`, not embedded
 * in the data export — see DECISIONS.md M8-04). Shared by the per-trip
 * export route and the full-account backup so the two can never drift
 * on what "a trip's data" means. */
export async function buildTripExport(
  supabase: SupabaseClient<Database>,
  tripId: string,
) {
  const [
    { data: trip, error: tripError },
    { data: destinations },
    { data: itinerary },
    { data: bookings },
    { data: documents },
    { data: checklist },
    { data: packing },
    { data: allocations },
    { data: expenses },
    { data: mustTryItems },
    { data: bucketListLinks },
  ] = await Promise.all([
    supabase.from("trips").select("*").eq("id", tripId).single(),
    supabase
      .from("trip_destinations")
      .select("*")
      .eq("trip_id", tripId)
      .order("sequence_order"),
    supabase
      .from("itinerary_items")
      .select("*")
      .eq("trip_id", tripId)
      .order("sequence_order"),
    supabase
      .from("bookings")
      .select("*")
      .eq("trip_id", tripId)
      .order("start_at", { ascending: true, nullsFirst: false }),
    supabase
      .from("documents")
      .select(
        "id, title, category, file_name, mime_type, file_size, booking_id, created_at",
      )
      .eq("trip_id", tripId)
      .order("created_at", { ascending: false }),
    supabase
      .from("checklist_items")
      .select("*")
      .eq("trip_id", tripId)
      .order("sequence_order"),
    supabase.from("packing_items").select("*").eq("trip_id", tripId).order("name"),
    supabase.from("budget_allocations").select("*").eq("trip_id", tripId),
    supabase
      .from("expenses")
      .select(
        "id, title, category, status, amount, currency, base_amount, base_currency, exchange_rate, exchange_rate_date, exchange_rate_source, merchant, payment_method, place_id, booking_id, notes, expense_at, created_at",
      )
      .eq("trip_id", tripId)
      .order("expense_at"),
    supabase.from("must_try_items").select("*").eq("trip_id", tripId),
    supabase.from("bucket_list_items").select("*").eq("linked_trip_id", tripId),
  ]);

  if (tripError || !trip) return null;

  return {
    exportedAt: new Date().toISOString(),
    trip,
    destinations: destinations ?? [],
    itinerary: itinerary ?? [],
    bookings: bookings ?? [],
    documents: documents ?? [],
    checklist: checklist ?? [],
    packing: packing ?? [],
    budgetAllocations: allocations ?? [],
    expenses: expenses ?? [],
    mustTryItems: mustTryItems ?? [],
    bucketListLinks: bucketListLinks ?? [],
  };
}

export type TripExport = NonNullable<Awaited<ReturnType<typeof buildTripExport>>>;

/** One short-lived signed link per document and per receipted expense
 * for a trip — the "download attached files" part of spec section 12,
 * as a flat list rather than a zip archive (no new dependency; see
 * DECISIONS.md M8-04). 5 minutes is long enough to click through a
 * trip's files from the export page without the link already having
 * expired, same mechanism `DocumentUpload`/`ReceiptUpload` use
 * client-side at a shorter 60s (those are used immediately on click;
 * this list sits on the page for the user to work through). */
export async function listTripFiles(supabase: SupabaseClient<Database>, tripId: string) {
  const [{ data: documents }, { data: expenses }] = await Promise.all([
    supabase
      .from("documents")
      .select("id, title, file_name, storage_path")
      .eq("trip_id", tripId),
    supabase
      .from("expenses")
      .select("id, title, receipt_path")
      .eq("trip_id", tripId)
      .not("receipt_path", "is", null),
  ]);

  const files: { label: string; url: string }[] = [];

  for (const doc of documents ?? []) {
    const { data } = await supabase.storage
      .from("documents")
      .createSignedUrl(doc.storage_path, 300);
    if (data) files.push({ label: doc.title || doc.file_name, url: data.signedUrl });
  }

  for (const expense of expenses ?? []) {
    if (!expense.receipt_path) continue;
    const { data } = await supabase.storage
      .from("receipts")
      .createSignedUrl(expense.receipt_path, 300);
    if (data) files.push({ label: `Receipt — ${expense.title}`, url: data.signedUrl });
  }

  return files;
}
