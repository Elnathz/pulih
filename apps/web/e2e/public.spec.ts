import { expect, test } from "@playwright/test";

test.describe("beranda publik", () => {
  test("menampilkan identitas produk dan Jeda dalam satu klik", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "bukan taruhan",
    );

    // AGENTS 9: Jeda reachable from the homepage in at most two actions.
    await page.getByRole("link", { name: "Butuh Jeda sekarang" }).click();
    await expect(page).toHaveURL(/\/jeda$/);
    await expect(
      page.getByRole("heading", { name: "Jeda dulu" }),
    ).toBeVisible();
  });

  test("/bantuan memakai rujukan resmi tanpa klaim berlebih", async ({ page }) => {
    await page.goto("/bantuan");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Bantuan resmi dan rujukan tepercaya",
    );
    await expect(
      page.getByText("Layanan informasi dan dukungan kesehatan jiwa resmi"),
    ).toBeVisible();

    // No unverified availability or superiority claims (D-025, AGENTS 17).
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/24\s*\/\s*7|24 jam|pertama di dunia/i);

    // Every outbound referral opens safely.
    const external = page.locator('a[target="_blank"]');
    const count = await external.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const rel = (await external.nth(index).getAttribute("rel")) ?? "";
      expect(rel).toContain("noopener");
      expect(rel).toContain("noreferrer");
    }
  });

  test("kalkulator lengkap tetap bisa dibuka dari beranda dengan reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    await expect(page.getByRole("img", { name: /tampilan aplikasi pulih di ponsel/i })).toBeVisible();
    await page.getByRole("link", { name: "Buka kalkulator lengkap" }).click();
    await expect(page).toHaveURL(/\/kalkulator$/);
    await expect(page.getByRole("heading", { name: "Hitung estimasi pengeluaran" })).toBeVisible();
  });

  test("/register menawarkan akses tanpa akun untuk pengunjung bawah 18 tahun", async ({
    page,
  }) => {
    await page.goto("/register");

    // No account needed: each entry point stays reachable from the signup screen.
    for (const name of [
      "Edukasi Kenali Judol",
      "Jeda",
      "Refleksi anonim",
      "Bantuan resmi",
    ]) {
      await expect(
        page.getByRole("link", { name, exact: true }),
      ).toBeVisible();
    }

    await expect(page.getByText("Belum berusia 18 tahun?")).toBeVisible();
  });

  test("/login dan /register menawarkan masuk dengan Google tanpa mengganti form email", async ({
    page,
  }) => {
    for (const route of ["/login", "/register"]) {
      await page.goto(route);

      // Optional Google sign-in sits beside the form, not instead of it.
      const googleButton = page.getByRole("button", {
        name: "Lanjutkan dengan Google",
      });
      await expect(googleButton).toBeVisible();
      // The Google "G" is decoration; the accessible name stays the label.
      await expect(googleButton.locator('svg[aria-hidden="true"]')).toBeVisible();
      await expect(page.getByLabel("Email")).toBeVisible();
      await expect(page.getByLabel("Kata sandi", { exact: true })).toBeVisible();
    }
  });

  test("/login menjelaskan pembatalan masuk Google alih-alih tautan email kedaluwarsa", async ({
    page,
  }) => {
    await page.goto("/login?masuk=batal");

    // A cancelled Google hop must not read as an expired verification link.
    await expect(
      page.getByText("Masuk dengan Google dibatalkan"),
    ).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/tautan verifikasi/i);

    await page.goto("/login?masuk=gagal");
    await expect(page.getByText("Masuk dengan Google gagal")).toBeVisible();
  });
});
