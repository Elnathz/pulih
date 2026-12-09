"use client";

import * as React from "react";
import { Gavel, ScrollText, ShieldAlert, ShieldCheck } from "lucide-react";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Tabs, getTabPanelProps, type TabItem } from "@/components/ui/tabs";
import { useProfile } from "@/features/auth/profile-form";
import { useSession } from "@/features/auth/use-session";
import { ReportQueuePanel } from "@/features/reporting/report-queue-panel";
import { AuditPanel } from "./audit-panel";
import { FlagPanel } from "./flag-panel";
import { QueuePanel } from "./queue-panel";
import { SanctionPanel } from "./sanction-panel";

const TABS: readonly TabItem[] = [
  { id: "queue", label: "Antrean" },
  { id: "lapor-judol", label: "Laporan judol" },
  { id: "sanctions", label: "Sanksi" },
  { id: "flag", label: "Fitur tulis" },
  { id: "audit", label: "Audit" },
];

const MODERATION_ROLES = new Set(["MODERATOR", "ADMIN"]);

interface SanctionTarget {
  userId: string;
  username: string;
  nonce: number;
}

/**
 * Moderation Center workspace (`WBS 3.4.1`, PRD F14, TDD 5.4). Role gating here
 * is UX only; every endpoint re-checks `MODERATOR`/`ADMIN` on the API.
 */
export function ModerationWorkspace() {
  const session = useSession();
  const profile = useProfile(session.userId);
  const [tab, setTab] = React.useState("queue");
  const [sanctionTarget, setSanctionTarget] =
    React.useState<SanctionTarget | null>(null);

  const allowed = (profile.data?.roles ?? []).some((role) =>
    MODERATION_ROLES.has(role.toUpperCase()),
  );

  if (session.loading || (session.userId && profile.isPending)) {
    return <LoadingState label="Menyiapkan Pusat Moderasi..." />;
  }

  if (!session.userId) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk dengan akun moderator untuk membuka Pusat Moderasi."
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
        description="Pusat Moderasi hanya untuk moderator dan admin. Kalau kamu merasa ini keliru, hubungi admin tim."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Pusat Moderasi
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Tinjau kiriman dan komentar, tangani laporan, terbitkan sanksi, dan
          catat setiap tindakan. Moderator hanya melihat konten yang diperlukan
          untuk keputusan.
        </p>
      </header>

      <Tabs
        items={TABS}
        value={tab}
        onValueChange={setTab}
        idPrefix="moderation"
      >
        <div {...getTabPanelProps("moderation", "queue", tab === "queue")}>
          {tab === "queue" ? (
            <QueuePanel
              userId={session.userId}
              onSanctionUser={(targetId, username) => {
                setSanctionTarget({
                  userId: targetId,
                  username,
                  nonce: Date.now(),
                });
                setTab("sanctions");
              }}
            />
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
            <ReportQueuePanel userId={session.userId} />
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
          {tab === "flag" ? <FlagPanel userId={session.userId} /> : null}
        </div>

        <div {...getTabPanelProps("moderation", "audit", tab === "audit")}>
          {tab === "audit" ? <AuditPanel userId={session.userId} /> : null}
        </div>
      </Tabs>

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Gavel className="h-4 w-4" aria-hidden="true" /> Keputusan berjejak audit
        </span>
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Tanpa akses data kesehatan
        </span>
        <span className="inline-flex items-center gap-1">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" /> Pelapor anonim
        </span>
        <span className="inline-flex items-center gap-1">
          <ScrollText className="h-4 w-4" aria-hidden="true" /> Audit tidak bisa diubah
        </span>
      </div>
    </div>
  );
}