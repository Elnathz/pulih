# Audit Copy Non-Klinis, Instrumen Skrining, Bantuan Resmi, dan Privasi (WBS 2.12 / Gate G02)

Tanggal: 6 Desember 2026
PIC: Satria (`dev-satria`)
Handoff ke: Farros (`dev-eln`, penguncian Gate G02 di `docs/decisions.md` dan penutupan WBS 2.7) dan Iqbal (`dev-iqbal`, tindak lanjut 1 catatan minor copy `/bantuan`)
Status: Selesai audit terhadap `develop` (`f512d52`), mengunci Jalur B (`REFLECTION_ONLY`) sesuai konfirmasi Issue #51
Acuan: `PRD.md` (`F03`, `F06 FR-06.1`, `F09`, `F11`, bagian 8), `TDD.md` (bagian 4.3, 5.1, 8.1, dan 11 `T06`/`T09`/`T11`), `AGENTS.md` (bagian 0 dan 9), `D-024`, `D-026`, `D-027`, serta GitHub Issue #51

---

## 1. Keputusan Resmi Gate G02 (`WBS 2.7` dan `WBS 2.12`)

Hingga batas keputusan keras **6 Desember 2026**, belum ada catatan tinjauan maupun persetujuan tertulis dari psikolog berizin untuk terjemahan Bahasa Indonesia PGSI 9 item beserta 4 rentang interpretasi non-diagnostiknya.

Sesuai `PRD.md` F09, `AGENTS.md` bagian 0 dan 9, serta konfirmasi tertulis pada GitHub Issue #51:

1. Rilis lomba TECHCOMFEST 2027 (batas submit 18 Desember 2026) **resmi dikunci pada Jalur B (`REFLECTION_ONLY`)** tanpa skor numerik dan tanpa simpan skor klinis (`apps/api/src/modules/screening/screening.controller.ts`, PR #18 dan PR #22).
2. Seluruh panduan Jeda tetap membawa penanda eksplisit `guidanceScope: NON_CLINICAL_SELF_HELP` dan `clinicalReviewed: false` (`D-026`).
3. Tidak ada klaim diagnosis, terapi, kelayakan klinis, atau persetujuan profesional yang dikarang di UI, dokumentasi, maupun video demo.

---

## 2. Inventaris dan Hasil Audit Copy Aktual di `develop`

Audit dilakukan langsung terhadap berkas sumber aktual di `develop`, bukan terhadap asumsi draf lama.

| Area (`WBS 2.12.1`) | Berkas sumber yang diaudit | Kriteria produk (`PRD` / `AGENTS 9`) | Status | Temuan dan tindak lanjut |
|---|---|---|---|---|
| 6 pertanyaan refleksi `/skrining` | `apps/web/src/features/screening/constants.ts` (L24-239) dan `apps/api/src/modules/screening/screening.controller.ts` | Tanpa skor/cutoff klinis, bebas item SOGS/PGSI berhak cipta, anonim 0 request/storage, bahasa netral, rujukan `Healing119` | **Lulus** | `SCREENING_NON_CLINICAL_NOTICE`, `SCREENING_PRIVACY_GUARANTEE`, 6 prompt refleksi orisinal, dan rujukan `DEFAULT`/`EMPHASIZED_SCREENING_REFERRAL` seluruhnya sesuai. |
| 5 panduan bantu diri `/jeda` | `apps/web/src/features/intervention/constants.ts` (L26-343), `apps/api/src/modules/intervention/intervention-rules.ts`, dan migrasi `20261201013000_intervention_jeda` | Non-klinis (`clinicalReviewed: false`), langkah opsional, sumber resmi HTTPS, tidak menawarkan Karya saat distres tinggi (`>= 8`), tetap jalan luring | **Lulus** | `INTERVENTION_DISCLAIMER`, 5 pemicu (`MONEY_STRESS`..`OTHER`), ambang `8`, `evaluateKaryaEligibility`, dan fallback statis seluruhnya sesuai `D-026`. |
| Copy kekambuhan (relapse) Nyala | `apps/web/src/features/recovery/constants.ts` (L16-42) dan `apps/web/src/features/public/official-help.ts` (L115-119) | Netral, tidak menghakimi, tidak mencabut milestone/akses, tidak memakai narasi hukuman | **Lulus** | Opsi `YES` (`"Sempat berjudi"`) memuat deskripsi suportif (`"Dicatat jujur untuk pemulihan; pencapaianmu tetap aman dan bantuan Jeda selalu terbuka."`). |
| Direktori bantuan resmi `/bantuan` | `apps/web/src/features/public/help-directory.tsx` (L26-210) dan `apps/web/src/features/public/official-help.ts` (L31-72) | `Healing119` sebagai dukungan krisis/kesehatan jiwa (bukan klinik judi), jam operasional jujur tanpa janji 24 jam palsu, kanal `AduanKonten`, `CekRekening`, `Sikapi Uangmu` valid | **Lulus dengan 1 catatan minor** | `official-help.ts` L37-38 sudah jujur menyatakan jam operasional `Healing119` mengikuti penyelenggara. **Catatan minor untuk Iqbal**: di `help-directory.tsx` L35, frasa `"kapan pun dibutuhkan"` berpotensi terbaca seperti janji 24 jam (`PRD FR-06.1`); sarankan ubah menjadi `"Bantuan resmi dan rujukan tepercaya saat kamu membutuhkannya."` dan tampilkan `healingChannel.summary` pada kartu utama `Healing119`. |
| Privacy copy & Ketentuan Layanan (`/privasi`, `/ketentuan`) | `apps/web/src/features/legal/legal-documents.ts` (versi `2026-11-30-v1`) | Selaras UU PDP, penanda demo TECHCOMFEST 2027 data sintetis, tanpa klaim E2EE, daftar penyedia sesuai `D-027` (Supabase, Brevo, VPS DEPA, Cloudflare), tanpa escrow/dompet | **Lulus dengan 2 catatan minor pra-M5** | Isi utama sudah lengkap dan akurat. **Catatan minor pra-rilis M5**: (1) ubah `statusNote` L34 dan L147 dari `"Draf untuk review tim"` saat aktivasi produksi; (2) bila diterbitkan versi baru (`v2`), selaraskan butir Jeda di `TERMS_DOCUMENT` L55 agar eksplisit mencerminkan `D-026` (`NON_CLINICAL_SELF_HELP`, `clinicalReviewed: false`). |

---

## 3. Verifikasi Daftar Saluran Resmi (`/bantuan`)

| Saluran | Penyelenggara | URL resmi | Cakupan jujur |
|---|---|---|---|
| `Healing119` | Kementerian Kesehatan RI | `https://healing119.id/` | Dukungan kesehatan jiwa resmi; jam operasional mengikuti penyelenggara (bukan janji 24 jam, bukan klinik khusus judi). |
| `AduanKonten` | Kementerian Komunikasi dan Digital RI | `https://aduankonten.id/` | Kanal resmi pelaporan situs, tautan, atau promosi judi online. |
| `CekRekening` | Kementerian Komunikasi dan Digital RI | `https://cekrekening.id/` | Kanal resmi pengecekan dan pelaporan rekening terindikasi ilegal. |
| `Sikapi Uangmu` | Otoritas Jasa Keuangan (OJK) | `https://sikapiuangmu.ojk.go.id/` | Portal edukasi literasi keuangan dan kewaspadaan layanan keuangan ilegal. |

---

## 4. Tindak Lanjut Handoff

- **Farros (`dev-eln`)**: Catat keputusan resmi Gate G02 (`REFLECTION_ONLY` untuk submission 18 Desember 2026, merujuk Issue #51) di `docs/decisions.md` dan tutup `WBS 2.7` sebagai jalur fallback resmi.
- **Iqbal (`dev-iqbal`)**: Rapikan catatan minor non-blocking pada `apps/web/src/features/public/help-directory.tsx` (melunakkan frasa `"kapan pun dibutuhkan"` dan menampilkan `healingChannel.summary` pada kartu utama `Healing119`) saat PR perbaikan UI berikutnya.
- **Satria (`dev-satria`)**: Masukkan verifikasi visual copy di atas ke pengecekan final Design QA (WBS 4.11) dan pastikan narasi video demo 90 detik (WBS 7.4) menjelaskan alasan keselamatan di balik mode `REFLECTION_ONLY`.
