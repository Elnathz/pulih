# Catatan Validasi Profesional Gate G04 dan Panduan Desain P1 (WBS 5.6 & WBS 5.13)

Tanggal penyusunan: 10 Desember 2026
PIC: Satria (`dev-satria`)
Handoff ke: Farros (`dev-eln`, bukti Gate G04 `WBS 5.6`) dan Iqbal (`dev-iqbal`, kriteria desain & review PR P1 `WBS 5.13`)
Status: **Aktif — mengunci spesifikasi desain dan pagar keselamatan untuk seluruh modul P1 yang dibuka lewat `D-035`, `D-036`, `D-037`, dan `D-038`**, dengan jadwal review desain *async* UI `F07`, `F13`, dan `F06` pada 12–13 Desember 2026 (batas keras rilis gabungan `main`: 14 Desember 2026 pukul 23.59 WIB).
Acuan: `docs/PRD.md` (`F05`, `F06`, `F07`, `F08`, `F12`, `F13`), `docs/TDD.md` (bagian 4.7, 5.4, 5.5, 6.2), `docs/AGENTS.md` (bagian 4, 8, 9), `docs/decisions.md` (`D-024`, `D-030`, `D-031`, `D-035`..`D-038`), `docs/design/copy-and-referral-review.md`, dan GitHub Issues #91, #96, #103, #107.

---

## 1. Catatan Validasi Profesional dan Rujukan Sebelum Booking (`WBS 5.6` / `Checklist 5.6.1` / Gate G04)

Sesuai `D-024`, `D-038`, dan `AGENTS.md` bagian 0.4 & 9:

1. **Posisi resmi Gate G04 untuk submission TECHCOMFEST 2027**:
   - Hingga batas rilis lomba (18 Desember 2026), Pulih **tidak** menjalin kemitraan profesional berizin (psikolog/konselor STR/SIPP nyata) dan **tidak** memproses pembayaran sesi konsultasi.
   - Oleh karena itu, modul `F06 Booking Konsultasi` yang dibuka kembali oleh `D-038` (PR #111) **dikunci secara permanen pada Mode Sandbox Terlabel (`demoOnly: true`)** mengikuti pola Karya `D-031`.
2. **Aturan keselamatan wajib di antarmuka dan data**:
   - **Nol profil/kredensial nyata**: hanya menampilkan 2 profil profesional contoh sintetis (`Konselor Pemulihan Sintetis A (Mode Sandbox)` dan `Perencana Keuangan Sintetis B (Mode Sandbox)`), tanpa nomor STR/SIPP palsu, tanpa gelar klinis nyata, dan tanpa foto wajah orang nyata.
   - **Nol chat terapi & nol transaksi uang**: percakapan `CONSULTATION` terbatas pada koordinasi administratif jadwal bila berpemilik akun; tidak ada janji terapi/diagnosis, tidak ada janji respons 24 jam, dan tidak ada pembayaran dalam aplikasi (`FREE_INTRO` / `PAID_EXTERNAL` hanya label informatif).
   - **Dominasi rujukan resmi**: direktori bantuan resmi **`Healing119`** (Kementerian Kesehatan RI, `/bantuan`) wajib tetap menjadi jalur rujukan utama yang tampil lebih menonjol di bagian atas halaman `/konsultasi`.
   - **Operasional horizon slot**: karena slot *seed* migrasi hanya berlaku +2 sampai +5 hari, akun `ADMIN` produksi menyiapkan slot Sandbox masa depan hingga minimal **31 Januari 2027** via `POST /api/v1/professional/slots` sebelum rilis final agar juri tidak menemui `openSlotCount: 0`.

---

## 2. Rekap dan Spesifikasi Desain Modul P1 (`WBS 5.13` / `5.13.1`–`5.13.3`)

Seluruh antarmuka P1 diimplementasikan dengan memakai **token warna, tipografi, komponen shadcn/ui, dan pola tata letak Pulih yang sudah disetujui (`docs/design/tokens.md`, `D-030`)** tanpa hex *hardcode*, target sentuh minimum `min-h-11` (`44px`), dan verifikasi responsif `360px`, `768px`, `1440px`.

### 2.1 `5.13.1` — Progressive Benefits (`user_skills`, `hide_streak`) dan Payday Checklist (`D-036`)

- **Status desain & implementasi**: **Lulus review desain & merged ke `develop`** (`PR #102` untuk `hide_streak` & `PaydayPanel`, `PR #105` untuk `KaryaSkillsPanel` & `skillMatch`, plus smoke E2E `PR #112`).
- **Kepatuhan visual & produk yang terverifikasi**:
  - `hide_streak` tersedia di `/pengaturan` dan `/check-in` tanpa nada menghukum; menyembunyikan angka *streak* ketika pengguna merasa tertekan.
  - `PaydayPanel` di `/keuangan` menampilkan alokasi pos wajib (kebutuhan pokok, tagihan, cicilan, dana darurat) secara jujur, menampilkan peringatan defisit tanpa saran utang/judi, dan tetap membawa disclaimer bukan saldo bank.
  - `KaryaSkillsPanel` di `/karya` menandai keterampilan yang dideklarasikan sendiri oleh pengguna (manfaat non-tunai/kecocokan `skillMatch`) tanpa mengunci akses bantuan pemulihan.

### 2.2 `5.13.2` — Job Scoped Chat (`F13`) dan Booking Konsultasi Sandbox (`F06`) (`D-038`)

- **Status**: **Backend & kontrak `@pulih/contracts` merged (`PR #111`)**; daftar periksa desain disepakati dengan Iqbal di Issue #107 (`#issuecomment-7560725457`) untuk review *async* pada **12–13 Desember 2026** (hanya naik ke `main` jika lulus gerbang 14 Desember 23.59 WIB).
- **Kriteria desain wajib `F13 Messaging` (panel tersemat di `/karya/saya` & `/partner`, nol *route* baru)**:
  - Judul dan deskripsi panel menegaskan konteks koordinasi khusus pekerjaan/janji ini (bukan DM bebas antarpengguna).
  - Status `READ_ONLY` saat `PAID`/`CANCELLED` (atau janji selesai/batal) menonaktifkan kolom kirim dengan penjelasan singkat alasannya.
  - Memakai pola REST-first + *polling* ringan (`before`/`cursor`, `hasMore`) dengan pesan ramah bila terkena batas laju `429` (`Retry-After`) atau validasi plain-text `422` (`<`/`>`).
- **Kriteria desain wajib `F06 Booking Konsultasi` (`/konsultasi` & `/professional`)**:
  - **Hierarki rujukan resmi di atas direktori *sandbox***: kartu rujukan resmi `Healing119` + tautan `/bantuan` tampil jelas di bagian atas halaman (bukan di *footer*).
  - **Label Mode *Sandbox* di dua tingkat**: *banner* halaman sekaligus lencana di setiap kartu profesional dan kartu janji temu, menampilkan `sandboxNotice` dan `nonClinicalNotice` dari API secara utuh.
  - **Nada visual non-klinis & non-transaksi**: pakai token Pulih netral/hangat (`card`, `secondary`, `muted`, `warm-cta`); tanpa warna biru klinis/ikon stetoskop/salib medis, tanpa tombol "Bayar", tanpa STR/SIPP palsu, dan tanpa janji 24 jam. Label `FREE_INTRO`/`PAID_EXTERNAL` deskriptif jujur ("Sesi perkenalan (simulasi)" / "Biaya di luar Pulih, tanpa transaksi di aplikasi").
  - **Keadaan kosong & galat**: saat `openSlotCount === 0` atau konflik `409`, tampilkan pesan tenang dengan tautan langsung ke `/bantuan`.

### 2.3 `5.13.3` — Recovery Circles (`F07`) dan Lapor Judol (`F08`) (`D-035`, `D-037`)

- **`F08 Lapor Judol` (`D-035`)**: **Lulus review desain & merged ke `develop`** (`PR #95` dan `PR #98`). Terverifikasi: formulir privat terstruktur, target non-klik (tidak membuat tautan aktif ke situs judi), tanda terima aman dengan tombol buat laporan lagi & tautan `/laporan-saya`, serta rujukan eksplisit ke `AduanKonten` & `CekRekening`.
- **`F07 Recovery Circles` (`D-037`)**: **Backend merged (`PR #106`)**, UI sedang dikerjakan Iqbal sebagai **tab/sub-tampilan di dalam `/cerita`** (nol *shell route* baru, mewarisi komponen kartu cerita, *filter* moderasi `PENDING`, dan blokir dua arah `F02`). Siap direview *async* di PR begitu dibuka.
