import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function ArticleNotFound() {
  return (
    <EmptyState
      title="Artikel tidak tersedia"
      description="Artikel ini belum terbit, sudah diarsipkan, atau alamatnya salah."
      action={
        <Button asChild>
          <Link href="/edukasi">Lihat semua artikel</Link>
        </Button>
      }
    />
  );
}