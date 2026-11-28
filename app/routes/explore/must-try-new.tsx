import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { MustTryForm } from "~/features/must-try/MustTryForm";
import { mustTryPayloadSchema } from "~/features/must-try/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/must-try-new";

export const meta: Route.MetaFunction = () => [{ title: "New must-try — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: trips }, { data: places }] = await Promise.all([
    supabase.from("trips").select("id, name").is("archived_at", null).order("name"),
    supabase.from("places").select("id, name").order("name"),
  ]);
  return { trips: trips ?? [], places: places ?? [] };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const payload = await request.json();
  const parsed = mustTryPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase
    .from("must_try_items")
    .insert({ ...parsed.data, user_id: userId! });

  if (error) return data({ error: error.message }, { headers, status: 400 });

  return redirect("/explore/must-try", { headers });
}

export default function NewMustTry({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <div>
      <BackLink to="/explore/must-try" label="Must-try" />
      <PageHeader title="New must-try" />
      <MustTryForm
        submitLabel="Save"
        serverError={actionData?.error}
        trips={loaderData.trips}
        places={loaderData.places}
      />
    </div>
  );
}
