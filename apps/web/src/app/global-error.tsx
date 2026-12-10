"use client";

import * as React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const headingRef = React.useRef<HTMLHeadingElement | null>(null);
  React.useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#fcf9f2",
          color: "#1c1c18",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        <header
          style={{
            borderBottom: "1px solid #dcdad3",
            backgroundColor: "#fcf9f2",
            padding: "16px 20px",
          }}
        >
          <div
            style={{
              maxWidth: 1280,
              margin: "0 auto",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <Link
              href="/"
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: "#184735",
                textDecoration: "none",
              }}
            >
              Pulih
            </Link>
            <Link
              href="/jeda"
              style={{
                display: "inline-flex",
                alignItems: "center",
                minHeight: 44,
                padding: "0 16px",
                borderRadius: 10,
                backgroundColor: "#8e4a1f",
                color: "#ffffff",
                fontSize: 14,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Butuh Jeda
            </Link>
          </div>
        </header>

        <main
          id="konten"
          tabIndex={-1}
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "32px 16px",
          }}
        >
          <section
            role="alert"
            aria-live="assertive"
            style={{
              width: "100%",
              maxWidth: 640,
              borderRadius: 12,
              border: "1px solid #dcdad3",
              borderLeft: "4px solid #b3261e",
              backgroundColor: "#ffffff",
              padding: "28px 24px",
            }}
          >
            <p
              style={{
                margin: "0 0 8px",
                fontSize: 12,
                fontWeight: 600,
                color: "#b3261e",
              }}
            >
              Kendala sementara
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              style={{
                margin: "0 0 12px",
                fontSize: 24,
                fontWeight: 600,
                lineHeight: 1.3,
                color: "#1c1c18",
              }}
            >
              Halaman ini belum bisa dibuka
            </h1>
            <p
              style={{
                margin: "0 0 24px",
                fontSize: 15,
                lineHeight: 1.6,
                color: "#5c5c54",
              }}
            >
              Terjadi kendala saat menyiapkan tampilan halaman. Coba muat ulang
              halaman, atau kembali ke beranda.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              <button
                type="button"
                onClick={reset}
                style={{
                  minHeight: 44,
                  padding: "0 18px",
                  borderRadius: 10,
                  border: "none",
                  backgroundColor: "#184735",
                  color: "#ffffff",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Coba lagi
              </button>
              <Link
                href="/"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: 44,
                  padding: "0 18px",
                  borderRadius: 10,
                  border: "1px solid #dcdad3",
                  backgroundColor: "#ffffff",
                  color: "#1c1c18",
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Kembali ke Beranda
              </Link>
              <Link
                href="/jeda"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: 44,
                  padding: "0 18px",
                  borderRadius: 10,
                  backgroundColor: "#8e4a1f",
                  color: "#ffffff",
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Butuh Jeda
              </Link>
            </div>
            <nav
              aria-label="Tautan bantuan cepat"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 16,
                marginTop: 20,
                fontSize: 14,
              }}
            >
              <Link
                href="/edukasi"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: 44,
                  color: "#184735",
                  fontWeight: 600,
                }}
              >
                Kenali Judol
              </Link>
              <Link
                href="/bantuan"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: 44,
                  color: "#184735",
                  fontWeight: 600,
                }}
              >
                Bantuan Resmi
              </Link>
            </nav>
          </section>
        </main>

        <footer
          style={{
            backgroundColor: "#184735",
            color: "#ffffff",
            padding: "24px 20px",
            fontSize: 13,
          }}
        >
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            Pulih · Ruang pendamping digital yang tenang dan tanpa penghakiman.
          </div>
        </footer>
      </body>
    </html>
  );
}
