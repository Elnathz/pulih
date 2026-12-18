"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Info, ShieldCheck } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { SoftEntrance } from "@/components/shared/soft-entrance";
import { Tabs, getTabPanelProps, type TabItem } from "@/components/ui/tabs";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { ArticlePanel } from "./article-panel";
import { DisputePanel } from "./dispute-panel";
import { JobPanel } from "./job-panel";
import { PartnerPanel } from "./partner-panel";
import { SkillCatalogPanel } from "./skill-catalog-panel";

const TABS: readonly TabItem[] = [
  { id: "partners", label: "Mitra" },
  { id: "jobs", label: "Pekerjaan" },
  { id: "skills", label: "Keterampilan" },
  { id: "disputes", label: "Sengketa" },
  { id: "articles", label: "Artikel" },
  { id: "notes", label: "Catatan" },
];

/**
 * Admin workspace (WBS 3.4.2, PRD F00/F14). Role gating here is UX only; the
 * API re-checks `ADMIN` on every endpoint. Moderation lives at `/admin/moderasi`.
 */
export function AdminWorkspace() {
  const session = useSession();
  const profile = useProfile(session.userId);
  const [tab, setTab] = React.useState("partners");

  const allowed = (profile.data?.roles ?? []).some(
    (role) => role.toUpperCase() === "ADMIN",
  );

  if (session.loading || (session.userId && profile.isPending)) {
    return <LoadingState label="Menyiapkan Panel Admin..." />;
  }

  if (!session.userId) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk dengan akun admin untuk membuka Panel Admin."
      />
    );
  }

  if (profile.isError) {
    return (
      <ErrorState
        title="Akun gagal dimuat"
        description="Tidak bisa memastikan peran akun. Muat ulang halaman atau masuk kembali."
        onRetry={() => void profile.refetch()}
      />
    );
  }

  if (!allowed) {
    return (
      <ErrorState
        title="Akses terbatas"
        description="Panel Admin hanya untuk akun admin. Kalau kamu merasa ini keliru, hubungi pemilik proyek."
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        title="Panel Admin"
        description="Tinjau pengajuan mitra dan pekerjaan baru, tangani sengketa, serta kelola artikel Pulih."
        actions={
          <Link
            href="/admin/moderasi"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            Pusat Moderasi <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      <Tabs items={TABS} value={tab} onValueChange={setTab} idPrefix="admin" className="flex-wrap gap-1 rounded-xl border border-border bg-card p-1.5 [&_button]:grow sm:[&_button]:grow-0 [&_button]:rounded-lg [&_button]:border-b-0 [&_button:focus-visible]:outline-offset-[-2px] [&_button:hover]:bg-muted/65 [&_[aria-selected=true]]:bg-secondary [&_[aria-selected=true]]:font-semibold [&_[aria-selected=true]]:text-primary [&_[aria-selected=true]]:hover:bg-secondary">
        <div {...getTabPanelProps("admin", "partners", tab === "partners")}>
          {tab === "partners" ? <SoftEntrance><PartnerPanel userId={session.userId} /></SoftEntrance> : null}
        </div>
        <div {...getTabPanelProps("admin", "jobs", tab === "jobs")}>
          {tab === "jobs" ? <SoftEntrance><JobPanel userId={session.userId} /></SoftEntrance> : null}
        </div>
        <div {...getTabPanelProps("admin", "skills", tab === "skills")}>
          {tab === "skills" ? <SoftEntrance><SkillCatalogPanel userId={session.userId} /></SoftEntrance> : null}
        </div>
        <div {...getTabPanelProps("admin", "disputes", tab === "disputes")}>
          {tab === "disputes" ? <SoftEntrance><DisputePanel userId={session.userId} /></SoftEntrance> : null}
        </div>
        <div {...getTabPanelProps("admin", "articles", tab === "articles")}>
          {tab === "articles" ? <SoftEntrance><ArticlePanel userId={session.userId} /></SoftEntrance> : null}
        </div>
        <div {...getTabPanelProps("admin", "notes", tab === "notes")}>
          {tab === "notes" ? <SoftEntrance><AdminNotes /></SoftEntrance> : null}
        </div>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Keputusan admin tercatat
        </span>
        <span className="inline-flex items-center gap-1">
          <Info className="h-4 w-4" aria-hidden="true" /> Tanpa data kesehatan pengguna
        </span>
      </div>
    </div>
  );
}

function AdminNotes() {
  return (
    <section className="flex flex-col gap-4" aria-label="Catatan panel admin">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Catatan</h2>

      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Verifikasi profesional</p>
        <p>
          Panel Admin belum dapat memverifikasi kualifikasi profesional.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Fitur tulis Ruang Cerita</p>
        <p>Atur izin pengguna untuk mengirim kiriman dan komentar di Pusat Moderasi.</p>
        <Link href="/admin/moderasi" className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
          Buka Pusat Moderasi <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
