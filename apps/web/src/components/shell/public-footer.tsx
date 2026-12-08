import Link from "next/link";
import { PulihMark } from "@/components/shared/pulih-mark";
import { OFFICIAL_HELP_CHANNELS } from "@/features/public/official-help";

const GUIDE_LINKS = [
  { href: "/jeda", label: "Panduan Jeda" },
  { href: "/check-in", label: "Nyala (Rutinitas Harian)" },
  { href: "/karya", label: "Karya (Peluang Sah)" },
  { href: "/keuangan", label: "Keuangan Manual Privat" },
] as const;

const PRIVACY_LINKS = [
  { href: "/privasi", label: "Kebijakan Privasi" },
  { href: "/ketentuan", label: "Ketentuan Layanan" },
  { href: "/#privasi-etika", label: "Prinsip Tanpa Penghakiman" },
] as const;

// 44px on touch keeps a comfortable target. On desktop 28px matches the tight
// link rhythm of typical government portals while staying above the WCAG
// 2.5.8 minimum of 24px.
const FOOTER_LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-sm text-primary-foreground/80 transition-colors hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:min-h-7";

export function PublicFooter() {
  return (
    <footer className="bg-primary text-primary-foreground [--ring:var(--primary-foreground)]">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-12 sm:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="flex flex-col gap-3 md:col-span-4">
            <div className="flex items-center gap-2.5">
              <PulihMark variant="inverse" className="size-8" />
              <p className="font-display text-xl font-medium">Pulih</p>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-primary-foreground/80">
              Ruang pendamping digital yang tenang, privat, dan tanpa
              penghakiman untuk membantu individu dewasa di Indonesia
              memulihkan kendali diri, keuangan, dan produktivitas.
            </p>
          </div>

          <div className="flex flex-col gap-2 md:col-span-3">
            <p className="text-sm font-semibold text-primary-foreground/70">
              Panduan &amp; Alat
            </p>
            <nav aria-label="Tautan panduan" className="flex flex-col text-sm">
              {GUIDE_LINKS.map((item) => (
                <Link key={item.href} href={item.href} className={FOOTER_LINK_CLASS}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex flex-col gap-2 md:col-span-3">
            <p className="text-sm font-semibold text-primary-foreground/70">
              Bantuan Resmi
            </p>
            <nav aria-label="Kanal bantuan resmi" className="flex flex-col text-sm">
              {OFFICIAL_HELP_CHANNELS.map((channel) => (
                <a
                  key={channel.id}
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={FOOTER_LINK_CLASS}
                >
                  {channel.name}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex flex-col gap-2 md:col-span-2">
            <p className="text-sm font-semibold text-primary-foreground/70">
              Privasi &amp; Keamanan
            </p>
            <nav aria-label="Tautan privasi dan keamanan" className="flex flex-col text-sm">
              {PRIVACY_LINKS.map((item) => (
                <Link key={item.href} href={item.href} className={FOOTER_LINK_CLASS}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-foreground/15 pt-6 text-xs text-primary-foreground/75">
          <p>© 2026 Pulih Indonesia. Seluruh hak cipta dilindungi.</p>
          <p>Diperuntukkan bagi pengguna dewasa (18+).</p>
        </div>
      </div>
    </footer>
  );
}
