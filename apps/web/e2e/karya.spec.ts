import { expect, test } from "@playwright/test";
import { hasE2ECredentials, login } from "./helpers";

/**
 * Smoke for the Karya listing (`WBS 4.5.1`, PRD F04). Runs against staging so
 * the real session, API, catalog filters, and payment disclosure are exercised.
 */
test.describe("Karya privat", () => {
  test.beforeEach(() => {
    test.skip(
      !hasE2ECredentials(),
      "butuh E2E_USER_EMAIL dan E2E_USER_PASSWORD (akun sintetis staging)",
    );
  });

  test("daftar pekerjaan menampilkan filter dan cara pembayaran", async ({
    page,
  }) => {
    await login(page);
    await page.goto("/karya");

    await expect(page.getByRole("heading", { level: 1, name: "Karya" })).toBeVisible();

    await expect(
      page.getByRole("region", { name: "Keterampilan saya" }),
    ).toBeVisible();

    await expect(page.getByLabel("Cari pekerjaan")).toBeVisible();
    await expect(
      page.getByLabel("Keterampilan", { exact: true }),
    ).toBeVisible();

    const sort = page.getByRole("combobox", { name: "Urutkan" });
    await expect(sort).toHaveValue("NEWEST");
    await sort.selectOption("DURATION_ASC");
    await expect(sort).toHaveValue("DURATION_ASC");
    await expect(page.getByText(/Mitra membayar langsung di luar Pulih/)).toBeVisible();
  });
});
