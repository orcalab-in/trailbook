import { LogOut } from "lucide-react";
import { Form, data, useActionData, useLoaderData, useNavigation } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { requireSession } from "~/lib/supabase/session";
import { profileUpdateSchema } from "~/lib/validation/profile";

import type { Route } from "./+types/settings";

export const meta: Route.MetaFunction = () => [{ title: "Settings — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, userId } = await requireSession(request);
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("display_name, home_currency, date_format, timezone")
    .eq("id", userId!)
    .single();

  if (error) {
    throw new Response("Could not load profile.", { status: 500 });
  }

  return { profile };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const formData = await request.formData();

  const parsed = profileUpdateSchema.safeParse({
    display_name: formData.get("display_name"),
    home_currency: formData.get("home_currency"),
    date_format: formData.get("date_format"),
    timezone: formData.get("timezone"),
  });

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", userId!);

  if (error) {
    return data({ error: error.message }, { headers, status: 400 });
  }

  return data({ success: true as const }, { headers });
}

export default function SettingsPage() {
  const { profile } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Settings"
        description="Profile, home currency, date format and theme."
      />

      <div className="max-w-md space-y-8">
        <Form method="post" className="space-y-4">
          <div>
            <Label htmlFor="display_name">Display name</Label>
            <Input
              id="display_name"
              name="display_name"
              defaultValue={profile.display_name ?? ""}
              placeholder="Your name"
            />
          </div>

          <div>
            <Label htmlFor="home_currency">Home currency</Label>
            <Input
              id="home_currency"
              name="home_currency"
              defaultValue={profile.home_currency}
              maxLength={3}
              className="uppercase"
              required
            />
            <p className="text-muted-foreground mt-1 text-xs">
              3-letter ISO 4217 code, e.g. INR, USD, EUR.
            </p>
          </div>

          <div>
            <Label htmlFor="date_format">Date format</Label>
            <select
              id="date_format"
              name="date_format"
              defaultValue={profile.date_format}
              required
              className="border-border bg-surface text-foreground h-11 w-full rounded-md border px-3 text-sm"
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            </select>
          </div>

          <div>
            <Label htmlFor="timezone">Timezone</Label>
            <Input
              id="timezone"
              name="timezone"
              defaultValue={profile.timezone ?? ""}
              placeholder="Asia/Kolkata"
            />
          </div>

          {actionData && "error" in actionData && (
            <p role="alert" className="text-danger text-sm">
              {actionData.error}
            </p>
          )}
          {actionData && "success" in actionData && (
            <p role="status" className="text-success text-sm">
              Settings saved.
            </p>
          )}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save changes"}
          </Button>
        </Form>

        <Form method="post" action="/auth/sign-out">
          <Button type="submit" variant="secondary">
            <LogOut aria-hidden="true" className="size-4" />
            Sign out
          </Button>
        </Form>
      </div>
    </div>
  );
}
