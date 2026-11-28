import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deletePlaceByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  const { error } = await admin.from("places").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test place "${name}": ${error.message}`);
}

test("create, edit and delete a place end to end", async ({ page }) => {
  const placeName = `E2E Place ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/explore/places/new");
    await page.getByLabel("Name").fill(placeName);
    await page.getByLabel("Category").selectOption("sightseeing");
    await page.getByLabel("Latitude").fill("34.1526");
    await page.getByLabel("Longitude").fill("77.5771");
    await page.getByRole("button", { name: "Save place" }).click();

    await expect(page.getByRole("heading", { name: placeName })).toBeVisible();
    await expect(page.getByText("Sightseeing")).toBeVisible();

    await page.goto("/explore");
    await expect(page.getByRole("link", { name: new RegExp(placeName) })).toBeVisible();

    // Edit.
    await page.getByRole("link", { name: new RegExp(placeName) }).click();
    await page.getByRole("link", { name: "Edit" }).click();
    await page.getByLabel("City").fill("Leh");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Leh", { exact: false })).toBeVisible();

    // Delete.
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page).toHaveURL(/\/explore$/);
    await expect(page.getByRole("link", { name: new RegExp(placeName) })).toHaveCount(0);
  } finally {
    await deletePlaceByName(placeName);
  }
});

test("creating a place with an out-of-range latitude is rejected client-side", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/explore/places/new");
  await page.getByLabel("Name").fill("Invalid coordinates place");
  await page.getByLabel("Latitude").fill("200");
  await page.getByRole("button", { name: "Save place" }).click();

  await expect(page.getByText("Latitude must be between -90 and 90.")).toBeVisible();
  await expect(page).toHaveURL(/\/explore\/places\/new$/);
});
