"use client";

import * as React from "react";
import { Gavel, ShieldAlert, ShieldCheck } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { SoftEntrance } from "@/components/shared/soft-entrance";
import { Tabs, getTabPanelProps, type TabItem } from "@/components/ui/tabs";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { ReportQueuePanel } from "@/features/reporting/report-queue-panel";
import { AuditPanel } from "./audit-panel";
import { FlagPanel } from "./flag-panel";
import { QueuePanel } from "./queue-panel";
import { SanctionPanel } from "./sanction-panel";

const TABS: readonly TabItem[] = [
  { id: "queue", label: "Antrean konten" },
  { id: "lapor-judol", label: "Laporan judol" },
  { id: "sanctions", label: "Sanksi" },
  { id: "flag", label: "Fitur tulis" },
  { id: "audit", label: "Riwayat keputusan" },
];

interface SanctionTarget {
  userId: string;
  username: string;
  nonce: number;
}

/**
 * Moderation Center workspace (`WBS 3.4.1`, PRD F14, TDD 5.4). Role gating here
 * is UX only; every endpoint re-checks `ADMIN` on the API.
 */
export function ModerationWorkspace() {
  const session = useSession();
  const profile = useProfile(session.userId);
  const [tab, setTab] = React.useState("queue");
  const [sanctionTarget, setSanctionTarget] =
    React.useState<SanctionTarget | null>(null);

  const allowed = (profile.data?.roles ?? []).some((role) =>
    role.toUpperCase() === "ADMIN",
  );

  if (session.loading || (session.userId && profile.isPending)) {
    return <LoadingState label="Menyiapkan Pusat Moderasi..." />;
  }

  if (!session.userId) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk dengan akun admin untuk membuka Pusat Moderasi."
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
        description="Pusat Moderasi hanya untuk akun admin. Kalau kamu merasa ini keliru, hubungi admin tim."
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        title="Pusat Moderasi"
        description="Tinjau kiriman dan komentar, tangani laporan, dan lihat riwayat keputusan moderasi."
      />

      <Tabs
        items={TABS}
        value={tab}
        onValueChange={setTab}
        idPrefix="moderation"
        className="flex-wrap gap-1 rounded-xl border border-border bg-card p-1.5 [&_button]:grow sm:[&_button]:grow-0 [&_button]:rounded-lg [&_button]:border-b-0 [&_button:focus-visible]:outline-offset-[-2px] [&_button:hover]:bg-muted/65 [&_[aria-selected=true]]:bg-secondary [&_[aria-selected=true]]:font-semibold [&_[aria-selected=true]]:text-primary [&_[aria-selected=true]]:hover:bg-secondary"
      >
        <div {...getTabPanelProps("moderation", "queue", tab === "queue")}>
          {tab === "queue" ? (
            <SoftEntrance><QueuePanel
              userId={session.userId}
              onSanctionUser={(targetId, username) => {
                setSanctionTarget({
                  userId: targetId,
                  username,
                  nonce: Date.now(),
                });
                setTab("sanctions");
              }}
            /></SoftEntrance>
          ) : null}
        </div>

        <div
          {...getTabPanelProps(
            "moderation",
            "lapor-judol",
            tab === "lapor-judol",
          )}
        >
          {tab === "lapor-judol" ? (
            <SoftEntrance><ReportQueuePanel userId={session.userId} /></SoftEntrance>
          ) : null}
        </div>

        <div
          {...getTabPanelProps("moderation", "sanctions", tab === "sanctions")}
        >
          {tab === "sanctions" ? (
            <SanctionPanel
              key={sanctionTarget?.nonce ?? "default"}
              userId={session.userId}
              initialTarget={
                sanctionTarget
                  ? {
                      userId: sanctionTarget.userId,
                      username: sanctionTarget.username,
                    }
                  : null
              }
            />
          ) : null}
        </div>

        <div {...getTabPanelProps("moderation", "flag", tab === "flag")}>
          {tab === "flag" ? <SoftEntrance><FlagPanel userId={session.userId} /></SoftEntrance> : null}
        </div>

        <div {...getTabPanelProps("moderation", "audit", tab === "audit")}>
          {tab === "audit" ? <SoftEntrance><AuditPanel userId={session.userId} /></SoftEntrance> : null}
        </div>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Gavel className="h-4 w-4" aria-hidden="true" /> Keputusan moderasi tercatat
        </span>
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Tanpa akses data kesehatan
        </span>
        <span className="inline-flex items-center gap-1">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" /> Pelapor anonim
        </span>
      </div>
    </div>
  );
}
