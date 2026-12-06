import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { KeuanganWorkspace } from "@/features/finance/keuangan-workspace";

/**
 * Protected finance route (`WBS 4.10`, `PRD F05`). The workspace reads the
 * client clock for its default date range, so it is wrapped in `Suspense` to
 * keep that read out of the static prerender (`cacheComponents`).
 */
export default function KeuanganPage() {
  return (
    <Suspense fallback={<LoadingState label="Memuat catatan keuangan..." />}>
      <KeuanganWorkspace />
    </Suspense>
  );
}
