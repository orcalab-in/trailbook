import { Form, Link, data, redirect, useActionData, useNavigation } from "react-router";

import { AuthShell } from "~/components/layout/AuthShell";
import { Button } from "~/components/ui/Button";
import { Input } from "~/components/ui/Input";
import { Label } from "~/components/ui/Label";
import { createSupabaseServerClient } from "~/lib/supabase/server";
import { credentialsSchema } from "~/lib/validation/auth";

import type { Route } from "./+types/sign-up";

export const meta: Route.MetaFunction = () => [{ title: "Sign up — Trailbook" }];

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
  const { data: signUpData, error } = await supabase.auth.signUp(parsed.data);

  if (error) {
    return data({ error: error.message }, { headers, status: 400 });
  }

  // A session comes back immediately only if the project doesn't require
  // email confirmation. Otherwise there's nothing to redirect to yet.
  if (signUpData.session) {
    return redirect("/", { headers });
  }

  return data({ confirmEmail: true as const }, { headers });
}

export default function SignUp() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  if (actionData && "confirmEmail" in actionData) {
    return (
      <AuthShell title="Check your email">
        <p className="text-muted-foreground text-sm">
          We've sent a confirmation link to your email address. Click it to finish
          creating your account, then come back and sign in.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      description="Plan, budget and prepare for your next trip."
    >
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
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        {actionData && "error" in actionData && (
          <p role="alert" className="text-danger text-sm">
            {actionData.error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </Form>
      <p className="text-muted-foreground mt-4 text-center text-sm">
        Already have an account?{" "}
        <Link to="/auth/sign-in" className="text-primary font-medium">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
