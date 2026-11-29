import { FileDown } from "lucide-react";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";
import { listTripFiles } from "~/features/export/export-helpers";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/export-files";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData ? `${loaderData.trip.name} files — Trailbook` : "Files — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error } = await supabase
    .from("trips")
    .select("id, name")
    .eq("id", params.tripId)
    .single();

  if (error || !trip) throw new Response("Trip not found.", { status: 404 });

  const files = await listTripFiles(supabase, params.tripId!);

  return { trip, files };
}

export default function ExportFiles({ loaderData }: Route.ComponentProps) {
  const { trip, files } = loaderData;

  return (
    <div>
      <BackLink to="/more/export" label="Export" />
      <PageHeader
        title="Files"
        description={`Documents and expense receipts attached to ${trip.name}. Each link is valid for 5 minutes.`}
      />
      {files.length === 0 ? (
        <EmptyState
          icon={FileDown}
          title="No files attached"
          description="This trip has no documents or expense receipts yet."
        />
      ) : (
        <ul className="space-y-2">
          {files.map((file) => (
            <li key={file.url} className="border-border rounded-md border p-3 text-sm">
              <a
                href={file.url}
                download
                className="text-primary flex items-center gap-2 underline"
              >
                <FileDown aria-hidden="true" className="size-4 shrink-0" />
                {file.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
