import { expect, type Page } from "@playwright/test";

/**
 * Credentials for the authenticated specs. Deliberately read from the
 * environment and never committed (AGENTS 10): the account must be a
 * synthetic staging user, never a real one.
 */
export const E2E_EMAIL = process.env.E2E_USER_EMAIL ?? "";
export const E2E_PASSWORD = process.env.E2E_USER_PASSWORD ?? "";

/** True when a synthetic E2E account is configured. */
export function hasE2ECredentials(): boolean {
  return E2E_EMAIL.length > 0 && E2E_PASSWORD.length > 0;
}

/** Sign in through the real form so the session cookie is set like a user's. */
export async function login(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(E2E_EMAIL);
  await page.getByLabel("Kata sandi").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/**
 * Fails when the document scrolls sideways. Mobile-first is 360px (AGENTS 8.2),
 * so any page wider than its viewport is a real layout bug, not a preference.
 */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    scrollWidth,
    `horizontal overflow: scrollWidth ${scrollWidth} > clientWidth ${clientWidth}`,
  ).toBeLessThanOrEqual(clientWidth + 1);
}
