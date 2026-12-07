import { expect, test } from "@playwright/test";

/**
 * AGENTS 9 + TDD 11 (T06/T09): the anonymous reflection runs entirely in the
 * browser. Answers must never leave the page, so this spec records every
 * mutating request the page makes and asserts none of them carries an answer.
 */
test("refleksi anonim tuntas tanpa mengirim jawaban ke jaringan", async ({
  page,
}) => {
  const mutating: string[] = [];
  page.on("request", (request) => {
    if (["POST", "PUT", "PATCH"].includes(request.method())) {
      mutating.push(
        `${request.method()} ${request.url()} ${request.postData() ?? ""}`,
      );
    }
  });

  await page.goto("/skrining");
  await page.getByRole("button", { name: "Mulai refleksi anonim" }).click();

  for (let step = 0; step < 12; step += 1) {
    if (await page.getByText("Ringkasan refleksi anonim").isVisible()) break;
    await page.locator("fieldset button[aria-pressed]").first().click();
    await page
      .getByRole("button", { name: /^(Lanjut|Lihat ringkasan refleksi)$/ })
      .click();
  }

  await expect(page.getByText("Ringkasan refleksi anonim")).toBeVisible();
  await expect(page.getByText("Tanpa skor klinis")).toBeVisible();

  expect(
    mutating.filter((entry) => /\/screening/i.test(entry)),
    "skrining tidak boleh mengirim jawaban ke API",
  ).toEqual([]);
  expect(
    mutating.filter((entry) => /urge_pattern|"rare"|"situational"/.test(entry)),
    "jawaban refleksi tidak boleh muncul di body request",
  ).toEqual([]);
});