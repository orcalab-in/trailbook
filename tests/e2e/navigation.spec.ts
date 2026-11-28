import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

test.beforeEach(async ({ page }) => {
  await signIn(page);
});

test("desktop sidebar links to every primary section", async ({ page }) => {
  const sidebar = page.getByRole("navigation", { name: "Primary" }).first();
  for (const label of ["Trips", "Explore", "Bucket List", "More"]) {
    await sidebar.getByRole("link", { name: label }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(label, {
      ignoreCase: true,
    });
  }
});

test("more hub links to expenses", async ({ page }) => {
  await page.goto("/more");
  await page.getByRole("link", { name: "Expenses", exact: false }).first().click();
  await expect(page).toHaveURL(/\/more\/expenses$/);
  await expect(page.getByRole("heading", { name: "Expenses" })).toBeVisible();
});
