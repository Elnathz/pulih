import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeAuthDouble, setSupabaseDouble, supabaseDouble } from "@/test/supabase-double";
import { routerDouble } from "@/test/setup";
import { LoginForm } from "./login-form";
import { RegisterForm } from "./register-form";
import { resolveDefaultHomeForRoles } from "@/lib/supabase/redirect";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  for (const fn of Object.values(routerDouble)) fn.mockClear();
  setSupabaseDouble(null);
});

describe("LoginForm", () => {
  it("blocks submit and announces field errors when empty", async () => {
    render(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    await waitFor(() => {
      expect(screen.getByText("Email wajib diisi")).toBeTruthy();
    });
    expect(screen.getByText("Kata sandi wajib diisi")).toBeTruthy();
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(screen.getByLabelText("Email").getAttribute("aria-describedby")).toBe(
      "email-error",
    );
  });

  it("explains that auth is not configured instead of pretending to log in", async () => {
    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Kata sandi"), {
      target: { value: "rahasia123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Login belum dikonfigurasi",
      );
    });
    expect(routerDouble.replace).not.toHaveBeenCalled();
  });

  it("offers optional Google sign-in beside the email form", () => {
    render(<LoginForm />);
    expect(
      screen.getByRole("button", { name: "Lanjutkan dengan Google" }),
    ).toBeTruthy();
  });

  it("lands ADMIN and PROFESSIONAL directly in their own workspace from GET /me", async () => {
    const signInWithPassword = vi.fn().mockResolvedValue({
      data: {
        session: { access_token: "token-admin" },
        user: { id: "admin-1" },
      },
      error: null,
    });
    setSupabaseDouble(makeAuthDouble({ signInWithPassword }));
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: "p-1",
            username: "uat_admin_raka",
            roles: ["USER", "ADMIN"],
            timezone: "Asia/Jakarta",
            hideStreak: false,
            status: "ACTIVE",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchImpl);

    render(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "uat.admin1@pulih-uat.example.com" },
    });
    fireEvent.change(screen.getByLabelText("Kata sandi"), {
      target: { value: "rahasia123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Masuk" }));

    await waitFor(() => {
      expect(routerDouble.replace).toHaveBeenCalledWith("/admin");
    });

    expect(resolveDefaultHomeForRoles(["USER", "PROFESSIONAL"])).toBe(
      "/professional",
    );
    expect(resolveDefaultHomeForRoles(["USER", "PARTNER"])).toBe("/partner");
    expect(resolveDefaultHomeForRoles(["USER", "MODERATOR"])).toBe(
      "/moderation",
    );
    expect(resolveDefaultHomeForRoles(["USER"])).toBe("/dashboard");

    vi.unstubAllGlobals();
    setSupabaseDouble(null);
  });
});

describe("RegisterForm", () => {
  const fill = () => {
    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "langit_biru" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Kata sandi"), {
      target: { value: "rahasia123" },
    });
    fireEvent.change(screen.getByLabelText("Ulangi kata sandi"), {
      target: { value: "rahasia123" },
    });
  };

  it("refuses to submit before the adult confirmation is checked", async () => {
    render(<RegisterForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    await waitFor(() => {
      expect(
        screen.getByText("Konfirmasi usia 18 tahun ke atas wajib"),
      ).toBeTruthy();
    });
    expect(screen.getByLabelText(/Saya berusia 18 tahun/)).toBeTruthy();
  });

  it("explains that Terms and Privacy are agreed after verification instead of showing early consent checkboxes", () => {
    render(<RegisterForm />);
    expect(screen.queryByLabelText(/Ketentuan Layanan/)).toBeNull();
    expect(screen.queryByLabelText(/Kebijakan Privasi/)).toBeNull();
    expect(
      screen.getByText(/Ketentuan Layanan dan Kebijakan Privasi ditampilkan/),
    ).toBeTruthy();
  });

  it("offers account-free entry points for visitors under 18", () => {
    render(<RegisterForm />);
    const links = screen.getAllByRole("link");
    expect(links.map((el) => el.getAttribute("href"))).toEqual([
      "/edukasi",
      "/jeda",
      "/skrining",
      "/bantuan",
    ]);
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("rel")).toContain("noreferrer");
    }
  });

  it("explains that auth is not configured after a valid submit", async () => {
    render(<RegisterForm />);
    fill();
    fireEvent.click(screen.getByLabelText(/Saya berusia 18 tahun/));
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Login belum dikonfigurasi",
      );
    });
  });

  it("offers optional Google sign-up below the email form", () => {
    render(<RegisterForm />);
    expect(
      screen.getByRole("button", { name: "Lanjutkan dengan Google" }),
    ).toBeTruthy();
  });
});

/**
 * Real sign-up path with a Supabase double: the two failure modes that would
 * otherwise produce a fake success must be distinct.
 */
describe("RegisterForm with Supabase", () => {
  const fill = () => {
    fireEvent.change(screen.getByLabelText("Username"), {
      target: { value: "langit_biru" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Kata sandi"), {
      target: { value: "rahasia123" },
    });
    fireEvent.change(screen.getByLabelText("Ulangi kata sandi"), {
      target: { value: "rahasia123" },
    });
    fireEvent.click(screen.getByLabelText(/Saya berusia 18 tahun/));
  };

  it("offers a retry when the account exists but bootstrap fails", async () => {
    const client = makeAuthDouble();
    setSupabaseDouble(client);
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: "SERVICE_UNAVAILABLE", message: "down", requestId: "r1" },
          }),
          { status: 503, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchImpl);

    render(<RegisterForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    // Must not claim success and must not say "register again".
    await waitFor(() => {
      expect(screen.getByText(/Akunmu sudah terbuat/)).toBeTruthy();
    });
    expect(screen.queryByRole("alert")?.textContent).not.toContain("berhasil");
    expect(routerDouble.replace).not.toHaveBeenCalledWith("/dashboard");
    expect(routerDouble.replace).not.toHaveBeenCalledWith("/onboarding");

    vi.unstubAllGlobals();
    setSupabaseDouble(null);
  });

  it("carries username and adult confirmation into sign-up metadata", async () => {
    const signUp = vi.fn().mockResolvedValue({
      data: { session: null, user: { id: "u1" } },
      error: null,
    });
    setSupabaseDouble(makeAuthDouble({ signUp }));

    render(<RegisterForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    await waitFor(() => {
      expect(signUp).toHaveBeenCalled();
    });
    expect(signUp.mock.calls[0][0].options.data).toEqual({
      username: "langit_biru",
      adultConsent: true,
    });

    setSupabaseDouble(null);
  });

  it("sends the user to verify-email when no session comes back", async () => {
    const client = makeAuthDouble({
      signUp: vi.fn().mockResolvedValue({
        data: { session: null, user: { id: "u1" } },
        error: null,
      }),
    });
    setSupabaseDouble(client);

    render(<RegisterForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Buat akun" }));

    await waitFor(() => {
      expect(routerDouble.replace).toHaveBeenCalledWith("/verifikasi-email");
    });

    setSupabaseDouble(null);
  });
});