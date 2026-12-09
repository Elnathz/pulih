import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import type { KaryaSkill, UserSkill } from "./constants";
import { KaryaSkillsPanel } from "./karya-skills-panel";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const CATALOG: KaryaSkill[] = [
  { id: "s1", code: "WRITING", name: "Menulis" },
  { id: "s2", code: "DATA_ENTRY", name: "Input data" },
];

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  setSupabaseDouble(makeAuthDouble());
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  setSupabaseDouble(null);
});

describe("KaryaSkillsPanel", () => {
  it("shows non-punitive principle, updates self-declared skill, deletes on clear, and locks verified skill", async () => {
    const putCalls: Array<{ url: string; body: unknown }> = [];
    const deleteCalls: string[] = [];
    let mySkills: UserSkill[] = [
      {
        skillId: "s2",
        skillCode: "DATA_ENTRY",
        skillName: "Input data",
        level: 3,
        source: "VERIFIED_WORK",
        verifiedAt: "2026-12-08T04:00:00.000Z",
        updatedAt: "2026-12-08T04:00:00.000Z",
      },
    ];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? "GET";
        if (url.includes("/karya/my-skills/WRITING") && method === "PUT") {
          const body = JSON.parse(String(init?.body)) as { level: number };
          putCalls.push({ url, body });
          const next: UserSkill = {
            skillId: "s1",
            skillCode: "WRITING",
            skillName: "Menulis",
            level: body.level,
            source: "SELF_DECLARED",
            verifiedAt: null,
            updatedAt: "2026-12-09T04:00:00.000Z",
          };
          mySkills = [...mySkills.filter((s) => s.skillCode !== "WRITING"), next];
          return jsonResponse({ data: next });
        }
        if (url.includes("/karya/my-skills/WRITING") && method === "DELETE") {
          deleteCalls.push(url);
          mySkills = mySkills.filter((s) => s.skillCode !== "WRITING");
          return jsonResponse({ data: { deleted: true, skillCode: "WRITING" } });
        }
        if (url.includes("/karya/my-skills")) {
          return jsonResponse({ data: mySkills });
        }
        throw new Error(`Unexpected request: ${method} ${url}`);
      }),
    );

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");

    render(
      <QueryClientProvider client={client}>
        <KaryaSkillsPanel userId="u1" skills={CATALOG} />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByText(/1 dari 2 keterampilan terisi/i),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Atur keterampilan/i }),
    );

    expect(
      await screen.findByText(
        /Kekambuhan tidak pernah menurunkan level atau mencabut akses Karya/i,
      ),
    ).toBeTruthy();

    const verifiedSelect = screen.getByLabelText(
      /Level Input data/i,
    ) as HTMLSelectElement;
    expect(verifiedSelect.disabled).toBe(true);
    expect(screen.getByText(/Terverifikasi dari Karya/i)).toBeTruthy();

    const writingSelect = screen.getByLabelText(
      /Level Menulis/i,
    ) as HTMLSelectElement;
    fireEvent.change(writingSelect, { target: { value: "2" } });

    await waitFor(() => expect(putCalls).toHaveLength(1));
    expect(putCalls[0]!.body).toEqual({ level: 2 });

    await waitFor(() => {
      const invalidatedJobs = invalidateSpy.mock.calls.some(([arg]) => {
        const key = (arg as { queryKey?: readonly unknown[] })?.queryKey;
        return (
          Array.isArray(key) &&
          key[0] === "user" &&
          key[1] === "u1" &&
          key[2] === "karya" &&
          key[3] === "jobs"
        );
      });
      expect(invalidatedJobs).toBe(true);
    });

    await waitFor(() => expect(writingSelect.value).toBe("2"));
    fireEvent.change(writingSelect, { target: { value: "" } });

    await waitFor(() => expect(deleteCalls).toHaveLength(1));
  });

  it.each([
    [404, /Keterampilan ini tidak dikenal atau sudah tidak aktif/i],
    [409, /sudah terverifikasi dari pekerjaan atau admin/i],
    [422, /Level pengakuan awal hanya 1 atau 2/i],
  ])(
    "maps a %i skill write to skill-specific copy, not job copy",
    async (status, expected) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const method = init?.method ?? "GET";
          if (url.includes("/karya/my-skills") && method === "PUT") {
            return jsonResponse(
              {
                error: {
                  code: "DOMAIN_INVALID",
                  message: "ditolak",
                  requestId: `req-${status}`,
                },
              },
              status,
            );
          }
          if (url.includes("/karya/my-skills")) {
            return jsonResponse({ data: [] });
          }
          throw new Error(`Unexpected request: ${method} ${url}`);
        }),
      );

      const client = new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      });

      render(
        <QueryClientProvider client={client}>
          <KaryaSkillsPanel userId="u1" skills={CATALOG} />
        </QueryClientProvider>,
      );

      await screen.findByText(/0 dari 2 keterampilan terisi/i);
      fireEvent.click(
        screen.getByRole("button", { name: /Atur keterampilan/i }),
      );
      const select = screen.getByLabelText(/Level Menulis/i);
      fireEvent.change(select, { target: { value: "2" } });

      expect(await screen.findByText(expected)).toBeTruthy();
      expect(
        screen.queryByText(/Ada perubahan pada pekerjaan ini/i),
      ).toBeNull();
      expect(screen.queryByText(/Pekerjaan tidak ditemukan/i)).toBeNull();
    },
  );
});
