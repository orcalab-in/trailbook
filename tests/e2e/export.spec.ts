import { readFile } from "node:fs/promises";

import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("exporting a trip downloads its JSON data and CSV expenses, and the full backup includes it", async ({
  page,
}) => {
  const tripName = `E2E Export Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.goto("/more/export");
    const tripCard = page.getByText(tripName).locator("..");
    await expect(tripCard.getByRole("link", { name: "JSON" })).toBeVisible();

    const [jsonDownload] = await Promise.all([
      page.waitForEvent("download"),
      tripCard.getByRole("link", { name: "JSON" }).click(),
    ]);
    expect(jsonDownload.suggestedFilename()).toMatch(/-export\.json$/);
    const jsonContent = JSON.parse(await readFile(await jsonDownload.path(), "utf-8"));
    expect(jsonContent.trip.name).toBe(tripName);
    expect(jsonContent.itinerary).toEqual([]);

    const [csvDownload] = await Promise.all([
      page.waitForEvent("download"),
      tripCard.getByRole("link", { name: "Expenses CSV" }).click(),
    ]);
    expect(csvDownload.suggestedFilename()).toMatch(/-expenses\.csv$/);

    await tripCard.getByRole("link", { name: "Files" }).click();
    await expect(page.getByText("No files attached")).toBeVisible();
    await page.goBack();

    const [backupDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: "Export everything" }).click(),
    ]);
    expect(backupDownload.suggestedFilename()).toBe("trailbook-backup.json");
    const backupContent = JSON.parse(
      await readFile(await backupDownload.path(), "utf-8"),
    );
    expect(
      backupContent.trips.some(
        (t: { trip: { name: string } }) => t.trip.name === tripName,
      ),
    ).toBe(true);
  } finally {
    await deleteTripByName(tripName);
  }
});
