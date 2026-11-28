import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  // Cascades to itinerary_items via its trip_id foreign key.
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("add itinerary items, see an overlap warning, and move one between days", async ({
  page,
}) => {
  const tripName = `E2E Day Planner Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open itinerary" }).click();
    await expect(
      page.getByRole("heading", { name: "Itinerary", exact: true }),
    ).toBeVisible();

    // First item: Day 1, 10:00–12:00.
    await page.getByRole("link", { name: "Add item" }).click();
    await page.getByLabel("Title").fill("Visit the fort");
    await page.getByLabel("Day").fill("2027-08-01");
    await page.getByLabel("Start time").fill("10:00");
    await page.getByLabel("End time").fill("12:00");
    await page.getByLabel("Timezone").fill("Asia/Kolkata");
    await page.getByRole("button", { name: "Add item" }).click();
    await expect(page.getByText("Visit the fort")).toBeVisible();

    // Second, overlapping item on the same day.
    await page.getByRole("link", { name: "Add item" }).click();
    await page.getByLabel("Title").fill("Market walk");
    await page.getByLabel("Day").fill("2027-08-01");
    await page.getByLabel("Start time").fill("11:00");
    await page.getByLabel("End time").fill("13:00");
    await page.getByLabel("Timezone").fill("Asia/Kolkata");
    await page.getByRole("button", { name: "Add item" }).click();

    const fortCard = page.locator("div").filter({ hasText: "Visit the fort" }).last();
    const marketCard = page.locator("div").filter({ hasText: "Market walk" }).last();
    await expect(fortCard.getByText("Overlaps")).toBeVisible();
    await expect(marketCard.getByText("Overlaps")).toBeVisible();

    // Move "Market walk" to Unscheduled.
    await page.getByLabel("Move Market walk to a different day").selectOption("");
    await expect(page.getByRole("heading", { name: "Unscheduled" })).toBeVisible();
    await expect(page.getByText("Market walk")).toBeVisible();
    // No longer sharing a time with the fort visit, so no more overlap.
    await expect(page.getByText("Overlaps")).toHaveCount(0);
  } finally {
    await deleteTripByName(tripName);
  }
});
