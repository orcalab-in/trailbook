import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  // Cascades to checklist_items via its trip_id foreign key.
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("apply a checklist template, toggle a task done, then add, edit and delete a custom task", async ({
  page,
}) => {
  const tripName = `E2E Checklist Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open checklist" }).click();
    await expect(
      page.getByRole("heading", { name: "Checklist", exact: true }),
    ).toBeVisible();

    // Applying a template inserts a real, non-empty set of grouped tasks.
    await page
      .getByLabel("Apply a template")
      .selectOption({ label: "International trip" });
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText(/\d+ of \d+ done/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Documents" })).toBeVisible();

    // Toggling a task to done updates the per-group and overall counts.
    await page
      .getByRole("button", { name: /^Mark .+ as done$/ })
      .first()
      .click();
    await expect(page.getByText(/1 of \d+ done/)).toBeVisible();

    // Add a custom task, then edit it, then delete it.
    await page.getByRole("link", { name: "Add task" }).click();
    await page.getByLabel("Task").fill("Buy a universal power adapter");
    await page.getByLabel("Group").selectOption("activity_preparation");
    await page.getByRole("button", { name: "Add task" }).click();
    await expect(page.getByText("Buy a universal power adapter")).toBeVisible();

    await page.getByRole("link", { name: "Edit Buy a universal power adapter" }).click();
    await page.getByLabel("Task").fill("Buy a universal travel adapter");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Buy a universal travel adapter")).toBeVisible();

    page.once("dialog", (dialog) => void dialog.accept());
    await page
      .getByRole("button", { name: "Delete Buy a universal travel adapter" })
      .click();
    await expect(page.getByText("Buy a universal travel adapter")).toHaveCount(0);
  } finally {
    await deleteTripByName(tripName);
  }
});
