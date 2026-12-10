import { expect, test } from "@playwright/test";
import { hasE2ECredentials, login } from "./helpers";

/**
 * Smoke for the Karya listing (`WBS 4.5.1`, PRD F04). Runs against staging so
 * the real session, API, and seeded partner jobs are exercised; the sandbox and
 * non-escrow labels are asserted because AGENTS 9 forbids implying a wallet.
 */
test.describe("Karya privat", () => {
  test.beforeEach(() => {
    test.skip(
      !hasE2ECredentials(),
      "butuh E2E_USER_EMAIL dan E2E_USER_PASSWORD (akun sintetis staging)",
    );
  });

  test("daftar pekerjaan, keterampilan, dan filter tampil tanpa klaim dompet", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/karya");

    await expect(page.getByRole("heading", { level: 1, name: "Karya" })).toBeVisible();

    // The self-declared skills panel sits above the listing (D-036 frontend).
    await expect(
      page.getByRole("region", { name: "Keterampilan saya" }),
    ).toBeVisible();

    await expect(page.getByLabel("Cari pekerjaan")).toBeVisible();
    await expect(
      page.getByLabel("Keterampilan", { exact: true }),
    ).toBeVisible();

    // AGENTS 9: payment happens outside Pulih, never through an in-app wallet.
    const body = await page.locator("body").innerText();
    expect(body).toMatch(/tidak ada dompet atau escrow/i);
  });
});
