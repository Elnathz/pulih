import { expect, test } from "@playwright/test";

test("dropdown laporan memakai tema Pulih dan mendukung keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/lapor");

  const category = page.getByRole("combobox", { name: "Jenis" });
  await expect(category).toHaveCSS("appearance", "base-select");
  await expect(category).toHaveValue("SITE_URL");

  await category.press("Space");
  await expect(page.locator("select:open")).toHaveCount(1);
  const selected = category.getByRole("option", { selected: true });
  await expect(selected).toHaveText("Situs atau tautan");
  await expect(selected).toHaveCSS("background-color", "rgb(233, 241, 236)");

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(category).toHaveValue("SOCIAL_ACCOUNT");
  await expect(category).toBeFocused();

  await category.press("Space");
  await page.keyboard.press("Escape");
  await expect(page.locator("select:open")).toHaveCount(0);
  await expect(category).toHaveValue("SOCIAL_ACCOUNT");
  await expect(category).toBeFocused();
});
