import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queryKeys } from "@/lib/api/query-keys";
import { makeAuthDouble, setSupabaseDouble, supabaseDouble } from "@/test/supabase-double";
import { renderWithQueryClient } from "@/test/render";
import { ProfileForm } from "./profile-form";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  setSupabaseDouble(null);
});

const USER = {
  id: "u1",
  username: "langit_biru",
  timezone: "Asia/Jakarta",
  roles: ["USER"],
  status: "active",
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("ProfileForm", () => {
  let patchBody: unknown;

  beforeEach(() => {
    patchBody = null;
    setSupabaseDouble(makeAuthDouble());
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? "GET") === "GET") {
        return jsonResponse({ data: USER }, 200);
      }
      patchBody = JSON.parse(String(init?.body));
      return jsonResponse(
        { data: { ...USER, ...(patchBody as Record<string, unknown>) } },
        200,
      );
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  it("seeds fields from GET /me and sends only username and timezone on PATCH", async () => {
    renderWithQueryClient(<ProfileForm userId="u1" />);

    const nameInput = await screen.findByLabelText("Username");
    expect((nameInput as HTMLInputElement).value).toBe("langit_biru");

    fireEvent.change(nameInput, { target: { value: "senja_tenang" } });
    fireEvent.change(screen.getByLabelText("Zona waktu"), {
      target: { value: "Asia/Makassar" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan profil" }));

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("Tersimpan.");
    });
    // D-016: client can never attempt to edit role or status via PATCH /me.
    expect(patchBody).toEqual({
      username: "senja_tenang",
      timezone: "Asia/Makassar",
    });
  });

  it("maps server field errors onto the form inputs", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? "GET") === "GET") {
        return jsonResponse({ data: USER }, 200);
      }
      return jsonResponse(
        {
          error: {
            code: "CONFLICT",
            message: "Nama samaran sudah dipakai.",
            requestId: "r-pf",
            fields: [{ field: "pseudonym", message: "Nama samaran sudah dipakai." }],
          },
        },
        409,
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<ProfileForm userId="u1" />);
    await screen.findByLabelText("Username");
    fireEvent.click(screen.getByRole("button", { name: "Simpan profil" }));

    await waitFor(() => {
      expect(screen.getByText("Nama samaran sudah dipakai.")).toBeTruthy();
    });
  });

  it("shows one notice and disables submission when GET /me fails", async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if ((init?.method ?? "GET") === "GET") {
        return jsonResponse(
          {
            error: {
              code: "FORBIDDEN",
              message: "Forbidden",
              requestId: "r-403",
            },
          },
          403,
        );
      }
      return jsonResponse({ data: USER }, 200);
    });
    vi.stubGlobal("fetch", fetchMock);

    renderWithQueryClient(<ProfileForm userId="u1" />);

    const alerts = await screen.findAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0].textContent).toContain("Akun belum boleh memakai fitur ini.");

    const button = screen.getByRole("button", { name: "Simpan profil" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button);
    expect(
      fetchMock.mock.calls.some(([, init]) => (init?.method ?? "GET") === "PATCH"),
    ).toBe(false);
  });

  it("sends hideStreak when toggled and invalidates dashboard cache", async () => {
    const patchBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/me") && init?.method === "PATCH") {
          const body = JSON.parse(String(init.body)) as Record<string, unknown>;
          patchBodies.push(body);
          return jsonResponse({ data: { ...USER, hideStreak: false, ...body } }, 200);
        }
        return jsonResponse({ data: { ...USER, hideStreak: false } }, 200);
      }),
    );

    const { queryClient } = renderWithQueryClient(<ProfileForm userId="u1" />);
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    const checkbox = (await screen.findByLabelText(
      /Sembunyikan angka streak/i,
    )) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole("button", { name: "Simpan profil" }));

    await waitFor(() => expect(patchBodies).toHaveLength(1));
    expect(patchBodies[0]).toEqual({
      username: "langit_biru",
      timezone: "Asia/Jakarta",
      hideStreak: true,
    });

    await waitFor(() => {
      const invalidatedDash = invalidateSpy.mock.calls.some(([arg]) => {
        const key = (arg as { queryKey?: readonly unknown[] })?.queryKey;
        return (
          Array.isArray(key) &&
          key[0] === queryKeys.dashboard("u1")[0] &&
          key[1] === "u1" &&
          key[2] === "dashboard"
        );
      });
      expect(invalidatedDash).toBe(true);
    });
  });
});
