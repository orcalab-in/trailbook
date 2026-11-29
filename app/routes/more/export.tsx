import { Download, FileDown, FileJson } from "lucide-react";
import { Link } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/export";

export const meta: Route.MetaFunction = () => [{ title: "Export — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, userId } = await requireSession(request);
  const { data: trips, error } = await supabase
    .from("trips")
    .select("id, name, archived_at")
    .eq("user_id", userId!)
    .order("name");

  if (error) throw new Response("Could not load trips.", { status: 500 });

  return { trips: trips ?? [] };
}

export default function ExportPage({ loaderData }: Route.ComponentProps) {
  const { trips } = loaderData;

  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Export"
        description="Download a backup of your trip data and attachments."
        actions={
          <a href="/more/backup.json" className={buttonClasses()}>
            <Download aria-hidden="true" className="size-4" />
            Export everything
          </a>
        }
      />

      {trips.length === 0 ? (
        <EmptyState
          icon={Download}
          title="Nothing to export yet"
          description="Create a trip first — each trip gets its own JSON export, CSV expense export, and attached-files list."
        />
      ) : (
        <ul className="space-y-3">
          {trips.map((trip) => (
            <li key={trip.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-foreground font-medium">
                  {trip.name}
                  {trip.archived_at && (
                    <span className="text-muted-foreground ml-2 text-xs">Archived</span>
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`/trips/${trip.id}/export.json`}
                    className={buttonClasses("secondary", "sm")}
                  >
                    <FileJson aria-hidden="true" className="size-4" />
                    JSON
                  </a>
                  <a
                    href={`/trips/${trip.id}/budget/export.csv`}
                    className={buttonClasses("secondary", "sm")}
                  >
                    <Download aria-hidden="true" className="size-4" />
                    Expenses CSV
                  </a>
                  <Link
                    to={`/trips/${trip.id}/export/files`}
                    className={buttonClasses("secondary", "sm")}
                  >
                    <FileDown aria-hidden="true" className="size-4" />
                    Files
                  </Link>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
