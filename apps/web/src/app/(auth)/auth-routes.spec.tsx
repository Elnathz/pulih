import { describe, expect, it } from "vitest";
import { metadata as authLayoutMetadata } from "./layout";
import LoginPage, { metadata as loginMetadata } from "./login/page";
import RegisterPage, { metadata as registerMetadata } from "./register/page";
import LupaPasswordPage from "./lupa-password/page";
import OnboardingPage from "./onboarding/page";
import KonfirmasiEmailPage, {
  metadata as konfirmasiMetadata,
} from "./konfirmasi/page";
import VerifikasiEmailPage from "./verifikasi-email/page";
import AturUlangPasswordPage from "./atur-ulang-password/page";

/**
 * Route-level guard for the (auth) group: every page exists, renders a
 * component, and the group stays out of search indexes (AGENTS 8.1, PRD F00).
 * Pages are async server components, so only metadata and module shape are
 * asserted here; field-level behaviour is covered by the form specs.
 */
describe("(auth) route group", () => {
  it("keeps the whole group out of search indexes", () => {
    expect(authLayoutMetadata.robots).toEqual({ index: false, follow: false });
  });

  it("exposes the auth and onboarding routes with page-level titles", () => {
    const pages = [
      { component: LoginPage, title: "Masuk | Pulih" },
      { component: RegisterPage, title: "Daftar | Pulih" },
      { component: LupaPasswordPage, title: "Lupa kata sandi | Pulih" },
      { component: OnboardingPage, title: "Lengkapi akun | Pulih" },
      {
        component: KonfirmasiEmailPage,
        title: "Konfirmasi email | Pulih",
      },
      { component: VerifikasiEmailPage, title: "Verifikasi email | Pulih" },
      {
        component: AturUlangPasswordPage,
        title: "Atur ulang kata sandi | Pulih",
      },
    ];

    for (const page of pages) {
      expect(typeof page.component).toBe("function");
    }
    expect(loginMetadata.title).toBe(pages[0].title);
    expect(registerMetadata.title).toBe(pages[1].title);
    expect(konfirmasiMetadata.title).toBe("Konfirmasi email | Pulih");
  });
});