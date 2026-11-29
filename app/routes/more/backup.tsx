import { buildTripExport } from "~/features/export/export-helpers";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/backup";

/** PROJECT_SPEC.md section 12's "a user-friendly backup process" — every
 * trip's core data (same shape as the per-trip export, see
 * `trips/export.tsx`) bundled into one JSON file. */
export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, userId } = await requireSession(request);
  const { data: trips, error } = await supabase
    .from("trips")
    .select("id")
    .eq("user_id", userId!);

  if (error) throw new Response("Could not build backup.", { status: 500 });

  const tripExports = await Promise.all(
    (trips ?? []).map((trip) => buildTripExport(supabase, trip.id)),
  );

  const backup = {
    exportedAt: new Date().toISOString(),
    trips: tripExports.filter((t) => t !== null),
  };

  return new Response(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="trailbook-backup.json"`,
    },
  });
}
