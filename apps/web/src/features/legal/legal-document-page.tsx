import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { RoughHighlight } from "@/components/shared/rough-highlight";
import { SoftDisclosure } from "@/components/shared/soft-entrance";
import { LEGAL_CONTACT_EMAIL, type LegalDocumentContent } from "./legal-documents";

interface LegalDocumentViewProps {
  document: LegalDocumentContent;
}

const publicCopy = {
  privasi: {
    title: "Privasi dan keamanan",
    intro: "Untuk mencoba demo Pulih, pakai nama samaran dan data contoh. Gunakan email yang bisa kamu akses untuk verifikasi dan pemulihan akun.",
    readFull: "Baca kebijakan lengkap",
    answers: [
      {
        question: "Data apa yang disimpan?",
        answer: "Pulih memakai email untuk akunmu. Catatan Nyala dan Keuangan disimpan jika kamu mengisinya. Jawaban refleksi anonim tetap di perangkatmu.",
      },
      {
        question: "Siapa yang bisa melihatnya?",
        answer: "Emailmu tidak tampil di Ruang Cerita. Mitra Karya tidak bisa melihat check-in atau catatan keuanganmu. Moderator hanya melihat kiriman dan laporan yang perlu ditinjau.",
      },
      {
        question: "Bagaimana cara menghapus data?",
        answer: "Hubungi tim Pulih untuk meminta salinan atau penghapusan data akun. Tim akan memastikan akun itu milikmu. Jangan sertakan kata sandi, kode verifikasi, atau catatan pribadi.",
      },
    ],
    action: { href: `mailto:${LEGAL_CONTACT_EMAIL}`, label: "Hubungi tim Pulih" },
  },
  ketentuan: {
    title: "Ketentuan penggunaan",
    intro: "Pulih mendampingi kamu yang ingin mengurangi atau berhenti dari judi online. Kamu bisa mencoba Jeda dan membaca artikel tanpa membuat akun.",
    readFull: "Baca ketentuan lengkap",
    answers: [
      {
        question: "Siapa yang bisa pakai Pulih?",
        answer: "Akun Pulih untuk pengguna berusia 18 tahun ke atas. Saat mendaftar, gunakan email yang bisa kamu akses dan pilih nama samaran.",
      },
      {
        question: "Bantuan apa yang tersedia?",
        answer: "Jeda memberi panduan singkat saat muncul dorongan berjudi. Untuk konsultasi atau perawatan, gunakan kanal bantuan resmi. Kamu tetap bisa memakai Jeda dan membuka rujukan jika sempat berjudi lagi.",
      },
      {
        question: "Apa yang perlu diperhatikan saat mencoba demo?",
        answer: "Gunakan data contoh. Hindari memasukkan identitas, kondisi kesehatan, nomor rekening, atau bukti pembayaran asli. Pekerjaan Karya di demo menggunakan simulasi tanpa uang sungguhan.",
      },
    ],
    action: { href: "/bantuan", label: "Lihat bantuan resmi" },
  },
} as const;

const linkClass = "inline-flex min-h-11 items-center rounded-sm font-medium text-warm-cta underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function DocumentContents({ sections }: { sections: LegalDocumentContent["sections"] }) {
  return (
    <nav aria-label="Daftar isi">
      <ul>
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="flex min-h-11 items-center rounded-md px-3 py-2 text-sm leading-snug underline-offset-4 hover:bg-muted hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {section.heading}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function LegalDocumentView({ document }: LegalDocumentViewProps) {
  const copy = publicCopy[document.slug];
  const [first, second, actionAnswer] = copy.answers;

  return (
    <article className="mx-auto flex max-w-6xl min-w-0 flex-col gap-8 sm:gap-10">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div className="min-w-0 max-w-2xl space-y-3">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">
            {copy.title}
          </h1>
          <p className="max-w-[60ch] text-justify text-base leading-relaxed hyphens-auto sm:text-lg">{copy.intro}</p>
        </div>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">
            Berlaku sejak {document.effectiveDate}
          </p>
          <a href="#dokumen-lengkap" className={linkClass}>{copy.readFull}</a>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid gap-6 rounded-xl bg-card p-5 sm:grid-cols-2 sm:gap-8 sm:p-7">
          {[first, second].map(({ question, answer }) => (
            <section key={question} className="min-w-0">
              <h2 className="mb-2 text-lg leading-snug font-semibold sm:text-xl">{question}</h2>
              <p className="text-justify text-base leading-relaxed hyphens-auto">{answer}</p>
            </section>
          ))}
        </div>
        <section className="min-w-0 rounded-xl bg-secondary p-5 sm:p-7">
          <h2 className="mb-2 text-lg leading-snug font-semibold sm:text-xl">{actionAnswer.question}</h2>
          <p className="text-justify text-base leading-relaxed hyphens-auto">{actionAnswer.answer}</p>
          <Link href={copy.action.href} className={linkClass}>
            {copy.action.label}
          </Link>
        </section>
      </div>

      <section aria-labelledby="dokumen-lengkap" className="space-y-5">
        <h2 id="dokumen-lengkap" tabIndex={-1} className="scroll-mt-28 text-2xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-3xl">
          <RoughHighlight iterations={1} strokeWidth={2} animationDuration={380} delayMs={0}>
            {document.title}
          </RoughHighlight>
        </h2>

        <SoftDisclosure
          className="group rounded-lg bg-card lg:hidden"
          contentClassName="px-2 pb-3"
          summary={(
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
              Daftar isi
              <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-muted-foreground group-open:rotate-180 motion-safe:transition-transform motion-safe:duration-150" />
            </summary>
          )}
        >
          <DocumentContents sections={document.sections} />
        </SoftDisclosure>

        <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start xl:gap-10">
          <div className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:p-1">
            <p className="mb-2 px-3 text-base font-semibold">Daftar isi</p>
            <DocumentContents sections={document.sections} />
          </div>
          <div className="min-w-0 rounded-xl bg-card p-5 sm:p-8">
            <div className="max-w-[65ch] space-y-3 border-b border-border pb-6">
              <p className="text-sm leading-relaxed text-muted-foreground">{document.statusNote}</p>
              <p className="text-justify leading-relaxed hyphens-auto">{document.intro}</p>
            </div>
            <div className="max-w-[65ch] divide-y divide-border">
              {document.sections.map((section) => (
                <section
                  key={section.id}
                  aria-labelledby={section.id}
                  className="flex flex-col gap-4 py-6 last:pb-0"
                >
                  <h3
                    id={section.id}
                    tabIndex={-1}
                    className="scroll-mt-28 rounded-sm text-xl leading-snug font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-2xl"
                  >
                    {section.heading}
                  </h3>

                  {section.paragraphs?.map((paragraph) => (
                    <p key={paragraph} className="wrap-break-word text-justify text-base leading-relaxed hyphens-auto">
                      {paragraph}
                    </p>
                  ))}

                  {section.bullets ? (
                    <ul className="list-disc space-y-2 pl-5 text-base leading-relaxed marker:text-muted-foreground">
                      {section.bullets.map((item) => (
                        <li key={item} className="wrap-break-word">{item}</li>
                      ))}
                    </ul>
                  ) : null}

                  {section.orderedItems ? (
                    <ol className="list-decimal space-y-4 pl-5 text-base leading-relaxed marker:text-muted-foreground">
                      {section.orderedItems.map((group) => (
                        <li key={group.title} className="space-y-1.5">
                          <p className="font-semibold">{group.title}</p>
                          <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
                            {group.details.map((detail) => (
                              <li key={detail} className="wrap-break-word">{detail}</li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ol>
                  ) : null}

                  {section.note ? (
                    <p className="rounded-r-md border-l-2 border-warm-cta/40 bg-muted px-4 py-3 text-justify text-base leading-relaxed hyphens-auto">
                      {section.note}
                    </p>
                  ) : null}
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        <Link href={document.siblingHref} className={linkClass}>{document.siblingLabel}</Link>
      </footer>
    </article>
  );
}
