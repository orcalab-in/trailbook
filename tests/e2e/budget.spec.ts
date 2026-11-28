import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  // Cascades to budget_allocations and expenses via their trip_id foreign keys.
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("set a budget allocation, add an expense, and see it in the summary", async ({
  page,
}) => {
  const tripName = `E2E Budget Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByLabel("Budget").fill("1000");
    await page.getByLabel("Currency").fill("USD");
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open budget" }).click();
    await expect(
      page.getByRole("heading", { name: "Budget & expenses", exact: true }),
    ).toBeVisible();

    // Allocate 200 to Food, then save. A typed-then-submitted value
    // would still show "200" even if the save silently failed (nothing
    // clears the field), so wait on a state change that can only come
    // from the server's revalidated data: the category breakdown card,
    // hidden while every category is untouched, appearing once Food
    // has a real allocation.
    await page.getByLabel("Food").fill("200");
    await page.getByRole("button", { name: "Save allocations" }).click();
    await expect(page.getByRole("heading", { name: "Category breakdown" })).toBeVisible();

    // Now that we know the save round-tripped, a fresh load should
    // show the same value coming straight from the server.
    await page.reload();
    await expect(page.getByLabel("Food")).toHaveValue("200");

    // Add an expense against that category.
    await page.getByRole("link", { name: "Add expense" }).click();
    await page.getByLabel("Title").fill("Street food tour");
    await page.getByLabel("Amount", { exact: true }).fill("45");
    await page.getByLabel("Currency", { exact: true }).fill("USD");
    await page.getByLabel("Category").selectOption("food");
    await page.getByRole("button", { name: "Add expense" }).click();

    await expect(page.getByText("Street food tour")).toBeVisible();
    await expect(page.getByText("Actual spend", { exact: true })).toBeVisible();
    await expect(page.getByText("USD 45").first()).toBeVisible();

    // Upload, then remove, a receipt on the expense's own page — the
    // first real Supabase Storage use in the app.
    await page.getByRole("link", { name: "Street food tour", exact: true }).click();
    await page.locator('input[type="file"]').setInputFiles({
      name: "receipt.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await expect(page.getByRole("button", { name: "View receipt" })).toBeVisible();
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByRole("button", { name: "Upload receipt" })).toBeVisible();

    await page.getByRole("link", { name: "Budget & expenses" }).click();

    // Delete the expense and confirm it's gone.
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Delete Street food tour" }).click();
    await expect(page.getByText("Street food tour")).toHaveCount(0);
  } finally {
    await deleteTripByName(tripName);
  }
});
