import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

    const nameInput = await screen.findByLabelText("Nama samaran");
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
    await screen.findByLabelText("Nama samaran");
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
});
