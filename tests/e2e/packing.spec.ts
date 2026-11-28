import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  // Cascades to packing_items via its trip_id foreign key.
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("add a packing item, mark it packed, edit it, then delete it", async ({ page }) => {
  const tripName = `E2E Packing Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open packing list" }).click();
    await expect(
      page.getByRole("heading", { name: "Packing list", exact: true }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Add item" }).click();
    await page.getByLabel("Item").fill("Hiking boots");
    await page.getByLabel("Category").selectOption("clothing");
    await page.getByLabel("Quantity").fill("1");
    await page.getByRole("button", { name: "Add item" }).click();
    await expect(page.getByText("Hiking boots")).toBeVisible();
    await expect(page.getByText(/0 of 1 packed/)).toBeVisible();

    // Not `.check()`: the checkbox is a plain controlled input that
    // submits a real form and re-renders from the server response rather
    // than updating local state, so Playwright's own pre/post state
    // verification is too strict here — a plain click plus asserting the
    // server-confirmed result is the right check.
    await page.getByRole("checkbox", { name: "Mark Hiking boots as packed" }).click();
    await expect(page.getByText(/1 of 1 packed/)).toBeVisible();
    await expect(
      page.getByRole("checkbox", { name: "Mark Hiking boots as not packed" }),
    ).toBeChecked();

    await page.getByRole("link", { name: "Edit Hiking boots" }).click();
    await page.getByLabel("Item").fill("Waterproof hiking boots");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Waterproof hiking boots")).toBeVisible();

    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Delete Waterproof hiking boots" }).click();
    await expect(page.getByText("Waterproof hiking boots")).toHaveCount(0);
  } finally {
    await deleteTripByName(tripName);
  }
});
