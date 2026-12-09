import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, hasE2ECredentials, login } from "./helpers";

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 768, height: 900 },
  { width: 1440, height: 900 },
];

const PUBLIC_ROUTES = [
  "/",
  "/bantuan",
  "/jeda",
  "/skrining",
  "/edukasi",
  "/lapor",
  "/lapor/status",
  "/login",
  "/register",
];

for (const viewport of VIEWPORTS) {
  test.describe(`lebar ${viewport.width}px`, () => {
    for (const route of PUBLIC_ROUTES) {
      test(`${route} tidak meluber horizontal`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto(route);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectNoHorizontalOverflow(page);
      });
    }

    test("/keuangan tidak meluber horizontal", async ({ page }) => {
      test.skip(
        !hasE2ECredentials(),
        "butuh E2E_USER_EMAIL dan E2E_USER_PASSWORD (akun sintetis staging)",
      );

      await page.setViewportSize(viewport);
      await login(page);
      await page.goto("/keuangan");
      await expect(
        page.getByRole("heading", { name: /Keuangan/ }),
      ).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  });
}
