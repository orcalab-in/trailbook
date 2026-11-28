import { FileText } from "lucide-react";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";

import { DocumentUpload } from "~/features/documents/DocumentUpload";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/documents";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData
      ? `${loaderData.trip.name} documents — Trailbook`
      : "Documents — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase, userId } = await requireSession(request);
  const { data: trip, error } = await supabase
    .from("trips")
    .select("id, name")
    .eq("id", params.tripId)
    .single();

  if (error || !trip) throw new Response("Trip not found.", { status: 404 });

  const [{ data: documents }, { data: bookings }] = await Promise.all([
    supabase
      .from("documents")
      .select("*")
      .eq("trip_id", params.tripId)
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select("id, title")
      .eq("trip_id", params.tripId!)
      .order("title"),
  ]);

  return {
    trip,
    documents: documents ?? [],
    bookings: bookings ?? [],
    userId: userId!,
  };
}

export default function Documents({ loaderData }: Route.ComponentProps) {
  const { trip, documents, bookings, userId } = loaderData;

  return (
    <div>
      <BackLink to={`/trips/${trip.id}`} label={trip.name} />
      <PageHeader
        title="Documents"
        description="Passports, insurance, tickets and other files for this trip — kept private, viewed only through short-lived signed links."
      />

      {documents.length === 0 && bookings.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description="Upload a passport scan, insurance policy or other file to keep it with this trip."
        />
      ) : null}

      <Card>
        <DocumentUpload
          userId={userId}
          tripId={trip.id}
          bookings={bookings}
          documents={documents}
        />
      </Card>
    </div>
  );
}
