"use client";

import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/shared/loading-state";
import { AuthErrorNotice } from "@/features/auth/auth-error-notice";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { ConsentPanel } from "@/features/auth/consent-panel";
import { ProfileForm, useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { getTabPanelProps, Tabs } from "@/components/ui/tabs";

const TABS = [
  { id: "profil", label: "Profil" },
  { id: "privasi", label: "Persetujuan" },
  { id: "data", label: "Data saya" },
] as const;

export function SettingsTabs() {
  const [active, setActive] = React.useState<string>("profil");
  const { userId } = useSession();
  const profile = useProfile(userId ?? null);
  const prefix = "pengaturan";

  return (
    <Tabs
      items={TABS}
      value={active}
      onValueChange={setActive}
      idPrefix={prefix}
    >
      <div {...getTabPanelProps(prefix, "profil", active === "profil")}>
        <ProfileForm userId={userId} />
      </div>

      <div {...getTabPanelProps(prefix, "privasi", active === "privasi")}>
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Persetujuan dicatat per tujuan dan versi. Mencabut persetujuan
            menghentikan pemakaian ke depan, tanpa menghapus catatan yang wajib
            disimpan.
          </p>
          {userId && profile.isPending ? (
            <LoadingState label="Memuat persetujuan…" />
          ) : userId && profile.isError ? (
            <AuthErrorNotice message={authErrorMessage(profile.error)} />
          ) : (
            <ConsentPanel userId={profile.data ? userId : null} />
          )}
        </div>
      </div>

      <div {...getTabPanelProps(prefix, "data", active === "data")}>
        <div className="flex flex-col gap-4">
          <Alert variant="muted">
            <AlertTitle>Ekspor dan hapus akun</AlertTitle>
            <AlertDescription>
              Kamu berhak mengunduh data milikmu dan meminta penghapusan akun.
              Fitur unduh data dan penghapusan akun sedang disiapkan dan akan
              segera tersedia.
            </AlertDescription>
          </Alert>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" disabled>
              Unduh data saya
            </Button>
            <Button variant="outline" disabled>
              Minta hapus akun
            </Button>
          </div>
        </div>
      </div>
    </Tabs>
  );
}
