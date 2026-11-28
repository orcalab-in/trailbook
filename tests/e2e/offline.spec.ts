import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("toggling a checklist item offline queues it, then syncs once back online", async ({
  page,
}) => {
  const tripName = `E2E Offline Checklist Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open checklist" }).click();
    await page
      .getByLabel("Apply a template")
      .selectOption({ label: "International trip" });
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText(/\d+ of \d+ done/)).toBeVisible();

    // Let the apply-template revalidation (and the service worker's own
    // install) fully settle before cutting the network — otherwise
    // setOffline can abort an in-flight request mid-navigation.
    await page.waitForLoadState("networkidle");

    await page.context().setOffline(true);
    await expect(
      page.getByRole("button", { name: "Offline — sync status" }),
    ).toBeVisible();

    const toggle = page.getByRole("button", { name: /^Mark .+ as done$/ }).first();
    await toggle.click();

    await expect(page.getByText("Pending sync")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Mark .+ as not done$/ })).toHaveCount(
      1,
    );
    await expect(
      page.getByRole("button", { name: "Offline — sync status" }),
    ).toContainText("1");

    await page.context().setOffline(false);

    // Reconnecting triggers an automatic sync; the pending badge clears
    // once it succeeds.
    await expect(page.getByRole("button", { name: /sync status/ })).not.toContainText(
      "1",
      {
        timeout: 10_000,
      },
    );
    await expect(page.getByText("Pending sync")).toHaveCount(0);

    // A fresh load confirms the toggle really reached the server, not
    // just the optimistic UI.
    await page.reload();
    await expect(page.getByText(/1 of \d+ done/)).toBeVisible();
  } finally {
    await deleteTripByName(tripName);
  }
});

test("adding an expense offline saves it on the device and syncs once back online", async ({
  page,
}) => {
  const tripName = `E2E Offline Expense Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByLabel("Budget").fill("500");
    await page.getByLabel("Currency").fill("USD");
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open budget" }).click();
    await page.getByRole("link", { name: "Add expense" }).click();
    await expect(page.getByRole("heading", { name: "Add expense" })).toBeVisible();

    await page.waitForLoadState("networkidle");
    await page.context().setOffline(true);

    await page.getByLabel("Title").fill("Street snacks");
    await page.getByLabel("Amount", { exact: true }).fill("12");
    await page.getByLabel("Currency", { exact: true }).fill("USD");
    await expect(page.getByRole("button", { name: "Save offline" })).toBeVisible();
    await page.getByRole("button", { name: "Save offline" }).click();

    await expect(page.getByText("Saved on this device")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Offline — sync status/ }),
    ).toContainText("1");

    await page.context().setOffline(false);
    await expect(page.getByRole("button", { name: /sync status/ })).not.toContainText(
      "1",
      {
        timeout: 10_000,
      },
    );

    await page.getByRole("link", { name: "Back to budget" }).click();
    await expect(page.getByText("Street snacks")).toBeVisible();
  } finally {
    await deleteTripByName(tripName);
  }
});

test("the itinerary stays readable offline once it's been opened online, labeled as cached", async ({
  page,
}) => {
  const tripName = `E2E Offline Itinerary Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open itinerary" }).click();
    await page.getByRole("link", { name: "Add item" }).click();
    await page.getByLabel("Title").fill("Visit the old town");
    await page.getByLabel("Day").fill("2027-08-01");
    await page.getByLabel("Start time").fill("10:00");
    await page.getByLabel("Timezone").fill("Asia/Kolkata");
    await page.getByRole("button", { name: "Add item" }).click();
    await expect(page.getByText("Visit the old town")).toBeVisible();

    // Leave and come back via a client-side navigation (not a reload)
    // so `clientLoader` actually runs and populates the view cache —
    // see app/lib/offline/view-cache.ts.
    await page.getByRole("link", { name: tripName }).click();
    await page.getByRole("link", { name: "Open itinerary" }).click();
    await expect(page.getByText("Visit the old town")).toBeVisible();
    await page.waitForLoadState("networkidle");

    await page.context().setOffline(true);

    // Wait for each navigation's clientLoader to fully settle before
    // starting the next one — starting a second navigation while the
    // first's failed-fetch-then-cache-fallback is still in flight can
    // abort it mid-flight instead of letting it fall back cleanly.
    await page.getByRole("link", { name: tripName }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();
    await page.getByRole("link", { name: "Open itinerary" }).click();

    await expect(page.getByText(/you're offline — showing data saved at/i)).toBeVisible();
    await expect(page.getByText("Visit the old town")).toBeVisible();

    await page.context().setOffline(false);
  } finally {
    await deleteTripByName(tripName);
  }
});
