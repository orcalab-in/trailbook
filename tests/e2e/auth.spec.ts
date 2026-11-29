import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { E2E_USER } from "./global-setup";

async function deleteUserByEmail(email: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  const {
    data: { users },
  } = await admin.auth.admin.listUsers();
  const user = users.find((u) => u.email === email);
  if (user) await admin.auth.admin.deleteUser(user.id);
}

test("unauthenticated visitors are redirected to sign in", async ({ page }) => {
  await page.goto("/more/settings");
  await expect(page).toHaveURL(/\/auth\/sign-in$/);
});

test("sign in with the wrong password shows an inline error, not a crash", async ({
  page,
}) => {
  await page.goto("/auth/sign-in");
  await page.getByLabel("Email").fill(E2E_USER.email);
  await page.getByLabel("Password").fill("definitely-the-wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("alert")).toHaveText("Incorrect email or password.");
  await expect(page).toHaveURL(/\/auth\/sign-in$/);
});

test("sign up rejects an invalid email before hitting the server error path", async ({
  page,
}) => {
  await page.goto("/auth/sign-up");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByLabel("Password").fill("a-fine-password");
  await page.getByRole("button", { name: "Create account" }).click();

  // Native HTML validation blocks submission; the field itself is invalid.
  const emailIsValid = await page.getByLabel("Email").evaluate((el: HTMLInputElement) => {
    return el.validity.valid;
  });
  expect(emailIsValid).toBe(false);
});

test("signing up with a fresh email reaches a handled outcome, never a crash", async ({
  page,
}) => {
  // Supabase Auth's signUp() rejects both the `.local` TLD the
  // admin-API-seeded E2E_USER uses (that one bypasses this check by
  // being created via the admin API, not signUp()) and IANA's reserved
  // example.com/.org/.test/etc — its own documented error is literally
  // "Example and test domains are currently not supported." A domain
  // that isn't on that reserved/disposable list is required here.
  const email = `e2e-signup-${Date.now()}@trailbook-e2e-test.com`;

  try {
    await page.goto("/auth/sign-up");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("a-fine-password-123");
    await page.getByRole("button", { name: "Create account" }).click();

    // A genuinely fresh email reaches one of three outcomes depending on
    // this project's confirm-email setting and its own (shared,
    // rate-limited) email-sending quota — all three are the real
    // signUp() flow handled correctly by the app's own UI, which is what
    // this test is actually verifying; what it must never do is crash to
    // the root error boundary.
    await expect(
      page
        .getByRole("heading", { name: "Welcome to Trailbook" })
        .or(page.getByRole("heading", { name: "Check your email" }))
        .or(page.getByRole("alert")),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Something went wrong" })).toHaveCount(
      0,
    );
  } finally {
    await deleteUserByEmail(email);
  }
});

test("settings page round-trips a profile update", async ({ page }) => {
  await page.goto("/auth/sign-in");
  await page.getByLabel("Email").fill(E2E_USER.email);
  await page.getByLabel("Password").fill(E2E_USER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to Trailbook" })).toBeVisible();

  await page.goto("/more/settings");
  const displayName = page.getByLabel("Display name");
  await displayName.fill(`E2E Tester ${Date.now()}`);
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(page.getByText("Settings saved.")).toBeVisible();
});
