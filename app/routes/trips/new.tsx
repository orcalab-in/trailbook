import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { TripForm } from "~/features/trips/TripForm";
import { type TripFormValues, tripPayloadSchema } from "~/features/trips/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/new";

export const meta: Route.MetaFunction = () => [{ title: "New trip — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const url = new URL(request.url);
  const fromBucketListId = url.searchParams.get("from_bucket_list");

  let fromBucketList: {
    name: string;
    description: string | null;
    destination: string | null;
    country: string | null;
  } | null = null;
  if (fromBucketListId) {
    const { data: item } = await supabase
      .from("bucket_list_items")
      .select("name, description, destination, country")
      .eq("id", fromBucketListId)
      .single();
    fromBucketList = item ?? null;
  }

  return { fromBucketListId, fromBucketList };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const url = new URL(request.url);
  const fromBucketListId = url.searchParams.get("from_bucket_list");

  const payload = await request.json();
  const parsed = tripPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { destinations, ...tripFields } = parsed.data;

  const { data: trip, error } = await supabase
    .from("trips")
    .insert({ ...tripFields, user_id: userId! })
    .select()
    .single();

  if (error || !trip) {
    return data(
      { error: error?.message ?? "Could not create trip." },
      { headers, status: 400 },
    );
  }

  if (destinations.length > 0) {
    const { error: destinationsError } = await supabase.from("trip_destinations").insert(
      destinations.map((destination, index) => ({
        ...destination,
        trip_id: trip.id,
        user_id: userId!,
        sequence_order: index,
      })),
    );

    if (destinationsError) {
      return data({ error: destinationsError.message }, { headers, status: 400 });
    }
  }

  if (fromBucketListId) {
    await supabase
      .from("bucket_list_items")
      .update({ linked_trip_id: trip.id })
      .eq("id", fromBucketListId);
  }

  return redirect(`/trips/${trip.id}`, { headers });
}

export default function NewTrip({ loaderData, actionData }: Route.ComponentProps) {
  const { fromBucketListId, fromBucketList } = loaderData;

  const defaultValues: Partial<TripFormValues> = fromBucketList
    ? {
        name: fromBucketList.name,
        description: fromBucketList.description ?? "",
        destinations: fromBucketList.destination
          ? [
              {
                name: fromBucketList.destination,
                city: "",
                country: fromBucketList.country ?? "",
              },
            ]
          : [],
      }
    : {};

  return (
    <div>
      <BackLink to="/trips" label="Trips" />
      <PageHeader
        title="New trip"
        description="Give it a name — everything else can wait."
      />
      <TripForm
        submitLabel="Create trip"
        serverError={actionData?.error}
        defaultValues={defaultValues}
      />
      {fromBucketListId && !fromBucketList && (
        <p className="text-muted-foreground mt-2 text-xs">
          The bucket-list goal this was started from could not be found — continuing
          without it.
        </p>
      )}
    </div>
  );
}
