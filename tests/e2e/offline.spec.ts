import { expect, test } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

test("packaged build reaches the playable grid offline", async ({ page, context }) => {
  await context.setOffline(true);
  const url = pathToFileURL(resolve("dist/index.html")).toString();
  await page.goto(`${url}?cr_lang=english`);
  await expect(page.getByRole("region", {
    name: "Nine choice game board",
  })).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(9);
});
