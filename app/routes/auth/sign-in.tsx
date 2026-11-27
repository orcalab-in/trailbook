import { Form, Link, data, redirect, useActionData, useNavigation } from "react-router";

import { AuthShell } from "~/components/layout/AuthShell";
import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { createSupabaseServerClient } from "~/lib/supabase/server";
import { credentialsSchema } from "~/lib/validation/auth";

import type { Route } from "./+types/sign-in";

export const meta: Route.MetaFunction = () => [{ title: "Sign in — Trailbook" }];

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 },
    );
  }

  const { supabase, headers } = createSupabaseServerClient(request);
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    // Deliberately generic — never confirm whether the email or the
    // password was the one that was wrong.
    return data({ error: "Incorrect email or password." }, { headers, status: 400 });
  }

  return redirect("/", { headers });
}

export default function SignIn() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <AuthShell title="Sign in" description="Welcome back.">
      <Form method="post" className="space-y-4" noValidate>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
        {actionData?.error && (
          <p role="alert" className="text-danger text-sm">
            {actionData.error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </Form>
      <p className="text-muted-foreground mt-4 text-center text-sm">
        Don't have an account?{" "}
        <Link to="/auth/sign-up" className="text-primary font-medium">
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}
