"use client";

import * as React from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Keuangan · Buku Catatan Privat
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Catat pemasukan dan pengeluaranmu sendiri, pantau sisa pokok utang,
          dan atur tujuan dana. Ini buku catatan manual, bukan saldo bank atau
          dompet digital.
        </p>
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
          <AlertDescription className="flex items-start justify-between gap-3">
            <span>{notice}</span>
            <button
              type="button"
              className="shrink-0 text-xs font-medium text-muted-foreground underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
      >
        <div {...getTabPanelProps("keuangan", "catatan", tab === "catatan")}>
          <div className="flex flex-col gap-6">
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
