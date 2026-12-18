import { expect, test } from "@playwright/test";
import { hasE2ECredentials, login } from "./helpers";

const PROTECTED_ROUTES = [
  "/dashboard",
  "/keuangan",
  "/check-in",
  "/admin",
  "/admin/moderasi",
  "/moderation",
];

for (const route of PROTECTED_ROUTES) {
  test(`anonim diarahkan ke login dari ${route}`, async ({ page }) => {
    await page.goto(route);

    await expect(page).toHaveURL(/\/login\?/);
    const url = new URL(page.url());
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("sesi")).toBe("kedaluwarsa");
    // The `lanjut` target stays a same-origin path (middleware.ts).
    expect(url.searchParams.get("lanjut")?.startsWith(route)).toBe(true);
  });
}

test.describe("sesi terautentikasi", () => {
  test.beforeEach(() => {
    test.skip(
      !hasE2ECredentials(),
      "butuh E2E_USER_EMAIL dan E2E_USER_PASSWORD (akun sintetis staging)",
    );
  });

  test("login membuka dashboard dan logout menutup sesi", async ({ page }) => {
    await login(page);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", {
        name: /Selamat (pagi|siang|sore|malam|datang)/i,
      }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Keluar" }).first().click();
    await expect(page).not.toHaveURL(/\/dashboard/);

    // The session is really gone: the protected route redirects again.
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?/);
  });

  test("user biasa ditolak dari area admin dan moderasi", async ({ page }) => {
    await login(page);

    for (const route of ["/admin", "/admin/moderasi", "/moderation"]) {
      await page.goto(route);
      if (route === "/moderation") {
        await expect(page).toHaveURL(/\/admin\/moderasi$/);
      }
      await expect(
        page.getByText("Akses terbatas"),
        `${route} harus menolak user biasa`,
      ).toBeVisible();
    }
  });
});