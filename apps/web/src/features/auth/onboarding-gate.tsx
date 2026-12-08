"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { AuthErrorNotice } from "./auth-error-notice";
import { authErrorMessage, isProfileSetupRequiredError } from "./auth-errors";
import { useActiveConsents, useRequiredConsentDocuments } from "./consent-api";
import { findMissingRequiredDocuments } from "./onboarding-flow";
import { useProfile } from "./profile-form";
import { useSession } from "./use-session";

function onboardingRedirectHref(pathname: string): string {
  if (!pathname || pathname === "/" || pathname === "/dashboard") {
    return "/onboarding";
  }
  return `/onboarding?lanjut=${encodeURIComponent(pathname)}`;
}

function isSettingsPath(pathname: string): boolean {
  return pathname === "/pengaturan" || pathname.startsWith("/pengaturan/");
}

/**
 * Ensures signed-in users finish profile setup (`POST /me/bootstrap` when
 * `GET /me` returns `409 PROFILE_SETUP_REQUIRED`) and required Terms/Privacy
 * consents (`GET /me/consent-versions`) before viewing workspace pages (D-025).
 *
 * `/pengaturan` remains reachable once a profile exists so users can still
 * inspect their profile and revoke optional consents even when required consent
 * documents return `503` (D-017, D-019).
 */
export function OnboardingGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || "/dashboard";
  const settingsRoute = isSettingsPath(pathname);
  const session = useSession();
  const profile = useProfile(session.userId);
  const profileReady = Boolean(session.userId && profile.data);
  const checkConsentGate = profileReady && !settingsRoute;
  const consents = useActiveConsents(session.userId, checkConsentGate);
  const consentVersions = useRequiredConsentDocuments(
    session.userId,
    checkConsentGate,
  );

  const needsSetup = React.useMemo(() => {
    if (!session.userId) return false;
    if (isProfileSetupRequiredError(profile.error)) return true;
    if (!checkConsentGate) return false;
    if (consentVersions.isPending || consents.isPending) return false;
    if (consentVersions.isError || consents.isError) return true;
    if (!consentVersions.data || consentVersions.data.length === 0 || !consents.data) {
      return true;
    }
    return (
      findMissingRequiredDocuments(consentVersions.data, consents.data).length > 0
    );
  }, [
    session.userId,
    profile.error,
    checkConsentGate,
    consentVersions.isPending,
    consents.isPending,
    consentVersions.isError,
    consents.isError,
    consentVersions.data,
    consents.data,
  ]);

  React.useEffect(() => {
    if (needsSetup) {
      router.replace(onboardingRedirectHref(pathname));
    }
  }, [needsSetup, pathname, router]);

  if (session.loading) {
    return <LoadingState label="Memeriksa sesi…" />;
  }

  // When public Supabase env is absent (e.g., local UI shell/tests without auth),
  // leave rendering unhindered just like middleware does.
  if (!session.userId) {
    return <>{children}</>;
  }

  if (profile.isPending) {
    return <LoadingState label="Memuat akun…" />;
  }

  if (needsSetup) {
    return <LoadingState label="Mengarahkan ke pengaturan awal akun…" />;
  }

  if (profile.isError) {
    return (
      <div className="flex flex-col gap-4">
        <AuthErrorNotice message={authErrorMessage(profile.error)} />
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/verifikasi-email">Periksa verifikasi email</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/jeda">Buka Jeda tanpa masuk</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (checkConsentGate && (consentVersions.isPending || consents.isPending)) {
    return <LoadingState label="Memeriksa persetujuan akun…" />;
  }

  return <>{children}</>;
}
