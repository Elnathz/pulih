import { expect, test } from "@playwright/test";
import { hasE2ECredentials, login } from "./helpers";

test.describe("Keuangan privat", () => {
  test.beforeEach(() => {
    test.skip(
      !hasE2ECredentials(),
      "butuh E2E_USER_EMAIL dan E2E_USER_PASSWORD (akun sintetis staging)",
    );
  });

  test("tab Catatan, Utang, dan Tujuan dapat dibuka", async ({ page }) => {
    await login(page);
    await page.goto("/keuangan");

    await expect(
      page.getByRole("heading", { name: /Keuangan/ }),
    ).toBeVisible();

    for (const label of ["Catatan", "Utang", "Tujuan"]) {
      const tab = page.getByRole("tab", { name: label });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
    }

    // AGENTS 9: the ledger is a private notebook, never a wallet or bank view.
    const body = await page.locator("body").innerText();
    expect(body).toMatch(/bukan saldo bank|dompet digital/i);
  });
});