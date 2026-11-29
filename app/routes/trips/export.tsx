import { buildTripExport } from "~/features/export/export-helpers";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/export";

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const tripExport = await buildTripExport(supabase, params.tripId!);

  if (!tripExport) throw new Response("Trip not found.", { status: 404 });

  const filename = `${tripExport.trip.name.replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}-export.json`;

  return new Response(JSON.stringify(tripExport, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
