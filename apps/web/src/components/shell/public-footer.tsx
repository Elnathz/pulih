import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-muted/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-md flex-col gap-2">
          <p className="text-base font-semibold text-foreground">Pulih</p>
          <p className="text-sm text-muted-foreground">
            Masa depan bukan taruhan. Pulih adalah pendamping pemulihan dan{" "}
            <em>digital wellbeing</em>, bukan layanan terapi klinis maupun dompet digital.
          </p>
        </div>

        <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link
            href="/edukasi"
            className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground"
          >
            Kenali Judol
          </Link>
          <Link
            href="/skrining"
            className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground"
          >
            Kenali Diri
          </Link>
          <Link
            href="/jeda"
            className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground"
          >
            Jeda
          </Link>
          <Link
            href="/bantuan"
            className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground"
          >
            Bantuan Resmi
          </Link>
          <Link
            href="/ketentuan"
            className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground"
          >
            Ketentuan Layanan
          </Link>
          <Link
            href="/privasi"
            className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground"
          >
            Kebijakan Privasi
          </Link>
        </nav>
      </div>
    </footer>
  );
}
