import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/edukasi", label: "Kenali Judol" },
  { href: "/skrining", label: "Kenali Diri" },
  { href: "/jeda", label: "Jeda" },
  { href: "/bantuan", label: "Bantuan Resmi" },
  { href: "/ketentuan", label: "Ketentuan Layanan" },
  { href: "/privasi", label: "Kebijakan Privasi" },
] as const;

const FOOTER_LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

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
          {FOOTER_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className={FOOTER_LINK_CLASS}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
