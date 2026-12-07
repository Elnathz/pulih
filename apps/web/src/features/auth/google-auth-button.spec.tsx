import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  makeAuthDouble,
  setSupabaseDouble,
  supabaseDouble,
} from "@/test/supabase-double";
import { GoogleAuthButton } from "./google-auth-button";

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseBrowserClient: () => supabaseDouble.current,
}));

type OAuthArgs = {
  provider: string;
  options: { redirectTo: string };
};

afterEach(() => {
  cleanup();
  setSupabaseDouble(null);
});

describe("GoogleAuthButton (Issue #35, D-034)", () => {
  it("starts Google OAuth with the callback redirect", async () => {
    const client = makeAuthDouble();
    setSupabaseDouble(client);
    render(<GoogleAuthButton />);

    fireEvent.click(
      screen.getByRole("button", { name: "Lanjutkan dengan Google" }),
    );

    await waitFor(() => {
      expect(client.auth.signInWithOAuth).toHaveBeenCalledTimes(1);
    });
    const [args] = (client.auth.signInWithOAuth as ReturnType<typeof vi.fn>).mock
      .calls[0] as [OAuthArgs];
    expect(args.provider).toBe("google");
    expect(args.options.redirectTo).toContain("/auth/callback");
    expect(args.options.redirectTo).toContain("alur=oauth");
  });

  it("passes the continuation target through the callback redirect", async () => {
    const client = makeAuthDouble();
    setSupabaseDouble(client);
    render(<GoogleAuthButton next="/pengaturan" />);

    fireEvent.click(
      screen.getByRole("button", { name: "Lanjutkan dengan Google" }),
    );

    await waitFor(() => {
      expect(client.auth.signInWithOAuth).toHaveBeenCalledTimes(1);
    });
    const [args] = (client.auth.signInWithOAuth as ReturnType<typeof vi.fn>).mock
      .calls[0] as [OAuthArgs];
    expect(args.options.redirectTo).toContain("next=%2Fpengaturan");
  });

  it("shows a fallback message when the provider is not enabled", async () => {
    setSupabaseDouble(
      makeAuthDouble({
        signInWithOAuth: vi.fn().mockResolvedValue({
          data: {},
          error: new Error("Unsupported provider: provider is not enabled"),
        }),
      }),
    );
    render(<GoogleAuthButton />);

    fireEvent.click(
      screen.getByRole("button", { name: "Lanjutkan dengan Google" }),
    );

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Masuk dengan Google belum aktif",
      );
    });
  });

  it("disables the button while the redirect is in flight", async () => {
    const pending = new Promise<never>(() => {});
    setSupabaseDouble(
      makeAuthDouble({ signInWithOAuth: vi.fn().mockReturnValue(pending) }),
    );
    render(<GoogleAuthButton />);

    fireEvent.click(
      screen.getByRole("button", { name: "Lanjutkan dengan Google" }),
    );

    const button = await screen.findByRole("button", {
      name: "Mengalihkan ke Google…",
    });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });

  it("explains when auth is not configured instead of failing silently", async () => {
    setSupabaseDouble(null);
    render(<GoogleAuthButton />);

    fireEvent.click(
      screen.getByRole("button", { name: "Lanjutkan dengan Google" }),
    );

    expect(screen.getByRole("alert").textContent).toContain(
      "Login belum dikonfigurasi",
    );
  });

  it("shows the Google mark as decoration so the button name stays the label", () => {
    setSupabaseDouble(makeAuthDouble());
    const { container } = render(<GoogleAuthButton />);

    const button = screen.getByRole("button", {
      name: "Lanjutkan dengan Google",
    });
    const mark = button.querySelector("svg");

    expect(mark).not.toBeNull();
    expect(mark?.getAttribute("aria-hidden")).toBe("true");
    expect(mark?.getAttribute("focusable")).toBe("false");
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });

  it("tells the person that Google data is not used for the profile", () => {
    setSupabaseDouble(makeAuthDouble());
    render(<GoogleAuthButton />);

    expect(
      screen.getByText(
        /Nama asli dan foto profil Google tidak dipakai untuk profil Pulih/,
      ),
    ).toBeTruthy();
  });
});
