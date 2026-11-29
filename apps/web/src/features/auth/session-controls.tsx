import Link from "next/link";
import { Button } from "@/components/ui/button";

interface SessionControlsProps {
  /** Authenticated profile once WBS 1.8 lands; null means signed out. */
  pseudonym: string | null;
  /** Collapses to icon-free compact rows inside the mobile drawer. */
  compact?: boolean;
}

/**
 * Sign-in / sign-out controls for the app shell (PRD FR-00.1).
 * Sign out stays disabled until Supabase Auth exists (WBS 1.8), so the shell
 * never offers an action that cannot work (AGENTS 9).
 */
export function SessionControls({ pseudonym, compact }: SessionControlsProps) {
  if (!pseudonym) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-xs text-muted-foreground">
          Belum ada sesi aktif.
        </p>
        <div className={compact ? "flex flex-col gap-2" : "flex flex-wrap gap-2"}>
          <Button asChild size="sm" className="w-full">
            <Link href="/login">Masuk</Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="w-full">
            <Link href="/register">Daftar</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="truncate text-sm font-medium text-foreground">
        {pseudonym}
      </p>
      <Button size="sm" variant="outline" className="w-full" disabled>
        Keluar (menunggu WBS 1.8)
      </Button>
    </div>
  );
}