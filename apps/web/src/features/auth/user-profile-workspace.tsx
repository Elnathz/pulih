"use client";

import Link from "next/link";
import { Briefcase, Flame, Settings2 } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { SoftEntrance } from "@/components/shared/soft-entrance";
import { Button } from "@/components/ui/button";
import { KaryaLevelProfile } from "@/features/karya/karya-level-profile";
import { useKaryaLevel } from "@/features/karya/karya-api";
import { useRecoverySummary } from "@/features/recovery/recovery-api";
import { useProfile } from "./profile-form";
import { useSession } from "./use-session";

export function UserProfileWorkspace() {
  const session = useSession();
  const userId = session.status === "masuk" ? session.userId : null;
  const profile = useProfile(userId);
  const recovery = useRecoverySummary(userId, profile.data?.hideStreak === false);
  const karya = useKaryaLevel(userId, Boolean(profile.data));

  if (session.loading || profile.isLoading) return <LoadingState label="Memuat profil..." rows={3} />;
  if (!profile.data) return (
    <ErrorState title="Profil belum bisa dimuat" description={userId ? "Coba muat ulang profilmu." : "Masuk untuk membuka profilmu."}
      onRetry={userId ? () => void profile.refetch() : undefined} />
  );
  const username = profile.data.username;
  const initial = Array.from(username.trim())[0]?.toLocaleUpperCase("id") ?? "";
  const metrics = [
    {
      label: "Streak Nyala", Icon: Flame, href: "/check-in", link: "Buka Nyala",
      value: profile.data.hideStreak ? "Disembunyikan" : recovery.data ? `${recovery.data.checkinStreak.toLocaleString("id-ID")} hari` : null,
      pending: recovery.isFetching, retry: () => void recovery.refetch(),
    },
    {
      label: "Karya selesai", Icon: Briefcase, href: "/karya/saya", link: "Buka Tugas Saya",
      value: karya.data?.completedAssignments === undefined ? null : karya.data.completedAssignments.toLocaleString("id-ID"),
      pending: karya.isFetching, retry: () => void karya.refetch(),
    },
  ];
  return (
    <SoftEntrance className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-5 sm:gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-secondary/60 p-5 sm:p-7">
        <div className="flex min-w-0 items-center gap-4">
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-2xl font-semibold text-primary-foreground">{initial}</span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Profil saya</h1>
            <p className="mt-1 break-all text-sm text-muted-foreground">@{username}</p>
          </div>
        </div>
        <Button asChild variant="outline" className="min-h-11">
          <Link href="/pengaturan"><Settings2 aria-hidden="true" /> Pengaturan</Link>
        </Button>
      </header>
      <dl className="grid gap-3 sm:grid-cols-2">
        {metrics.map(({ label, Icon, href, link, value, pending, retry }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5">
            <dt className="flex items-center gap-2 text-sm font-medium"><Icon aria-hidden="true" className="size-4 text-primary" />{label}</dt>
            <dd className="mt-2 text-2xl font-semibold tabular-nums">{value ?? (pending ? "Memuat..." : "Belum tersedia")}</dd>
            {value === null && !pending && <Button type="button" variant="link" onClick={retry} className="min-h-11 px-0">Coba lagi</Button>}
            <Button asChild variant="link" className="min-h-11 px-0"><Link href={href}>{link}</Link></Button>
          </div>
        ))}
      </dl>
      <KaryaLevelProfile userId={userId} />
    </SoftEntrance>
  );
}
