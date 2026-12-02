"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getTriggerMeta, type InterventionSession } from "./constants";

interface JedaSessionHistoryProps {
  sessions: InterventionSession[];
  isLoading: boolean;
  isError: boolean;
}

function formatSessionTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

/** Compact owner-only list of recent saved Jeda sessions (`GET /interventions/sessions`). */
export function JedaSessionHistory({
  sessions,
  isLoading,
  isError,
}: JedaSessionHistoryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Riwayat Jeda terakhirmu</CardTitle>
        <CardDescription>
          Hanya tampil karena kamu masuk dan pernah menyimpan sesi secara sadar.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Memuat riwayat Jeda...</p>
        ) : isError ? (
          <p className="text-sm text-muted-foreground">
            Riwayat Jeda sedang tidak dapat dimuat. Panduan Jeda tetap bisa dipakai penuh.
          </p>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada sesi Jeda yang tersimpan.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {sessions.map((session) => {
              const trigger = getTriggerMeta(session.triggerCode);
              return (
                <li
                  key={session.id}
                  className="flex flex-col gap-1.5 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {trigger.label}
                      </span>
                      {session.skippedSteps ? (
                        <Badge variant="outline">Langkah dilewati</Badge>
                      ) : (
                        <Badge variant="secondary">
                          {session.chosenActions.length} tindakan dipilih
                        </Badge>
                      )}
                      {session.highDistress ? (
                        <Badge variant="destructive">Dorongan berat</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatSessionTimestamp(session.createdAt)}
                      {session.beforeLevel !== null
                        ? ` · Awal: ${session.beforeLevel}/10`
                        : ""}
                      {session.afterLevel !== null
                        ? ` · Sesudah: ${session.afterLevel}/10`
                        : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
