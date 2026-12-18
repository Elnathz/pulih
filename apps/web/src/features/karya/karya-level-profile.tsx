"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { LottieAnimation } from "@/components/shared/lottie-animation";
import { RoughHighlight } from "@/components/shared/rough-highlight";
import successAnimation from "@/components/shared/lottie-assets/pulih-success-check.json";
import { ApiClientError } from "@/lib/api/client";
import { formatIdr } from "./constants";
import { useKaryaLevel, useKaryaLevelVisibility } from "./karya-api";

export function KaryaLevelProfile({ userId }: { userId: string | null }) {
  const levelQuery = useKaryaLevel(userId);
  const visibility = useKaryaLevelVisibility(userId);
  const level = levelQuery.data;

  if (!userId || (levelQuery.error instanceof ApiClientError && levelQuery.error.status === 404)) return null;

  const nextGoal = level?.nextLevelDays;

  return (
    <section aria-labelledby="karya-level-title" className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="grid gap-5 bg-primary/5 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-7">
        <div>
          <h2 id="karya-level-title" className="text-sm font-semibold text-primary">Tingkat Karya</h2>
          {level ? (
            <>
              <p className="mt-2 text-3xl font-semibold tracking-tight">
                <RoughHighlight strokeWidth={2} iterations={1}>
                  {level.level ? `Tingkat ${level.level}` : "Mulai dari Nyala"}
                </RoughHighlight>
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                {level.maximumRewardIdr
                  ? `Bisa mengambil pekerjaan berbayar hingga ${formatIdr(level.maximumRewardIdr)} per pekerjaan.`
                  : "Ambil pekerjaan setelah mencatat check-in pada 3 hari berbeda."}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground" role="status">
              {levelQuery.isError ? "Tingkat Karya belum bisa dimuat." : "Memuat tingkat Karya..."}
            </p>
          )}
        </div>
        {level && level.level > 0 && (
          <LottieAnimation animationData={successAnimation} loop={false} staticFrame={42} className="size-16 justify-self-start sm:size-24" />
        )}
      </div>
      {level ? (
        <div className="grid gap-5 p-5 sm:p-7">
          {nextGoal ? (
            <div className="space-y-2">
              <label htmlFor="karya-level-progress" className="block text-sm font-medium">
                {level.checkinDays} dari {nextGoal} hari check-in untuk tingkat berikutnya
              </label>
              <progress id="karya-level-progress" className="block h-2 w-full overflow-hidden rounded-full accent-primary" value={level.checkinDays} max={nextGoal} />
              <Button asChild variant="link" className="min-h-11 px-0">
                <Link href="/check-in">Buka Nyala <ArrowUpRight aria-hidden="true" /></Link>
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{level.checkinDays} hari check-in tercatat.</p>
          )}
          <div className="border-t border-border pt-4">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
              <Checkbox
                checked={visibility.isPending ? visibility.variables : level.showInCommunity}
                onChange={(event) => visibility.mutate(event.target.checked)}
                disabled={visibility.isPending}
                aria-describedby="karya-level-visibility-help"
              />
              Tampilkan tingkat saya di Ruang Cerita
            </label>
            <p id="karya-level-visibility-help" className="mt-2 text-sm text-muted-foreground">
              Hanya nama tingkat yang tampil di samping nama samaranmu. Jumlah hari dan batas tarif tetap privat.
            </p>
            {visibility.isPending && (
              <p role="status" className="mt-2 text-sm text-muted-foreground">Menyimpan pilihan...</p>
            )}
            {visibility.isError && (
              <p role="alert" className="mt-2 text-sm text-destructive">Pilihan belum tersimpan. Coba lagi.</p>
            )}
          </div>
        </div>
      ) : levelQuery.isError && (
        <Button variant="link" className="m-3 min-h-11" onClick={() => void levelQuery.refetch()}>Coba lagi</Button>
      )}
    </section>
  );
}
