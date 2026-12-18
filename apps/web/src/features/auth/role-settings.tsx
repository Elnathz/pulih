"use client";

import Link from "next/link";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FlagPanel } from "@/features/moderation/flag-panel";
import { PartnerSettings } from "@/features/karya/partner/partner-settings";
import { useProfile } from "./profile-form";
import { useSession } from "./use-session";

const ROLE_LABELS = {
  partner: "Mitra",
  professional: "Profesional",
  admin: "Admin",
};

type SettingsRole = keyof typeof ROLE_LABELS;

function SettingsLink({ title, description, href, label }: {
  title: string;
  description: string;
  href: string;
  label: string;
}) {
  return (
    <Card className="shadow-none">
      <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Button asChild variant="outline" className="self-start shadow-none sm:shrink-0 sm:self-auto">
          <Link href={href}>{label}</Link>
        </Button>
      </CardHeader>
    </Card>
  );
}

export function RoleSettings({ role }: { role: SettingsRole }) {
  const { userId, loading } = useSession();
  const profile = useProfile(userId);
  const title = `Pengaturan ${ROLE_LABELS[role]}`;

  if (loading || (userId && profile.isPending)) {
    return <LoadingState label="Memeriksa akses pengaturan…" />;
  }

  if (!userId) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk untuk membuka pengaturan workspace."
        secondaryAction={{ label: "Masuk", href: "/login" }}
      />
    );
  }

  if (profile.isError) {
    return (
      <ErrorState
        title="Akun gagal dimuat"
        description="Peran akun belum bisa diperiksa."
        onRetry={() => void profile.refetch()}
      />
    );
  }

  const account = profile.data;
  if (account?.status !== "ACTIVE" || !account.roles.some((value) => value.toLowerCase() === role)) {
    return (
      <ErrorState
        title="Akses terbatas"
        description={`Halaman ini hanya tersedia untuk akun ${ROLE_LABELS[role]} yang aktif.`}
        secondaryAction={{ label: "Buka pengaturan akun", href: "/pengaturan" }}
      />
    );
  }

  return (
    <div key={userId} className="flex min-w-0 max-w-3xl flex-col gap-5 sm:gap-6">
      <PageHeader title={title} />

      {role === "partner" ? <PartnerSettings userId={userId} /> : null}
      {role === "professional" ? (
        <SettingsLink
          title="Ketersediaan konsultasi"
          description="Atur waktu yang bisa dipesan di Workspace Profesional."
          href="/professional#tambah-ketersediaan"
          label="Kelola ketersediaan"
        />
      ) : null}
      {role === "admin" ? <FlagPanel userId={userId} /> : null}

      <SettingsLink
        title="Akun dan privasi"
        description="Kelola profil pribadi, zona waktu, dan persetujuan penggunaan data."
        href="/pengaturan"
        label="Buka pengaturan akun"
      />
    </div>
  );
}
