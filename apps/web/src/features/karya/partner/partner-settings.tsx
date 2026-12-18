"use client";

import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldMessage } from "@/components/ui/field-message";
import { safeErrorMessage } from "@/lib/api/error-copy";
import { partnerOrganizationName } from "../constants";
import { useKaryaImageQuery } from "../karya-image";
import { ImagePicker } from "./image-picker";
import { partnerErrorMessage, usePartnerProfile, useUpdatePartnerLogo } from "./partner-api";

export function PartnerSettings({ userId }: { userId: string }) {
  const profile = usePartnerProfile(userId);
  const logo = useKaryaImageQuery("/partner/profile/logo", userId, Boolean(profile.data?.hasLogo));
  const updateLogo = useUpdatePartnerLogo(userId);
  const [file, setFile] = useState<File>();

  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle>Logo organisasi</CardTitle>
        {profile.data ? <CardDescription>{partnerOrganizationName(profile.data)}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        {profile.isPending ? (
          <LoadingState label="Memuat profil organisasi…" rows={2} />
        ) : profile.isError ? (
          <ErrorState
            title="Profil organisasi gagal dimuat"
            description={partnerErrorMessage(profile.error)}
            onRetry={() => void profile.refetch()}
          />
        ) : !profile.data ? (
          <ErrorState
            tone="neutral"
            title="Profil organisasi belum tersedia"
            description="Buka Workspace Mitra untuk memeriksa profil organisasi."
            secondaryAction={{ label: "Buka Workspace Mitra", href: "/partner" }}
          />
        ) : (
          <form className="flex min-w-0 flex-col items-start gap-3" onSubmit={(event) => {
            event.preventDefault();
            if (!file || updateLogo.isPending) return;
            const form = event.currentTarget;
            updateLogo.mutate(file, { onSuccess: () => {
              form.reset();
              setFile(undefined);
            } });
          }}>
            {profile.data.hasLogo && logo.isLoading ? <LoadingState label="Memuat logo…" rows={1} /> : null}
            {logo.isError ? (
              <ErrorState
                title="Logo saat ini gagal dimuat"
                description="Kamu masih bisa memilih logo baru."
                onRetry={() => void logo.refetch()}
              />
            ) : null}
            <div className="w-full">
              <ImagePicker
                label="Pilih logo baru"
                file={file}
                currentSrc={logo.data}
                disabled={updateLogo.isPending}
                onChange={(nextFile) => {
                  updateLogo.reset();
                  setFile(nextFile);
                }}
              />
            </div>
            {updateLogo.isError ? (
              <FieldMessage invalid role="alert">{safeErrorMessage(updateLogo.error)}</FieldMessage>
            ) : null}
            <Button type="submit" disabled={!file || updateLogo.isPending}>
              {updateLogo.isPending ? "Menyimpan…" : "Simpan logo"}
            </Button>
            <p role="status" className="text-sm text-foreground empty:sr-only">
              {updateLogo.isSuccess ? "Logo organisasi diperbarui." : null}
            </p>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
