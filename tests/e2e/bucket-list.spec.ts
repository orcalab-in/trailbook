import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteBucketListItemByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  const { error } = await admin.from("bucket_list_items").delete().eq("name", name);
  if (error)
    throw new Error(`Failed to clean up bucket-list item "${name}": ${error.message}`);
}

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("create a bucket-list goal, filter for it, mark it complete, then edit and delete it", async ({
  page,
}) => {
  const goalName = `E2E Trek the Annapurna Circuit ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/bucket-list");
    await page.getByRole("link", { name: "New goal" }).click();
    await page.getByLabel("Name").fill(goalName);
    await page.getByLabel("Category").selectOption("adventure");
    await page.getByLabel("Destination").fill("Annapurna");
    await page.getByLabel("Country").fill("Nepal");
    await page.getByRole("button", { name: "Save goal" }).click();
    await expect(page.getByRole("heading", { name: goalName })).toBeVisible();

    // Filtering the index by category and status should still surface it.
    await page.goto("/bucket-list");
    await page.getByLabel("Search goals").fill(goalName);
    await page.getByRole("button", { name: "Filter" }).click();
    await expect(page.getByText(goalName)).toBeVisible();

    // Switching to map view shouldn't crash the page, whether or not a
    // Mapbox token is configured in this environment (see
    // app/lib/maps/MapView.tsx's provider-abstraction fallback).
    await page.getByRole("link", { name: "Map view" }).click();
    await expect(page).toHaveURL(/view=map/);
    await page.getByRole("link", { name: "List view" }).click();
    await expect(page).toHaveURL(/view=list/);

    await page.getByText(goalName).click();
    await expect(page.getByRole("heading", { name: goalName })).toBeVisible();

    await page.getByRole("button", { name: "Mark as completed" }).click();
    await expect(page.getByText("Completed")).toBeVisible();

    await page.getByRole("link", { name: "Edit" }).click();
    await page.getByLabel("Best season").fill("October–November");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("heading", { name: goalName })).toBeVisible();

    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page).toHaveURL(/\/bucket-list$/);
  } finally {
    await deleteBucketListItemByName(goalName);
  }
});

test("convert a bucket-list goal into a trip and link them", async ({ page }) => {
  const goalName = `E2E Climb Kilimanjaro ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/bucket-list/new");
    await page.getByLabel("Name").fill(goalName);
    await page.getByRole("button", { name: "Save goal" }).click();
    await expect(page.getByRole("heading", { name: goalName })).toBeVisible();

    await page.getByRole("link", { name: "Convert to a new trip" }).click();
    await expect(page.getByLabel("Trip name")).toHaveValue(goalName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: goalName })).toBeVisible();
    await expect(page).toHaveURL(/\/trips\//);

    // The bucket-list item should now show the trip it was converted to.
    await page.goto("/bucket-list");
    await page.getByText(goalName).click();
    await expect(page.getByRole("link", { name: goalName, exact: true })).toBeVisible();
  } finally {
    await deleteTripByName(goalName);
    await deleteBucketListItemByName(goalName);
  }
});
