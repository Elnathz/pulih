"use client";

import * as React from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { getTabPanelProps, Tabs } from "@/components/ui/tabs";
import { useSession } from "@/features/auth/use-session";
import {
  FINANCE_TABS,
  resolveFinancePeriod,
  todayIsoDate,
  type FinancePeriod,
  type FinanceTab,
} from "./constants";
import { DebtPanel } from "./debt-panel";
import { FinanceSummaryPanel } from "./finance-summary-panel";
import { GoalPanel } from "./goal-panel";
import { KaryaImportPanel } from "./karya-import-panel";
import { PaydayPanel } from "./payday-panel";
import { TransactionPanel } from "./transaction-panel";

const TAB_ITEMS = FINANCE_TABS.map((tab) => ({ id: tab.id, label: tab.label }));

/**
 * Finance workspace (`WBS 4.10`, `PRD F05`). One page with a period summary and
 * three tabs: ledger, debts, and goals. All money comes from the backend as
 * integer strings; the UI never recomputes balances (AGENTS 0.5, 7.4).
 */
export function KeuanganWorkspace() {
  const session = useSession();
  const enabled = session.status === "masuk" && Boolean(session.userId);
  const [tab, setTab] = React.useState<FinanceTab>("catatan");
  const [period, setPeriod] = React.useState<FinancePeriod>("BULAN_INI");
  const [notice, setNotice] = React.useState<string | null>(null);

  const localToday = React.useMemo(() => todayIsoDate(), []);
  const periodRange = React.useMemo(
    () => resolveFinancePeriod(period, localToday),
    [period, localToday],
  );

  if (session.loading) {
    return <LoadingState label="Memuat sesi akun..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk membuka catatan keuangan privat."
      />
    );
  }

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div className="dash-card-enter">
        <PageHeader
          title="Keuangan · Buku Catatan Privat"
          description="Catat pemasukan dan pengeluaranmu sendiri, pantau cicilan utang, dan atur tujuan dana."
        />
      </div>

      <FinanceSummaryPanel
        userId={session.userId}
        period={period}
        onPeriodChange={setPeriod}
        periodRange={periodRange}
        enabled={enabled}
      />

      {notice ? (
        <Alert role="status" aria-live="polite">
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{notice}</span>
            <button
              type="button"
              className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-xs font-medium text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-9"
              onClick={() => setNotice(null)}
            >
              Tutup
            </button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Tabs
        items={TAB_ITEMS}
        value={tab}
        onValueChange={(id) => setTab(id as FinanceTab)}
        idPrefix="keuangan"
        className="grid grid-cols-4 border-b border-border/80 sm:flex sm:gap-2"
      >
        <div {...getTabPanelProps("keuangan", "catatan", tab === "catatan")}>
          <div className="flex flex-col gap-5">
            <TransactionPanel
              userId={session.userId}
              localToday={localToday}
              periodRange={periodRange}
              onNotice={setNotice}
            />
            <KaryaImportPanel
              userId={session.userId}
              localToday={localToday}
              onNotice={setNotice}
            />
          </div>
        </div>
        <div {...getTabPanelProps("keuangan", "utang", tab === "utang")}>
          <DebtPanel
            userId={session.userId}
            localToday={localToday}
            onNotice={setNotice}
          />
        </div>
        <div {...getTabPanelProps("keuangan", "tujuan", tab === "tujuan")}>
          <GoalPanel
            userId={session.userId}
            localToday={localToday}
            onNotice={setNotice}
          />
        </div>
        <div {...getTabPanelProps("keuangan", "gajian", tab === "gajian")}>
          <PaydayPanel
            userId={session.userId}
            onNotice={setNotice}
            enabled={enabled && tab === "gajian"}
          />
        </div>
      </Tabs>
    </div>
  );
}
