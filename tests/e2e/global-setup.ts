import { createClient } from "@supabase/supabase-js";

export const E2E_USER = {
  email: "e2e-test@trailbook.local",
  password: "e2e-test-password-123",
};

/** Ensures a fixed, reusable e2e test account exists so specs can sign in
 * through the real UI against the live Supabase project, without creating
 * (and needing to clean up) a fresh user on every run. */
export default async function globalSetup() {
  const url = process.env.SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error(
      "SUPABASE_URL / SUPABASE_SECRET_KEY must be set (e.g. in .env.local) to run e2e tests.",
    );
  }

  const admin = createClient(url, secretKey);
  const { error } = await admin.auth.admin.createUser({
    email: E2E_USER.email,
    password: E2E_USER.password,
    email_confirm: true,
  });

  if (error && !error.message.includes("already been registered")) {
    throw error;
  }
}
