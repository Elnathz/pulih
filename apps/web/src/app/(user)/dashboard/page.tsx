import Link from "next/link";
import { HelpCta } from "@/components/shared/help-cta";
import { UnavailableState } from "@/components/shared/unavailable-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatIdr } from "@/lib/format";
import { MOCK_DASHBOARD_PREVIEW } from "@/lib/mocks/shell-mocks";

export default function DashboardPage() {
  const preview = MOCK_DASHBOARD_PREVIEW.data;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Badge variant="outline" className="w-fit">
          Pratinjau sintetis WBS 2.10
        </Badge>
        <h2 className="text-2xl font-semibold tracking-tight">
          Ringkasan pemulihan
        </h2>
        <p className="text-sm text-muted-foreground">
          Kerangka dashboard pemulihan WBS 1.6. Nama samaran tampil di panel
          samping dari profil akunmu. Data ringkasan dan rekomendasi harian
          nyata disambungkan pada WBS 2.10.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        <Card className="md:col-span-8">
          <CardHeader>
            <CardTitle>Langkah hari ini</CardTitle>
            <CardDescription>{preview.nextActionLabel}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <HelpCta label="Saya butuh Jeda" />
            <Button asChild variant="outline">
              <Link href="/check-in">Buka kerangka Nyala</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="md:col-span-4">
          <CardHeader>
            <CardTitle>Ringkasan check-in</CardTitle>
            <CardDescription>{preview.selfReportNotice}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 text-sm">
            <p>
              Streak check-in: <strong>{preview.checkinStreak} hari</strong>
            </p>
            <p>
              Bebas judi (laporan sendiri):{" "}
              <strong>{preview.confirmedNoStreak} hari</strong>
            </p>
            <p className="tabular-nums-idr text-muted-foreground">
              Contoh alokasi tujuan: {formatIdr(preview.sampleBudgetIdr)}
            </p>
          </CardContent>
        </Card>
      </div>

      <UnavailableState
        title="Integrasi dashboard pemulihan menunggu modul terkait"
        description="Agregasi Nyala, tren dorongan, dan rekomendasi harian disiapkan pada WBS 2.9 dan WBS 2.10."
        badgeLabel="Menunggu WBS 2.10"
        wbsRef="WBS 2.10 · F10"
      />
    </div>
  );
}
