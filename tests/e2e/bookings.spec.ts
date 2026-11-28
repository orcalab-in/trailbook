import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  // Cascades to bookings and documents via their trip_id foreign keys.
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("add bookings in chronological order, attach and remove a document, then delete a booking", async ({
  page,
}) => {
  const tripName = `E2E Bookings Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open bookings" }).click();
    await expect(
      page.getByRole("heading", { name: "Bookings", exact: true }),
    ).toBeVisible();

    // A dated booking...
    await page.getByRole("link", { name: "Add booking" }).click();
    await page.getByLabel("Title").fill("Return flight");
    await page.getByLabel("Category").selectOption("flight");
    await page.getByLabel("Status", { exact: true }).selectOption("confirmed");
    await page.getByLabel("Start date").fill("2027-06-10");
    await page.getByLabel("Start time").fill("10:00");
    await page.getByLabel("Timezone").fill("UTC");
    await page.getByLabel("Cost").fill("250");
    await page.getByLabel("Currency").fill("USD");
    await page.getByRole("button", { name: "Add booking" }).click();
    await expect(
      page.getByRole("heading", { name: "Bookings", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Return flight")).toBeVisible();

    // ...and an undated one — the timeline should keep dated bookings
    // first and sort undated ones to the end, not interleave them. Its
    // title deliberately avoids the word "Hotel" so it doesn't also
    // match the category badge's own text.
    await page.getByRole("link", { name: "Add booking" }).click();
    await page.getByLabel("Title").fill("Seaside stay");
    await page.getByLabel("Category").selectOption("hotel");
    await page.getByRole("button", { name: "Add booking" }).click();
    await expect(page.getByText("Seaside stay")).toBeVisible();

    const bodyText = await page.locator("body").innerText();
    expect(bodyText.indexOf("Return flight")).toBeLessThan(
      bodyText.indexOf("Seaside stay"),
    );

    // Attach a document to the flight booking, then remove it.
    await page.getByRole("link", { name: "Return flight", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Return flight" })).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles({
      name: "boarding-pass.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await page.getByLabel("Title").fill("Boarding pass");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Boarding pass")).toBeVisible();
    await expect(page.getByRole("button", { name: "View Boarding pass" })).toBeVisible();

    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Delete Boarding pass" }).click();
    await expect(page.getByText("Boarding pass")).toHaveCount(0);

    // Delete the booking itself and confirm it's gone from the list.
    await page.getByRole("link", { name: "Bookings" }).click();
    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Delete Return flight" }).click();
    await expect(page.getByText("Return flight")).toHaveCount(0);
  } finally {
    await deleteTripByName(tripName);
  }
});
