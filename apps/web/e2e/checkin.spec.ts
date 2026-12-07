import { expect, test } from "@playwright/test";
import { hasE2ECredentials, login } from "./helpers";

test.describe("Nyala check-in harian", () => {
  test.beforeEach(() => {
    test.skip(
      !hasE2ECredentials(),
      "butuh E2E_USER_EMAIL dan E2E_USER_PASSWORD (akun sintetis staging)",
    );
  });

  test("form check-in tampil dengan dua streak terpisah", async ({ page }) => {
    await login(page);
    await page.goto("/check-in");

    await expect(
      page.getByRole("heading", { name: /Check-in Harian/ }),
    ).toBeVisible();

    // AGENTS 9: reported-free and check-in streaks are separate, and today's
    // status must be explicit before saving.
    await expect(page.getByText("Status kondisi hari ini")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Tidak berjudi/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Simpan (check-in|koreksi)/ }),
    ).toBeVisible();
  });
});
