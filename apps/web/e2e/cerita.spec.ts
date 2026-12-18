import { expect, test } from "@playwright/test";
import {
  expectNoHorizontalOverflow,
  hasE2ECredentials,
  login,
} from "./helpers";

/**
 * E2E verification for F07 Recovery Circles (`WBS 5.12` / Issue #121).
 *
 * Exercises `/cerita` against staging with a synthetic account:
 * 1. General feed vs circle thread separation, join/leave membership toggle,
 *    and composer gating before vs after joining a circle.
 * 2. Isolated kill switch (`community_write_enabled`) and `PENDING` moderation
 *    flow via route interception without mutating shared staging flags.
 */
test.describe("Ruang Cerita & Recovery Circles (F07)", () => {
  test.beforeEach(() => {
    test.skip(
      !hasE2ECredentials(),
      "butuh E2E_USER_EMAIL dan E2E_USER_PASSWORD (akun sintetis staging)",
    );
  });

  test("memisahkan feed umum dengan thread Lingkar dan menggerbangi composer lewat join/leave", async ({
    page,
  }) => {
    const feedRequests: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (req.method() === "GET" && url.includes("/api/v1/community/posts")) {
        feedRequests.push(url);
      }
    });

    await login(page);
    await page.goto("/cerita");

    await expect(
      page.getByRole("heading", { level: 1, name: "Ruang Cerita" }),
    ).toBeVisible();

    // General Feed requests must stay free of `circleId`.
    await expect
      .poll(() => feedRequests.some((url) => !url.includes("circleId=")))
      .toBe(true);

    const circlesResponsePromise = page.waitForResponse(
      (res) =>
        res.request().method() === "GET" &&
        new URL(res.url()).pathname === "/api/v1/community/circles",
    );
    await page.getByRole("tab", { name: "Lingkar" }).click();
    const circlesRes = await circlesResponsePromise;
    expect(circlesRes.ok()).toBe(true);

    const circlesUrl = new URL(circlesRes.url());
    const apiOrigin = circlesUrl.origin;
    const authHeader = circlesRes.request().headers()["authorization"] ?? "";
    expect(authHeader.startsWith("Bearer ")).toBe(true);

    const circlesJson = (await circlesRes.json()) as {
      data: Array<{ id: string; title: string; joined: boolean }>;
    };
    const targetCircle = circlesJson.data[0];
    expect(targetCircle).toBeTruthy();

    const lingkarPanel = page.getByRole("tabpanel", { name: "Lingkar" });

    // Wait for the circle directory cards to load.
    const firstCircleCard = lingkarPanel.locator("ul > li").first();
    await expect(firstCircleCard).toBeVisible();

    // Open the thread first to verify feed separation (`circleId=<id>` + 2xx response).
    const threadPostsResponsePromise = page.waitForResponse((res) => {
      if (res.request().method() !== "GET") return false;
      const parsed = new URL(res.url());
      return (
        parsed.pathname === "/api/v1/community/posts" &&
        parsed.searchParams.get("circleId") === targetCircle.id
      );
    });
    await firstCircleCard.getByRole("button", { name: "Buka thread" }).click();
    const threadPostsRes = await threadPostsResponsePromise;
    expect(threadPostsRes.ok()).toBe(true);

    await expect(
      lingkarPanel.getByRole("heading", {
        level: 3,
        name: `Thread ${targetCircle.title}`,
      }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Ensure we test both before-join (read-only notice) and after-join (composer unlocked).
    const initiallyJoined = targetCircle.joined;
    let needsCleanup = false;

    try {
      if (initiallyJoined) {
        // Mark cleanup before the first mutation attempt so even an aborted
        // network response triggers authoritative state restoration.
        needsCleanup = true;
        const leaveResponsePromise = page.waitForResponse(
          (res) =>
            res.request().method() === "DELETE" &&
            new URL(res.url()).pathname ===
              `/api/v1/community/circles/${targetCircle.id}/join`,
        );
        await firstCircleCard.getByRole("button", { name: "Keluar" }).click();
        const leaveResponse = await leaveResponsePromise;
        expect(leaveResponse.ok()).toBe(true);
        await expect(
          firstCircleCard.getByRole("button", { name: "Gabung lingkaran" }),
        ).toBeVisible();
        // Re-open the thread after leaving because leaving clears the selection.
        await firstCircleCard.getByRole("button", { name: "Buka thread" }).click();
      }

      await expect(
        lingkarPanel.getByText(/Gabung lingkaran dulu untuk ikut menulis/i),
      ).toBeVisible();
      await expect(
        lingkarPanel.getByRole("button", { name: "Kirim untuk ditinjau" }),
      ).toHaveCount(0);

      // Join the circle and confirm composer unlocks inside the thread.
      needsCleanup = true;
      const joinResponsePromise = page.waitForResponse(
        (res) =>
          res.request().method() === "POST" &&
          new URL(res.url()).pathname ===
            `/api/v1/community/circles/${targetCircle.id}/join`,
      );
      await firstCircleCard
        .getByRole("button", { name: "Gabung lingkaran" })
        .click();
      const joinResponse = await joinResponsePromise;
      expect(joinResponse.ok()).toBe(true);

      await expect(firstCircleCard.getByText("Diikuti")).toBeVisible();
      await expect(
        lingkarPanel.getByRole("button", { name: "Kirim untuk ditinjau" }),
      ).toBeVisible();
    } finally {
      // Restore initial circle membership via authenticated staging API even
      // if an assertion failed mid-test; fail loudly if restore itself fails.
      if (needsCleanup) {
        const joinEndpoint = `${apiOrigin}/api/v1/community/circles/${targetCircle.id}/join`;
        const headers = { Authorization: authHeader };
        const restoreRes = initiallyJoined
          ? await page.request.post(joinEndpoint, { headers })
          : await page.request.delete(joinEndpoint, { headers });
        expect(
          restoreRes.ok(),
          `cleanup membership failed with HTTP ${restoreRes.status()}`,
        ).toBe(true);
        const restoreJson = (await restoreRes.json()) as {
          data?: { joined?: boolean };
        };
        expect(restoreJson.data?.joined).toBe(initiallyJoined);
      }
    }
  });

  test("mengunci composer saat kill switch nonaktif dan mengirim kiriman Lingkar ke antrean moderasi secara terisolasi", async ({
    page,
  }) => {
    let writeEnabled = false;
    let submittedPayload: Record<string, unknown> | null = null;
    let createdPost: Record<string, unknown> | null = null;
    const circleId = "f0700001-0000-4000-8000-000000000001";

    await login(page);

    await page.route("**/api/v1/community/status", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: { writeEnabled, suspendedUntil: null },
        }),
      });
    });

    await page.route("**/api/v1/community/circles", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: [
            {
              id: circleId,
              slug: "pemulihan",
              title: "Lingkar Pemulihan",
              description: "Berbagi langkah pemulihan harian.",
              rules: "Saling menghormati tanpa tautan promosi.",
              memberCount: 3,
              joined: true,
            },
          ],
        }),
      });
    });

    await page.route("**/api/v1/community/posts**", async (route) => {
      const req = route.request();
      const url = req.url();
      if (url.includes("/community/posts/mine")) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            data: createdPost ? [createdPost] : [],
            meta: {},
          }),
        });
        return;
      }
      if (req.method() === "POST") {
        submittedPayload = req.postDataJSON() as Record<string, unknown>;
        createdPost = {
          id: "f0700002-0000-4000-8000-000000000002",
          authorId: "e2e-synthetic-user",
          authorUsername: "ujipulih",
          isOwner: true,
          category: submittedPayload.category,
          body: submittedPayload.body,
          status: "PENDING",
          supportCount: 0,
          commentCount: 0,
          supportedByMe: false,
          bookmarkedByMe: false,
          circle: { id: circleId, slug: "pemulihan", title: "Lingkar Pemulihan" },
          createdAt: "2026-12-10T04:00:00.000Z",
          updatedAt: "2026-12-10T04:00:00.000Z",
        };
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({ data: createdPost }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: [], meta: {} }),
      });
    });

    // 1. Kill switch OFF: composer is locked with read-only copy.
    await page.goto("/cerita");
    await page.getByRole("tab", { name: "Lingkar" }).click();
    const lingkarPanel = page.getByRole("tabpanel", { name: "Lingkar" });
    await lingkarPanel.getByRole("button", { name: "Buka thread" }).click();

    await expect(
      lingkarPanel.getByText(/Ruang Cerita sedang dalam mode baca-saja/i),
    ).toBeVisible();
    await expect(
      lingkarPanel.getByLabel("Isi kiriman"),
    ).toBeDisabled();
    await expect(
      lingkarPanel.getByRole("button", { name: "Kirim untuk ditinjau" }),
    ).toBeDisabled();

    // 2. Kill switch ON (isolated context): new post routes to moderation queue (PENDING).
    writeEnabled = true;
    await page.reload();
    await page.getByRole("tab", { name: "Lingkar" }).click();
    await lingkarPanel.getByRole("button", { name: "Buka thread" }).click();

    const syntheticText = "Catatan sintetis E2E untuk menguji antrean moderasi lingkaran.";
    await lingkarPanel.getByLabel("Isi kiriman").fill(syntheticText);
    await lingkarPanel
      .getByRole("button", { name: "Kirim untuk ditinjau" })
      .click();

    await expect
      .poll(() => submittedPayload?.circleId)
      .toBe(circleId);

    // Moves to Kiriman Saya with PENDING status (never published straight into thread).
    await expect(
      page.getByText(/Kiriman terkirim ke antrean moderasi lingkaran/i),
    ).toBeVisible();
    const minePanel = page.getByRole("tabpanel", { name: "Kiriman Saya" });
    await expect(minePanel.getByText(syntheticText)).toBeVisible();
    await expect(
      minePanel.getByText("Menunggu tinjauan", { exact: true }),
    ).toBeVisible();

    // Verify the pending post is NOT published straight into the Lingkar thread.
    await page.getByRole("tab", { name: "Lingkar" }).click();
    await expect(lingkarPanel.getByText(syntheticText)).toHaveCount(0);
  });
});
