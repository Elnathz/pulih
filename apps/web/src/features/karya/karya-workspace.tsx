"use client";

import * as React from "react";
import { Briefcase } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/use-session";
import { JobCard } from "./job-card";
import { JobFilters } from "./job-filters";
import { KaryaSkillsPanel } from "./karya-skills-panel";
import {
  karyaErrorMessage,
  useKaryaJobs,
  useKaryaSkills,
  type KaryaJobFilters,
} from "./karya-api";

/**
 * Karya listing (`WBS 4.5.1`, PRD F04 FR-04.1). Shows only what the API marks
 * as open and funded; the sandbox and non-escrow labels come from the backend.
 */
export function KaryaWorkspace() {
  const session = useSession();
  const userId = session.userId;
  const enabled = session.status === "masuk" && Boolean(userId);

  const [filters, setFilters] = React.useState<KaryaJobFilters>({});
  // Search draft lives here too so "Hapus filter" clears the input as well.
  const [query, setQuery] = React.useState("");

  const skillsQuery = useKaryaSkills(userId, enabled);
  const jobsQuery = useKaryaJobs(userId, filters, enabled);

  const jobs = React.useMemo(
    () => jobsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [jobsQuery.data],
  );

  if (session.loading) {
    return <LoadingState label="Menyiapkan Karya..." />;
  }

  if (!enabled) {
    return (
      <ErrorState
        title="Sesi akun belum aktif"
        description="Masuk ke akunmu terlebih dahulu untuk melihat pekerjaan dari mitra terverifikasi."
      />
    );
  }

  const hasFilters =
    Boolean(filters.q) || Boolean(filters.skillCode) || Boolean(filters.demoOnly);

  function resetFilters() {
    setQuery("");
    setFilters({});
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Karya"
        description="Pekerjaan sah dari mitra terverifikasi dengan tarif tetap. Pembayaran langsung di luar Pulih, tanpa dompet atau escrow."
      />

      <KaryaSkillsPanel
        userId={userId}
        skills={skillsQuery.data ?? []}
        enabled={enabled}
      />

      <JobFilters
        skills={skillsQuery.data ?? []}
        filters={filters}
        query={query}
        onQueryChange={setQuery}
        onChange={setFilters}
        disabled={jobsQuery.isFetching && jobs.length === 0}
      />

      {skillsQuery.isError ? (
        <p
          className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
          role="status"
        >
          Daftar keterampilan gagal dimuat, jadi filter keterampilan belum bisa
          dipakai. Pekerjaan tetap bisa dilihat.
        </p>
      ) : null}

      {jobsQuery.isLoading ? (
        <LoadingState label="Memuat pekerjaan..." rows={4} />
      ) : jobsQuery.isError ? (
        <ErrorState
          title="Pekerjaan gagal dimuat"
          description={karyaErrorMessage(jobsQuery.error)}
          onRetry={() => void jobsQuery.refetch()}
        />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
          title={hasFilters ? "Tidak ada pekerjaan yang cocok" : "Belum ada pekerjaan"}
          description={
            hasFilters
              ? "Coba kata kunci lain, keterampilan lain, atau matikan filter sandbox."
              : "Pekerjaan tampil setelah mitra terverifikasi dan pendanaannya jelas. Cek lagi nanti."
          }
          action={
            hasFilters ? (
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={resetFilters}
              >
                Hapus filter
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid list-none gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <li key={job.id} className="min-w-0">
              <JobCard job={job} />
            </li>
          ))}
        </ul>
      )}

      {jobsQuery.hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          disabled={jobsQuery.isFetchingNextPage}
          onClick={() => void jobsQuery.fetchNextPage()}
        >
          {jobsQuery.isFetchingNextPage ? "Memuat..." : "Muat pekerjaan lain"}
        </Button>
      ) : null}

      {jobs.length > 0 ? (
        <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
          {jobs[0]?.nonEscrowNotice ||
            "Pembayaran dilakukan langsung oleh mitra di luar Pulih, bukan saldo dompet digital atau escrow."}
        </p>
      ) : null}
    </div>
  );
}
