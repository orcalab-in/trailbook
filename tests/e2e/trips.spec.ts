import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { E2E_USER } from "./global-setup";

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/auth/sign-in");
  await page.getByLabel("Email").fill(E2E_USER.email);
  await page.getByLabel("Password").fill(E2E_USER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome to Trailbook" })).toBeVisible();
}

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  await admin.from("trips").delete().eq("name", name);
}

test("create, edit, archive and restore a trip end to end", async ({ page }) => {
  const tripName = `E2E Trip ${Date.now()}`;

  try {
    await signIn(page);

    // Create — minimal fields only, matching "don't force a destination".
    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();
    await expect(page.getByText("Idea")).toBeVisible();

    // It should show up in the default (active) list.
    await page.goto("/trips");
    await expect(page.getByRole("link", { name: new RegExp(tripName) })).toBeVisible();

    // Edit — add a destination, dates and a budget.
    await page.getByRole("link", { name: new RegExp(tripName) }).click();
    await page.getByRole("link", { name: "Edit" }).click();
    await page.getByRole("button", { name: "Add destination" }).click();
    await page.getByLabel("Destination 1 name").fill("Leh");
    await page.getByLabel("Destination 1 city").fill("Leh");
    await page.getByLabel("Start date").fill("2027-07-01");
    await page.getByLabel("End date").fill("2027-07-10");
    await page.getByLabel("Budget").fill("1500");
    await page.getByLabel("Currency").fill("usd");
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();
    await expect(page.getByText("Leh", { exact: false })).toBeVisible();
    await expect(page.getByText("USD 1,500", { exact: false })).toBeVisible();

    // Archive.
    await page.getByRole("button", { name: "Archive" }).click();
    await expect(page.getByText("Archived", { exact: true })).toBeVisible();

    await page.goto("/trips?filter=active");
    await expect(page.getByRole("link", { name: new RegExp(tripName) })).toHaveCount(0);
    await page.goto("/trips?filter=archived");
    await expect(page.getByRole("link", { name: new RegExp(tripName) })).toBeVisible();

    // Restore.
    await page.getByRole("link", { name: new RegExp(tripName) }).click();
    await page.getByRole("button", { name: "Restore" }).click();
    await expect(page.getByRole("button", { name: "Archive" })).toBeVisible();
    await expect(page.getByText("Archived", { exact: true })).toHaveCount(0);

    await page.goto("/trips?filter=active");
    await expect(page.getByRole("link", { name: new RegExp(tripName) })).toBeVisible();
  } finally {
    await deleteTripByName(tripName);
  }
});

test("creating a trip with an end date before the start date is rejected client-side", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/trips/new");
  await page.getByLabel("Trip name").fill("Invalid dates trip");
  await page.getByLabel("Start date").fill("2027-07-10");
  await page.getByLabel("End date").fill("2027-07-01");
  await page.getByRole("button", { name: "Create trip" }).click();

  await expect(page.getByText("End date cannot be before start date.")).toBeVisible();
  await expect(page).toHaveURL(/\/trips\/new$/);
});
