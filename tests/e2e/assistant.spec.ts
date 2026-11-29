import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

// Deliberately does not send a chat message: doing so would call the real
// Anthropic API on every CI run, across both browser projects, incurring
// real recurring cost and asserting against non-deterministic model output.
// This only verifies the deterministic, non-AI parts of the route.

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test("more hub links to the assistant", async ({ page }) => {
  await page.goto("/more");
  await page.getByRole("link", { name: "Assistant", exact: false }).first().click();
  await expect(page).toHaveURL(/\/more\/assistant$/);
  await expect(page.getByRole("heading", { name: "Assistant" })).toBeVisible();
});

test("assistant page renders its configured or unconfigured state", async ({ page }) => {
  await page.goto("/more/assistant");
  await expect(page.getByRole("heading", { name: "Assistant" })).toBeVisible();

  const configured = await page
    .getByPlaceholder("Ask about your trips…")
    .isVisible()
    .catch(() => false);
  if (configured) {
    await expect(page.getByText(/messages left today/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
  } else {
    await expect(page.getByText("Assistant isn't configured")).toBeVisible();
  }
});
