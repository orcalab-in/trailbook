import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import { E2E_USER } from "./global-setup";

/** Shared by every spec that needs an authenticated session — extracted
 * once it was being copy-pasted into a third file. */
export async function signIn(page: Page) {
  await page.goto("/auth/sign-in");
  await page.getByLabel("Email").fill(E2E_USER.email);
  await page.getByLabel("Password").fill(E2E_USER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to Trailbook" })).toBeVisible();
}
