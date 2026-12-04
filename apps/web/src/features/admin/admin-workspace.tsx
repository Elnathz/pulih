"use client";

import * as React from "react";
import { Info, ShieldCheck } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Tabs, getTabPanelProps, type TabItem } from "@/components/ui/tabs";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { ArticlePanel } from "./article-panel";
import { DisputePanel } from "./dispute-panel";
import { JobPanel } from "./job-panel";
import { PartnerPanel } from "./partner-panel";

const TABS: readonly TabItem[] = [
  { id: "partners", label: "Mitra" },
  { id: "jobs", label: "Pekerjaan" },
  { id: "disputes", label: "Sengketa" },
  { id: "articles", label: "Artikel" },
  { id: "notes", label: "Catatan" },
];

/**
 * Admin workspace (WBS 3.4.2, PRD F00/F14). Role gating here is UX only; the
 * API re-checks `ADMIN` on every endpoint. Moderation lives at `/moderation`.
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
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Panel Admin
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Verifikasi mitra, tinjau pekerjaan dan pendanaannya, selesaikan
          sengketa, dan kelola artikel edukasi. Tindakan moderasi konten ada di
          Pusat Moderasi.
        </p>
      </header>

      <Tabs items={TABS} value={tab} onValueChange={setTab} idPrefix="admin">
        <div {...getTabPanelProps("admin", "partners", tab === "partners")}>
          {tab === "partners" ? <PartnerPanel userId={session.userId} /> : null}
        </div>
        <div {...getTabPanelProps("admin", "jobs", tab === "jobs")}>
          {tab === "jobs" ? <JobPanel userId={session.userId} /> : null}
        </div>
        <div {...getTabPanelProps("admin", "disputes", tab === "disputes")}>
          {tab === "disputes" ? <DisputePanel userId={session.userId} /> : null}
        </div>
        <div {...getTabPanelProps("admin", "articles", tab === "articles")}>
          {tab === "articles" ? <ArticlePanel userId={session.userId} /> : null}
        </div>
        <div {...getTabPanelProps("admin", "notes", tab === "notes")}>
          {tab === "notes" ? <AdminNotes /> : null}
        </div>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Keputusan admin berjejak audit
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
        <p className="text-sm text-muted-foreground">
          Hal yang belum punya alur di API dan sengaja tidak ditampilkan sebagai
          tombol palsu.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Verifikasi profesional</p>
        <p>
          Endpoint verifikasi kredensial profesional belum tersedia. Konsultasi
          masih berupa direktori rujukan, dan tidak ada ketersediaan palsu atau
          klaim 24 jam. Aktifkan panel verifikasi hanya setelah Farros menambah
          endpoint dan alur kredensialnya.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Kill switch Ruang Cerita</p>
        <p>
          Fitur tulis Ruang Cerita diatur dari Pusat Moderasi, tab Fitur tulis.
          Admin punya akses ke sana lewat menu Pusat Moderasi.
        </p>
      </div>
    </section>
  );
}