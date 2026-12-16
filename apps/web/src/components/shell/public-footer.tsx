import Link from "next/link";
import {
  BookOpen,
  Briefcase,
  Compass,
  ExternalLink,
  FileText,
  Flag,
  Flame,
  Heart,
  HeartHandshake,
  Lock,
  PhoneCall,
  SearchCheck,
  ShieldCheck,
  Wallet,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { PulihMark } from "@/components/shared/pulih-mark";
import { OFFICIAL_HELP_CHANNELS } from "@/features/public/official-help";

const GUIDE_LINKS: ReadonlyArray<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  { href: "/jeda", label: "Panduan Jeda", icon: Wind },
  { href: "/check-in", label: "Nyala (Rutinitas Harian)", icon: Flame },
  { href: "/karya", label: "Karya (Peluang Sah)", icon: Briefcase },
  { href: "/keuangan", label: "Keuangan Manual Privat", icon: Wallet },
];

const PRIVACY_LINKS: ReadonlyArray<{
  href: string;
  label: string;
  icon: LucideIcon;
}> = [
  { href: "/privasi", label: "Kebijakan Privasi", icon: Lock },
  { href: "/ketentuan", label: "Ketentuan Layanan", icon: FileText },
  { href: "/#privasi-etika", label: "Prinsip Tanpa Penghakiman", icon: Heart },
];

const HELP_CHANNEL_ICONS: Record<string, LucideIcon> = {
  healing119: PhoneCall,
  aduankonten: Flag,
  cekrekening: SearchCheck,
  sikapiuangmu: BookOpen,
};

// 44px on touch keeps a comfortable target. On desktop 28px matches the tight
// link rhythm of typical government portals while staying above the WCAG
// 2.5.8 minimum of 24px.
const FOOTER_LINK_CLASS =
  "inline-flex min-h-11 items-center gap-2.5 rounded-sm text-primary-foreground/80 transition-colors hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:min-h-8";

export function PublicFooter() {
  return (
    <footer className="bg-primary text-primary-foreground [--ring:var(--primary-foreground)]">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-12 px-4 py-14 sm:px-8 sm:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.35fr_1fr_0.95fr_1.15fr] lg:gap-10">
          <div className="flex flex-col gap-4">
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

          <div className="flex flex-col gap-4">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary-foreground">
              <Compass className="size-4 text-primary-foreground/75" aria-hidden="true" />
              <span>Panduan &amp; Alat</span>
            </p>
            <nav aria-label="Tautan panduan" className="flex flex-col gap-1.5 text-sm">
              {GUIDE_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} className={FOOTER_LINK_CLASS}>
                    <Icon className="size-4 shrink-0 text-primary-foreground/65" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-4">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary-foreground">
              <HeartHandshake className="size-4 text-primary-foreground/75" aria-hidden="true" />
              <span>Bantuan Resmi</span>
            </p>
            <nav aria-label="Kanal bantuan resmi" className="flex flex-col gap-1.5 text-sm">
              {OFFICIAL_HELP_CHANNELS.map((channel) => {
                const Icon = HELP_CHANNEL_ICONS[channel.id] ?? ShieldCheck;
                return (
                  <a
                    key={channel.id}
                    href={channel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={FOOTER_LINK_CLASS}
                  >
                    <Icon className="size-4 shrink-0 text-primary-foreground/65" aria-hidden="true" />
                    <span>{channel.name}</span>
                    <ExternalLink className="size-3 shrink-0 opacity-60" aria-hidden="true" />
                  </a>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-4">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary-foreground">
              <ShieldCheck className="size-4 text-primary-foreground/75" aria-hidden="true" />
              <span>Privasi &amp; Keamanan</span>
            </p>
            <nav aria-label="Tautan privasi dan keamanan" className="flex flex-col gap-1.5 text-sm">
              {PRIVACY_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} className={FOOTER_LINK_CLASS}>
                    <Icon className="size-4 shrink-0 text-primary-foreground/65" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-foreground/15 pt-7 text-xs text-primary-foreground/75">
          <p>© 2026 Pulih Indonesia. Seluruh hak cipta dilindungi.</p>
        </div>
      </div>
    </footer>
  );
}
