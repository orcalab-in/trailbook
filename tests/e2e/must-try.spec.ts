import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

import { signIn } from "./helpers";

function adminClient() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
}

async function deleteMustTryByName(name: string) {
  const { error } = await adminClient().from("must_try_items").delete().eq("name", name);
  if (error)
    throw new Error(`Failed to clean up must-try item "${name}": ${error.message}`);
}

async function deletePlaceByName(name: string) {
  const { error } = await adminClient().from("places").delete().eq("name", name);
  if (error) throw new Error(`Failed to clean up place "${name}": ${error.message}`);
}

test("create a must-try item and convert it into a place without re-entering data", async ({
  page,
}) => {
  const name = `E2E Must-try ${Date.now()}`;

  try {
    await signIn(page);

    await page.goto("/explore/must-try/new");
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Type").selectOption("food_drink");
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page).toHaveURL(/\/explore\/must-try$/);
    await expect(page.getByText(name)).toBeVisible();

    await page.getByRole("button", { name: `Save ${name} as a place` }).click();

    // Converting creates a linked place and the action disappears —
    // confirms the item now has a place_id without re-entering data.
    await expect(
      page.getByRole("button", { name: `Save ${name} as a place` }),
    ).toHaveCount(0);

    await page.goto("/explore");
    await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();
  } finally {
    await deleteMustTryByName(name);
    await deletePlaceByName(name);
  }
});
