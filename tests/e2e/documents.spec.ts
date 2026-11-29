import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

async function deleteTripByName(name: string) {
  const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  const { error } = await admin.from("trips").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up test trip "${name}": ${error.message}`);
}

test("upload a standalone trip document, then delete it", async ({ page }) => {
  const tripName = `E2E Documents Trip ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/trips/new");
    await page.getByLabel("Trip name").fill(tripName);
    await page.getByRole("button", { name: "Create trip" }).click();
    await expect(page.getByRole("heading", { name: tripName })).toBeVisible();

    await page.getByRole("link", { name: "Open documents" }).click();
    await expect(page.getByText("No documents yet")).toBeVisible();

    await page.getByRole("button", { name: "Upload document" }).click();
    await page.locator('input[type="file"]').setInputFiles({
      name: "passport.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4 e2e test fixture"),
    });
    await expect(page.getByLabel("Title")).toHaveValue("passport");
    await page.getByLabel("Category").selectOption({ label: "Passport" });
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page.getByRole("button", { name: "Delete passport" })).toBeVisible();
    await expect(page.getByText("No documents yet")).toHaveCount(0);

    page.once("dialog", (dialog) => void dialog.accept());
    await page.getByRole("button", { name: "Delete passport" }).click();
    await expect(page.getByText("No documents yet")).toBeVisible();
  } finally {
    await deleteTripByName(tripName);
  }
});
