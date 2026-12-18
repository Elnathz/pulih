"use client";

import * as React from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Briefcase,
  FileText,
  Info,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { SoftEntrance } from "@/components/shared/soft-entrance";
import { Button } from "@/components/ui/button";
import { Tabs, getTabPanelProps, type TabItem } from "@/components/ui/tabs";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { cn } from "@/lib/utils";
import {
  useAdminDisputes,
  useAdminJobs,
  useAdminPartners,
  useEditorialArticles,
} from "./admin-api";
import { ArticlePanel } from "./article-panel";
import { DisputePanel } from "./dispute-panel";
import { JobPanel } from "./job-panel";
import { PartnerPanel } from "./partner-panel";
import { SkillCatalogPanel } from "./skill-catalog-panel";

type AdminTab = "partners" | "jobs" | "skills" | "disputes" | "articles";

const TABS: readonly TabItem[] = [
  { id: "partners", label: "Mitra" },
  { id: "jobs", label: "Pekerjaan" },
  { id: "skills", label: "Keterampilan" },
  { id: "disputes", label: "Sengketa" },
  { id: "articles", label: "Artikel" },
];

function formatQueueCount(
  pages: Array<{ items: unknown[] }> | undefined,
  hasNextPage: boolean | undefined,
  loading: boolean,
): string {
  if (loading) return "…";
  const count = (pages ?? []).reduce((sum, page) => sum + page.items.length, 0);
  return hasNextPage ? `${count}+` : String(count);
}

/**
 * Admin workspace (WBS 3.4.2, PRD F00/F14). Role gating here is UX only; the
 * API re-checks `ADMIN` on every endpoint. Moderation lives at `/admin/moderasi`.
 */
export function AdminWorkspace() {
  const session = useSession();
  const profile = useProfile(session.userId);
  const [tab, setTab] = React.useState<AdminTab>("partners");

  const allowed = (profile.data?.roles ?? []).some(
    (role) => role.toUpperCase() === "ADMIN",
  );
  const queryUserId = allowed ? session.userId : null;

  const pendingPartners = useAdminPartners(queryUserId, "PENDING");
  const reviewJobs = useAdminJobs(queryUserId, "REVIEW");
  const openDisputes = useAdminDisputes(queryUserId, "OPEN");
  const reviewArticles = useEditorialArticles(queryUserId, "PENDING_REVIEW");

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

  const overviewCards: ReadonlyArray<{
    id: Exclude<AdminTab, "skills">;
    label: string;
    caption: string;
    count: string;
    highlight: boolean;
    icon: React.ReactNode;
  }> = [
    {
      id: "partners",
      label: "Verifikasi mitra",
      caption: "Pengajuan menunggu",
      count: formatQueueCount(
        pendingPartners.data?.pages,
        pendingPartners.hasNextPage,
        pendingPartners.isLoading,
      ),
      highlight: (pendingPartners.data?.pages[0]?.items.length ?? 0) > 0,
      icon: <BadgeCheck className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "jobs",
      label: "Tinjau pekerjaan",
      caption: "Draf Karya & dana",
      count: formatQueueCount(
        reviewJobs.data?.pages,
        reviewJobs.hasNextPage,
        reviewJobs.isLoading,
      ),
      highlight: (reviewJobs.data?.pages[0]?.items.length ?? 0) > 0,
      icon: <Briefcase className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "disputes",
      label: "Sengketa terbuka",
      caption: "Perlu resolusi tertulis",
      count: formatQueueCount(
        openDisputes.data?.pages,
        openDisputes.hasNextPage,
        openDisputes.isLoading,
      ),
      highlight: (openDisputes.data?.pages[0]?.items.length ?? 0) > 0,
      icon: <Scale className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: "articles",
      label: "Artikel edukasi",
      caption: "Siap ditinjau / terbit",
      count: formatQueueCount(
        reviewArticles.data?.pages,
        reviewArticles.hasNextPage,
        reviewArticles.isLoading,
      ),
      highlight: (reviewArticles.data?.pages[0]?.items.length ?? 0) > 0,
      icon: <FileText className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
      <div className="dash-card-enter">
        <PageHeader
          title="Panel Admin"
          description="Tinjau pengajuan mitra dan pekerjaan baru, kelola keterampilan, tangani sengketa, serta publikasi artikel Pulih."
          actions={
            <Button
              asChild
              variant="outline"
              className="min-h-11 rounded-xl border-border/80 bg-card font-semibold shadow-[0_6px_14px_-8px_rgba(24,71,53,0.18)]"
            >
              <Link href="/admin/moderasi">
                <ShieldAlert className="h-4 w-4 text-primary" aria-hidden="true" />
                Pusat Moderasi
              </Link>
            </Button>
          }
        />
      </div>

      <section
        aria-label="Ringkasan antrean admin"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {overviewCards.map((card) => {
          const active = tab === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setTab(card.id)}
              aria-pressed={active}
              className={cn(
                "flex flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-[transform,border-color,background-color,box-shadow] duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                active
                  ? "border-primary bg-secondary/45 shadow-[0_14px_28px_-14px_rgba(24,71,53,0.28)]"
                  : "border-border/65 bg-card shadow-[0_12px_24px_-14px_rgba(24,71,53,0.14)] hover:border-primary/35",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-xl",
                    active
                      ? "bg-primary text-primary-foreground"
                      : card.highlight
                        ? "bg-warm-cta/12 text-warm-cta"
                        : "bg-secondary text-primary",
                  )}
                >
                  {card.icon}
                </span>
                <span
                  className={cn(
                    "font-display tabular-nums-idr text-2xl font-extrabold leading-none",
                    card.highlight ? "text-warm-cta" : "text-foreground",
                  )}
                >
                  {card.count}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-foreground">
                  {card.label}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {card.caption}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      <Tabs
        items={TABS}
        value={tab}
        onValueChange={(next) => setTab(next as AdminTab)}
        idPrefix="admin"
      >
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
      </Tabs>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/65 pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Keputusan admin tercatat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          Tanpa data kesehatan pengguna
        </span>
      </div>
    </div>
  );
}
