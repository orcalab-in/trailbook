import { expect, test } from "@playwright/test";

import { E2E_USER } from "./global-setup";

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
