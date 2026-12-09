# Handoff: Iqbal

Pemilik: Iqbal (Frontend Engineer). Branch kerja: `dev-iqbal`.
Hanya Iqbal dan agennya yang menulis berkas ini. Aturan ada di AGENTS.md bagian 12.

Terakhir diperbarui: 10 Des 2026 (03:40 WIB)

- **PR #116 (`WBS 5.5` `/notifikasi`) merged** (`5db0b1b`) dan **PR #118 (`/recovery` redirect)** merged (`3b298a9`) ke `develop`. WBS & Checklist sheet diperbarui (`5.2` `Testing`, `5.12` `Testing`, `5.5` `Berjalan`).
- **PR #119 (Farros, `D-039` Socket.IO outbox `WBS 5.4`)** sudah saya review & `APPROVED` (bersama `@Jo9looo`). Kontrak REST F13 tetap non-breaking.
- **UI `F13 Messaging` (`WBS 5.5` bagian Job chat, REST-first + polling 10 detik) selesai dikodekan** di `dev-iqbal`:
  - `features/karya/messaging-api.ts` + `assignment-messages-panel.tsx` (reset bersih via `key`, muat riwayat `before`, polling `cursor` menjaga cursor terakhir saat respons kosong, `clientMessageId` UUID idempoten saat retry teks identik, blokir `<`/`>` dan `429 Retry-After`, state `READ_ONLY`/`CLOSED` menonaktifkan input dengan alasan tertulis, auto-mark-read + invalidasi `notificationsScope`).
  - Dipasang di `assignment-detail.tsx` (`/karya/saya/[id]`) dan toggle lazy `"Diskusi tugas"` pada `IncomingAssignmentRow` di `partner/partner-workspace.tsx` (`/partner`), tanpa route shell baru.
  - Tes: `assignment-messages-panel.spec.tsx` (5 kasus), `assignment-detail.spec.tsx` (10), `partner-workspace.spec.tsx` (12), `query-keys.spec.ts` (2) -> `29/29` lulus; `lint`, `typecheck`, `build` (`40/40`) exit `0`.
- **`/recovery` dipensiunkan** sesuai keputusan IA Issue #107: entri nav `Rencana` dihapus dari `WORKSPACE_NAV_ITEMS` dan `app/(user)/recovery/page.tsx` sekarang `redirect("/dashboard")`, jadi tidak ada lagi `ModuleShellPage` placeholder di jalur user. `/recovery` sengaja tetap ada di `PROTECTED_PREFIXES` karena redirect tetap butuh sesi. Tes: `navigation.spec.ts` memastikan label/href `Rencana` hilang, dan `recovery-route.spec.tsx` mengunci `redirect("/dashboard")` sekaligus prefix middleware-nya. Ikon `compass` tetap dipakai item guest "Fitur".
- **PR #114 merged** ke `develop` (`2ddefcd`, 9 Des 18:48Z) setelah `@Elnathz` dan `@Jo9looo` sama-sama `APPROVED` dan CI hijau di head `77de9f2`. `D-037` UI `F07` tuntas; Issue #103 tinggal verifikasi staging + tangkapan layar.
- **PR #113 (Farros, `WBS 5.5` Notifikasi) merged** ke `develop` (`6a95696`) setelah review saya `APPROVED` di `0793b8d`.
- **UI `/notifikasi` (`WBS 5.5`) selesai dikodekan** di `dev-iqbal`: `features/notifications/{constants,notifications-api,notification-list}.ts(x)` + route `app/(user)/notifikasi/page.tsx` menggantikan `ModuleShellPage`. Daftar netral dari `GET /notifications` (cursor `nextCursor`, `meta.unreadCount`), saringan `unreadOnly`, `POST /notifications/:id/read`, `POST /notifications/read-all`, dan tautan internal `actionHref` yang disaring `safeNotificationHref` (menolak `//host` dan `/\host` walau kolom DB sudah `CHECK (action_href LIKE '/%')`). Tanpa tombol hapus karena role runtime tidak punya `DELETE` pada `notifications`. `queryKeys.notifications(userId, unreadOnly)` ikut terhapus saat logout (dikunci di `query-keys.spec.ts`). Migrasi aditif 56 -> 57 tabel `notifications` dengan `REVOKE ALL` + `GRANT SELECT/INSERT/UPDATE` (tanpa `DELETE`), `notifications` masuk `IMMUTABLE_HISTORY_NO_DELETE_TABLES`, constraint `action_href LIKE '/%'` yang menutup jalur open-redirect, dan copy sembilan template yang netral (tes mengunci `judi|utang|pinjol|http`). `markRead` memakai `findFirst({ id, recipientId })` lalu `404` sehingga keberadaan notifikasi orang lain tidak bocor. `generated.ts` murni penambahan. Catatan non-blocking saya: `emitNeutralNotification` dipanggil di dalam `$transaction` inti sehingga kegagalan insert notifikasi bisa menggagalkan kirim pesan/konfirmasi pembayaran; `entityId` dan `actionHref` tidak selalu menunjuk objek yang sama; satu baris notifikasi per pesan; `unreadCount` dihitung di setiap halaman. Farros sudah membereskan tiga hal di `0793b8d`: guard delegate yang gagal keras di luar Vitest, `now`/`actionHref` konsisten di `reporting.service.ts`, dan `unreadOnly` yang kini menolak nilai asing dengan `400`.
- **Antrean UI berikutnya dari `@Elnathz` (Issue #107, 18:26Z)**: `F13` panel pesan tersemat di `/karya/saya/[id]` + `/partner` (REST-first, tanpa route baru), `F06` di `/konsultasi` + `/professional` (Sandbox terlabel), dan `WBS 5.5` di `/notifikasi` setelah PR #113 merged. `/recovery` sudah diputuskan: menu `Rencana` dihapus dan rute dialihkan ke `/dashboard`.

## 9 Des 2026 (malam, lanjutan) - PR #112 E2E `/karya` merged, review PR #111, dan sinkronisasi `develop`

- **PR #112 `[6.2] E2E smoke for the Karya listing and skills panel` merged** ke `develop` (`3d8ded4`) setelah `@Jo9looo` APPROVED dan CI hijau (`Lint, typecheck, test, build` + `Build Linux web image`). Isinya `apps/web/e2e/karya.spec.ts`: login akun sintetis, buka `/karya`, set satu keterampilan ke Level 2, pastikan tersimpan, lalu kembalikan ke "Belum diisi" supaya data uji tidak menumpuk. Ini menutup butir "E2E `/karya` belum ada" pada catatan `D-036` di atas.
- **Review PR #111 (Farros, `D-038`) selesai, saya APPROVED** (`@Jo9looo` juga APPROVED). Yang saya verifikasi: migrasi murni aditif 50 -> 56 tabel dengan grant `SELECT/INSERT/UPDATE` tanpa `DELETE` runtime; `lockSlot` memakai `FOR UPDATE` sehingga dua pemesanan slot bersamaan tidak bisa lolos; `appointments_active_slot_uidx` parsial menahan double-booking; `conversations_context_xor_check` menjaga satu percakapan hanya terikat ke assignment **atau** appointment; reschedule atomik dengan `supersedesId`; isi pesan AES-256-GCM dengan AAD terikat `(userId, appointmentId)` / `(conversationId, messageId)`; `Idempotency-Key` wajib UUID; rate limit 20 pesan/menit per user per conversation dengan `TooManyRequestsException(60)` -> header `Retry-After`; sanitasi NFKC dan penolakan `<`/`>`; paginasi cursor `(createdAt ASC, id ASC)`; `generated.ts` hanya penambahan (0 baris lama hilang). **PR #111 sudah merged** (`09054a5`).
- **Catatan non-blocking untuk PR #111** (sudah disampaikan ke Farros, tidak menahan merge): slot `HELD` bisa menggantung permanen karena tidak ada transisi `EXPIRED` (saran: lazy sweep saat `lockSlot`/`listAvailability`); status `REJECTED` dan `NO_SHOW` belum punya transisi; `countUnread` per conversation berpotensi N+1 di daftar panjang.
- `dev-iqbal` disinkronkan ke `origin/develop` lewat merge commit `0aaf437` (setelah `75816de` untuk PR #112). Working tree bersih sebelum pekerjaan `F07`.

## 9 Des 2026 (malam, lanjutan) - `D-037` UI `F07 Recovery Circles` sebagai tab di `/cerita`

Paket terakhir `D-037` (Issue #103), setelah backend `F07` merged (`PR #106`, `d398e0d`) dan antrean #70/#100/#101 tuntas. Tanpa migrasi, tanpa endpoint baru, tanpa env baru, tanpa dependensi baru, nol shell route baru.

- **Tab baru `Lingkar`** di `apps/web/src/features/community/community-workspace.tsx` (urutan: Feed, Lingkar, Kiriman Saya, Blokir). Isinya `CircleDirectory` (baru) untuk daftar lingkaran + `PostComposer`/`PostList` khusus thread. Kontrak backend yang saya ikuti: `GET /community/posts?circleId=` boleh dibaca siapa pun yang login, sedangkan `POST /community/posts` dengan `circleId` wajib sudah bergabung (`403` bila belum). Jadi tombol **Gabung lingkaran** hanya menggerbangi tulis, bukan baca.
- **`apps/web/src/features/community/circle-directory.tsx`** (baru): kartu per lingkaran dengan judul, badge `Diikuti`, jumlah anggota, deskripsi, aturan di `<details>` (fokus keyboard `focus-visible:outline-ring`), lalu aksi `Buka thread` + `Gabung lingkaran`/`Keluar`. Tombol `Buka thread` selalu ada supaya isi thread bisa dibaca tanpa join; composer baru muncul setelah join, dengan copy jujur bahwa bergabung diperlukan untuk menulis.
- **`apps/web/src/features/community/post-list.tsx`** (baru): daftar kartu + `Muat kiriman lain` dipakai bersama feed umum dan thread lingkaran, supaya dua tempat itu tidak menyimpang. `PostCard` tidak berubah perilaku; hanya menambah badge `Lingkar <judul>` saat `post.circle` ada.
- **`community-api.ts`**: `FeedFilters.circleId` (opsional) diteruskan sebagai query `circleId`, `feedFilterKey` menyertakan `circleId` agar cache feed umum dan feed lingkaran tidak saling menimpa, `useCreatePost` menerima `circleId` dan ikut ditandatangani pada `Idempotency-Key`, serta hook baru `useCommunityCircles` + `useSetCircleMembership` (POST/DELETE `/community/circles/:id/join`, invalidasi seluruh scope `community`). `queryKeys.communityCircles` ditambahkan di `lib/api/query-keys.ts`.
- **Moderasi**: `queue-panel.tsx` menampilkan badge `Lingkar <judul>` dari `ModerationQueueItemDto.circle` yang sudah dikirim backend, jadi moderator tahu konteks thread sebelum memutuskan.
- **Penanda produk** (`AGENTS 9`, `T07`): copy tab Lingkar menyebut thread internal termoderasi pra-tayang, bukan chat realtime, dan tanpa pesan pribadi. Kill switch `community_write_enabled` tetap berlaku karena composer memakai `writeBlockReason` yang sama.
- **Tes**: `community-workspace.spec.tsx` menambah dua kasus — (1) gabung lingkaran lalu buka thread, kirim kiriman, dan pastikan body `POST /community/posts` memuat `circleId` yang benar; (2) sebelum bergabung, thread tetap bisa dibuka dan dibaca tetapi textarea composer tidak dirender. Total `src/features/community` + `src/features/moderation` 30 tes lulus.
- **Gate lokal**: `pnpm --filter @pulih/web lint` exit 0, `typecheck` exit 0, `test` web 77 berkas / 441 tes lulus, `build` exit 0. Commit `bb41b54` + `7bac68d` di `dev-iqbal`.
- **PR #114 dibuka** (`[D-037 / #103] Frontend F07 Recovery Circles as a Lingkar tab in /cerita`), reviewer `@Elnathz` + `@Jo9looo`. CI `Lint, typecheck, test, build` dan `Build Linux web image and verify health` hijau di `bb41b54`; `7bac68d` hanya menyempurnakan copy keadaan kosong (sebelum join tidak lagi menyebut "formulir di atas").
- **Belum teruji**: klik nyata ke staging (menunggu deploy `develop`) dan tangkapan layar 360/768/1440 untuk review desain Satria.

## 9 Des 2026 (malam, lanjutan) - Issue #70 cover artikel edukasi

PR kecil terpisah setelah PR #104 (aset Satria) merged `c7acdaa`. Tanpa migrasi, tanpa endpoint baru, tanpa env baru, tanpa dependensi baru.

- `apps/web/src/features/education/article-card.tsx`: `ARTICLE_COVERS` memetakan tujuh slug seed 1-ke-1 ke `/illustrations/edukasi-*.webp` sesuai `docs/design/ASSETS.md`. Tidak ada fallback berbasis kategori; slug di luar daftar tetap memakai cover token (lingkaran `napas`) sebagai netral.
- `ArticleCover` sekarang menerima `slug` + `sizes` dan merender `<Image fill alt="" sizes={...} className="object-cover">` di atas gradien token. `alt=""` karena gambar dekoratif di samping judul kartu (tidak menduplikasi heading untuk pembaca layar). `sizes` disesuaikan grid: featured `(min-width: 768px) 42vw, 100vw`; kartu reguler `(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw`.
- Tes baru `article-card.spec.tsx`: slug `menghadapi-kekambuhan-tanpa-rasa-bersalah` merender `img` dengan `src` berisi `edukasi-menghadapi-kekambuhan.webp`; slug di luar daftar tidak merender `img` sama sekali.
- Catatan: `next.config.ts` tidak perlu `images.remotePatterns` karena semua aset lokal di `public/`. Build tetap `output: "standalone"`.

## 9 Des 2026 (malam) - Issue #100 sidebar *sticky* dan Issue #101 navigasi lintas workspace

Dua PR kecil terpisah, keduanya tanpa migrasi, tanpa endpoint baru, tanpa env baru, tanpa dependensi baru.

- **Issue #100 (PR #109, merged `906ebaf`).** `<aside aria-label="Navigasi samping">` di `app-shell.tsx` ikut tergulir bersama `<main>`, jadi menu hilang saat halaman panjang di-scroll. Satu baris kelas Tailwind: tambah `md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:overscroll-contain`. `md:h-dvh` menjaga `justify-between` tetap menaruh `Bantuan Resmi` dan `SessionControls` di dasar sidebar; `md:overscroll-contain` mencegah scroll sidebar merambat ke halaman. Kelas `hidden`/`md:flex` tidak berubah sehingga bottom nav 360px tidak tersentuh. APPROVED `@Jo9looo`, CI hijau.
- **Issue #101 (PR terpisah).** Mengikuti keputusan `@Elnathz` di issue: artikel `PUBLISHED` tetap terkunci di backend (`TDD 5.6`, `D-023`), hanya UI yang diperbaiki.
  - `getCrossWorkspaceNavItems(backendRoles, currentRole)` baru di `apps/web/src/lib/navigation.ts`. Admin masuk sebagai `USER` dan mendarat di `/dashboard`, jadi `/admin` dan `/moderation` kini diambil dari `profile.roles` asli `GET /api/v1/me`, bukan dari peran statis rute. Guest selalu kosong; shell yang sudah memiliki item tidak menduplikasinya (shell `admin` hanya mendapat `/dashboard`).
  - `app-shell.tsx` merender seksi `<nav aria-label="Workspace lain">` dengan `SectionLabel`, dan item yang sama ikut `mobileOverflow` agar muncul di drawer `Lainnya` 360px.
  - `article-panel.tsx`: detail artikel `PUBLISHED` menampilkan keterangan jujur soal penguncian, dan tombol **Buat draf salinan** yang mengisi awal form `POST /admin/articles` yang sudah ada (slug `<slug>-salinan`, judul `<judul> (salinan)`, isi/sumber/kategori tersalin). Tombol `Sunting` tetap tidak muncul karena `articleEditable()` tidak diubah.
  - Tes: `navigation.spec.ts` (dua kasus baru: admin di shell `user` mendapat `/moderation` + `/admin`, dan shell pemilik item tidak menduplikasi) serta `article-panel.spec.tsx` (artikel tayang terkunci + draf salinan terisi).
- **Review PR #104 (Satria) diubah jadi APPROVED.** Tiga temuan blocking saya sebelumnya sudah dibereskan di `8292ffc`: tidak ada lagi uang dolar AS/potret Franklin di `edukasi-menata-ulang-cicilan.webp`, tidak ada wajah fotorealistis di dua berkas lain, dan fallback `category.slug` dihapus (pemetaan 1-ke-1 `article.slug`, artikel lain jatuh ke cover token). Saya verifikasi ulang ketujuh berkas: WebP valid `1376x768`, tanpa `EXIF`/`XMP`, total 572.072 byte (klaim `~572 KB` di `ASSETS.md` cocok), dan tujuh slug di `ASSETS.md` persis sama dengan `seed-dev-education.mjs`.
- **Review PR #106 (Farros, backend F07 Circles) APPROVED.** Migrasi aditif dengan 4 circle seed, index cocok, idempotensi hash memuat `circleId`, moderasi membawa `circle`, kontrak opsional non-breaking untuk web, feed umum hanya `circle_id IS NULL`. Catatan non-blocker: baca thread tanpa join sesuai T07, join/leave tidak kena `assertWriteAllowed`, grant `INSERT/UPDATE` pada `circles` sesuai teks `D-037`. PR sudah merged lewat `d398e0d`.


## 9 Des 2026 (malam) - `D-036` Frontend: `user_skills` & `skillMatch` di `/karya`

Paket 2 dari `D-036` (Issue #96). Backend sudah merge lebih dulu (`PR #98`); ini sisi frontend. Tanpa migrasi, tanpa endpoint baru, tanpa env baru, tanpa dependensi baru.

- **Panel "Keterampilan saya"** (`apps/web/src/features/karya/karya-skills-panel.tsx`, baru): panel ringkas di atas daftar pekerjaan `/karya`. Ringkasan jumlah terisi + daftar `Nama Lv.N`, tombol "Atur keterampilan" yang membuka daftar katalog dengan satu `Select` per keterampilan. Pilihan hanya "Belum diisi", Level 1, Level 2 (`SELF_DECLARED_SKILL_LEVELS`). Keterampilan yang sudah `VERIFIED_WORK`/`ADMIN_VERIFIED` ditampilkan sebagai badge sumber + level dan `Select`-nya `disabled`, dengan catatan tanggal verifikasi. Copy menegaskan kekambuhan tidak menurunkan level atau mencabut akses Karya (`PRD FR-12.2`).
- **Hook baru** di `apps/web/src/features/karya/karya-api.ts`: `useMyKaryaSkills`, `useUpsertMyKaryaSkill`, `useDeleteMyKaryaSkill`; key `queryKeys.karyaMySkills` di `apps/web/src/lib/api/query-keys.ts`. Semua respons privat tetap `no-store` lewat `apiRequest`.
- **`skillMatch` non-blokir**: `formatSkillMatchLabel` di `constants.ts` dipakai `JobCard` dan `JobDetail`. Cocok penuh -> "Keterampilan cocok (n/total)"; sebagian -> "Cocok n dari total keterampilan · tetap bisa diambil" (kartu) atau "· info non-blokir" (detail). Tombol ambil pekerjaan tetap aktif; `skillMatch` hanya informasi.
- **Copy error dipisah per domain**: `karyaSkillErrorMessage` baru untuk tulis/baca keterampilan (`404` skill tak dikenal, `409` skill sudah terverifikasi, `422` level di luar 1-2). Cabang `422` dihapus dari `karyaErrorMessage` karena endpoint pekerjaan tidak memakainya; sebelumnya copy level skill bisa bocor ke UI pekerjaan.
- **Invalidasi dibagi**: `invalidateSkillConsumers` di-export dari `karya-api.ts` dan dipakai ulang `useConfirmPayment` (`assignment-api.ts`), menggantikan blok manual yang menduplikasi array key dan melewatkan invalidasi detail pekerjaan. Konfirmasi pembayaran memang memicu promosi skill ke `VERIFIED_WORK` di backend.
- **Tes**: `karya-skills-panel.spec.tsx` (baru) menguji alur isi level 2, hapus saat dikosongkan, kunci skill terverifikasi, invalidasi key pekerjaan, dan pemetaan `404/409/422` ke copy skill (bukan copy pekerjaan). `job-detail.spec.tsx` dan `karya-workspace.spec.tsx` menambah kasus `skillMatch` eligible/partial.
- **Gate lokal**: `pnpm lint` exit 0, `pnpm typecheck` exit 0, `pnpm test` web 77 berkas / 435 lulus + api 31 berkas / 198 lulus (30 skip), `pnpm build` exit 0.
- **Kontrak staging sudah diverifikasi** dengan token akun sintetis: `GET /karya/my-skills` 200, `PUT` level 2 200, `PUT` level 3 422, `DELETE` 200, data uji dibersihkan.
- **Belum teruji**: E2E `/karya` belum ada di `apps/web/e2e` dan tidak masuk CI. Rencana PR terpisah setelah PR fitur ini merged.
- **Catatan alat**: `pnpm typecheck` gagal `Property 'gamblingReport' does not exist on type 'PrismaClient'` bila Prisma client basi; jalankan `pnpm --filter @pulih/api db:generate` lebih dulu. Flake lama `onboarding-flow.spec.tsx:134` (`findAllByRole("link", { name: "Baca dokumen" })`) masih bisa muncul di run paralel; rerun terisolasi lulus.

## 8 Des 2026 (malam) - Sisa copy nama samaran dan smoke produksi WBS 7.3

- `apps/web/src/features/auth/google-auth-button.tsx` L60-L63 masih memakai "Nama samaran" padahal label form di `/register` dan `/login` sudah "Username" sejak PR #80. Ini satu-satunya sisa kosakata lama yang terlihat pengguna di luar naskah legal. Diganti ke "Username" (commit `2fd9675`).
- Naskah legal di `features/legal/legal-documents.ts` (baris 45, 65, 160, 174, 175) sengaja tidak disentuh karena mengikat versi consent; masih menunggu keputusan Farros.
- Verifikasi lokal: `lint` exit 0, `typecheck` exit 0, `test` 69 berkas / 378 tes lulus, `build` exit 0.
- Smoke produksi `WBS 7.3` lawan `https://mulaipulih.my.id` memakai akun uji sintetis produksi: **39 lulus, 0 skip, 0 gagal, 53.4 detik**. Ini menutup 7 tes bersesi yang sebelumnya selalu di-skip (`auth.spec.ts`, `checkin.spec.ts`, `keuangan.spec.ts`, `/keuangan` di `responsive.spec.ts`).
- `dev-iqbal` sudah disinkronkan ke `origin/develop` `9e3c344` (merge bersih, tanpa konflik).

## 8 Des 2026 - Fix flash dashboard pasca konfirmasi email dan label Username

## 8 Des 2026 — Fix flash `/dashboard` pasca konfirmasi email dan label "Username"

Menindaklanjuti laporan Iqbal saat uji ulang Issue #73 dan #74 di staging (keduanya berhasil), dan arahan Farros di Issue #78.

- **Cacat UX, bukan cacat data:** setelah menekan tombol konfirmasi di `/konfirmasi`, `POST /auth/callback` mengarahkan ke `/dashboard`. Halaman itu sempat mount dan menembak `GET /me` + query dashboard yang gagal `409 PROFILE_SETUP_REQUIRED`, lalu `OnboardingGate` membuang pengguna ke `/onboarding`. Terlihat sebagai kedipan dashboard.
- **Perbaikan** di `apps/web/src/app/auth/callback/route.ts`: `defaultSuccessTarget` kini `/onboarding` untuk `type === "signup" || type === "email"`. Recovery tetap `/atur-ulang-password`. `/onboarding` sudah aman untuk dua kondisi (`BootstrapProfileStep` bila profil kosong, `navigateNext()` ke `/dashboard` bila profil dan consent lengkap), jadi tidak ada navigasi sia-sia.
- **Label UI "Nama samaran" menjadi "Username"** di `register-form.tsx`, `onboarding-flow.tsx`, `profile-form.tsx`, `app/(auth)/register/page.tsx`, `app/(user)/pengaturan/page.tsx`, `api-error-notice.tsx`, dan copy publik `features/public/landing-interactive.tsx`. Nama field internal `pseudonym` dan kontrak API `username` tidak berubah.
- **Tes disesuaikan:** `route.spec.ts` (target `next=/onboarding`), `auth-forms.spec.tsx`, `onboarding-flow.spec.tsx`, `profile-form.spec.tsx` (query label baru).
- **Verifikasi:** `pnpm --filter @pulih/web lint` exit 0, `typecheck` exit 0, `test` 69 berkas / 378 tes lulus, `build` exit 0.
- **Belum teruji:** uji live staging bahwa kedipan benar-benar hilang, menunggu deploy.

### Dua koreksi tata letak desktop (commit `01cce79`)

- `apps/web/src/app/(auth)/layout.tsx`: kontainer header dipaksa `max-w-[480px]`, sama dengan kartu form, sehingga di 1440px logo dan tombol "Butuh Jeda" berdesakan di tengah. Sekarang `max-w-[1280px] px-4 sm:px-8` seperti `PublicHeader`. `main` dan kartu form tetap `max-w-[480px]`.
- `apps/web/src/components/shell/public-footer.tsx`: `FOOTER_LINK_CLASS` memakai `min-h-11` (44px) di semua viewport sehingga empat tautan makan 176px. Ditambah `md:min-h-7` (28px) khusus desktop; mobile tetap 44px. 28px masih di atas batas minimum WCAG 2.5.8 (24px).
- Keduanya keputusan visual yang perlu konfirmasi Satria (`AGENTS 8.3`).

### Butuh dari Farros untuk perubahan ini

1. ~~`apps/api/src/common/api-exception.filter.ts:33` dan `:57` masih mengirim `"Nama samaran sudah dipakai."`~~ Sudah beres lewat PR #81. Per 8 Des malam, kedua baris di `apps/api/src/common/api-exception.filter.ts` (L33 dan L57) berbunyi `"Username sudah dipakai."`, jadi tidak ada lagi yang perlu dikerjakan Farros di sini.
2. Naskah legal `docs/legal/terms-v1.md`, `docs/legal/privacy-v1.md`, dan salinannya di `apps/web/src/features/legal/legal-documents.ts` masih memakai "nama samaran". Keputusan Iqbal 8 Des: UI didahulukan, naskah resmi menunggu keputusan Farros karena versi dokumen mengikat consent pengguna.

## Status terakhir

- **PR #71 (sisa focus ring grup auth) sudah merge** ke `develop` (merge commit `67ac24e`, 7 Des 15:17Z). Dua tautan `text-xs` "Baca dokumen" di `features/auth/consent-panel.tsx:234` dan `features/auth/onboarding-flow.tsx:430` sekarang memakai `rounded-sm` + `focus-visible:outline-ring`, pola sama dengan 6 tautan di PR #69. Approve Farros `Elnathz` 15:13Z dan Satria `Jo9looo` 15:14Z, keduanya di head `7593537`; CI 2/2 hijau. `dev-iqbal` sudah fast-forward ke `67ac24e`. Ini menutup seluruh catatan fokus keyboard Satria di PR #67.
- **PR #62 (WBS 6.2 Playwright E2E P0) sudah merge** ke `develop` (merge commit `35efdf1`, 7 Des, tanpa hapus `dev-iqbal`). E2E **30 lulus / 0 skip / 0 gagal** lawan staging memakai akun sintetis `e2e.wbs62@pulih.test`. **Gate 6.2 tertutup.**
- **Issue #56 (penyederhanaan onboarding + copy akses tanpa akun) selesai dan merge** lewat **PR #64** ke `develop` (merge commit `a7171c9`, 7 Des, tanpa hapus `dev-iqbal`). Frontend murni, tanpa migrasi dan tanpa perubahan kontrak. Dua catatan review Farros (guard zona non-IANA, copy blok bawah 18 tahun) dibereskan di `28ad261` dan `166714a`. Lihat bagian "Issue #56" di bawah.
- **Issue #35 (Google OAuth opsional)** sudah merge ke `develop` lewat PR #66 (`bf2c6f5`, 7 Des). **Uji live staging lulus 7 Des** (Farros menekan tombol Google di `https://dev.mulaipulih.my.id/login` dan berhasil masuk). Sisa syarat `D-034`: uji live **produksi** setelah WBS 7.2 deploy. Detail di bagian "Issue #35 Google OAuth Opsional".
- WBS 1.6 (Checklist 1.6.1 dan 1.6.2) **Selesai** dan sudah masuk `dev-iqbal` lewat PR #6 (`69aa094`) dan PR #7 (`127f21a`), keduanya sudah merge.
- WBS 1.9 (Login, registrasi, profil, consent, session UI) **Berjalan**. Kode dan uji otomatis lengkap, dan uji live staging tuntas 5 Des (lihat bagian "Uji live staging WBS 1.9" di bawah). Tinggal keputusan status `Selesai` dari Farros di #42.
  - Primitif di `apps/web/src/components/ui/`: `select`, `checkbox`, `field-message`, `form-field`, `dialog`, `sheet`, `tabs`, `alert`, `badge`, `button`, `card`, `input`, `separator`, `skeleton`.
  - Fitur di `apps/web/src/features/auth/`: `schema.ts` (Zod), `field-errors.ts`, `auth-errors.ts`, `auth-error-notice.tsx`, `expired-link-slot.tsx`, `login-form`, `register-form`, `onboarding-flow`, `onboarding-gate`, `password-reset-form`, `reset-password-form`, `resend-verification-slot`, `profile-form`, `consent-panel`, `confirm-dialog`, `settings-tabs`, `api-error-notice`, `session-controls`, `session-expired-notice`, `session-expired-slot`, `use-session`.
  - Halaman & route: `/login`, `/register`, `/onboarding`, `/lupa-password`, `/verifikasi-email`, `/atur-ulang-password` di grup `(auth)`; `/auth/callback` route handler untuk pertukaran `code` PKCE dan `token_hash` OTP; `/pengaturan` di grup `(user)` memakai tabs Profil / Persetujuan / Data saya; `(user)/layout.tsx` dijaga `OnboardingGate`.
  - Integrasi `D-025` (pasca merge PR #11 ke `develop`):
    - `RegisterForm` hanya meminta usia 18+ (Terms & Privacy dipindah ke onboarding setelah dokumen resmi terbuka), lalu meneruskan `emailRedirectTo` ke `/auth/callback` (dan `PasswordResetForm` ke `/auth/callback?next=/atur-ulang-password`).
    - `OnboardingFlow` + `OnboardingGate` membedakan `409 PROFILE_SETUP_REQUIRED` dari `GET /me` -> `POST /me/bootstrap`, lalu membaca `GET /me/consent-versions` + `GET /me/consents` dan menyimpan persetujuan `terms` & `privacy` dengan `consentId` & `Idempotency-Key` (`D-020`, `D-021`). Pada `503` (dokumen belum dikonfigurasi), pengguna ditahan di `/onboarding` dan tidak diarahkan ke `/dashboard`.
    - `ConsentPanel` di `/pengaturan` juga membaca versi serta tautan `Baca dokumen` dari `GET /me/consent-versions` untuk `terms` & `privacy`.
    - Perbaikan UX dari uji dev: `ProfileForm` tidak menumpuk dua alert identik dan menonaktifkan submit bila `GET /me` gagal; `SessionControls` di `AppShell` menjaga status sesi aktif + tombol `Keluar` meski `GET /me` belum mengembalikan profil; `SettingsTabs` menunda fetch `GET /me/consents` bila profil gagal/belum siap.
  - Tes `@pulih/web`: 119 lulus di 25 berkas (`pnpm --filter @pulih/web test`), `lint`, `typecheck`, dan `build` (28 rute) lulus setelah commit lanjutan PR #9.
  - Dependensi baru 1.9: `react-hook-form`, `zod`, `@hookform/resolvers`, `@supabase/ssr`, `@supabase/supabase-js`.
  - Uji browser lokal (30 Nov):
    - Tanpa sesi: middleware mengarahkan `/dashboard` dan `/pengaturan` ke `/login?sesi=kedaluwarsa&lanjut=...`, `/` dan `/jeda` tetap terbuka, `360px` bebas overflow, dan `/login` memanggil Supabase Auth (`invalid_credentials` → `"Email atau kata sandi tidak cocok."`) tanpa galat konsol/CORS. Bug inline `process.env.NEXT_PUBLIC_*` di `lib/supabase/env.ts` ditemukan dan diperbaiki (`process.env` wajib dibaca statis untuk bundle browser).
    - `/register` & `/verifikasi-email`: `signUp` `@example.com` ditolak Supabase (`400 email_address_invalid`), memicu perbaikan pesan error `/register` dan penghapusan teks stale `WBS 1.8` di `/verifikasi-email`. Percobaan berulang mengenai batas laju email bawaan Supabase (`429`). Menindaklanjuti review Farros pada PR #9 (poin 3), query `?email=` dihapus dari redirect `/verifikasi-email` dan form kirim ulang meminta pengguna mengetik emailnya kembali.
    - Terautentikasi (akun uji sintetis dev `uji.wbs19@pulih.test` / `uji_wbs19`, dikonfirmasi lewat Admin API, lalu `POST /me/bootstrap` → `200`): `/login` berhasil → `/dashboard` tetap terbuka, `GET /me` → `200` menampilkan `uji_wbs19` di sidebar → `/pengaturan` memuat profil (`uji_wbs19`, `Asia/Jakarta`) dan `GET /me/consents` → `200` (6 switch nonaktif karena `CONSENT_VERSIONS` null) → `PATCH /me` ditolak `403` sesuai `D-019` (consent wajib belum aktif) dengan alert `"Akun belum boleh memakai fitur ini."` → `Keluar` membersihkan sesi sehingga `/dashboard` kembali redirect ke `/login?sesi=kedaluwarsa`.
    - Uji live staging (5 Des) menutup sisa ini: `POST /me/bootstrap` `200`, `POST /me/consents` `200` (dua kali, bukan `201`; controller memang `@HttpCode(200)`), `PATCH /me` `200`, logout bersih. Lihat bagian "Uji live staging WBS 1.9".
  - WBS 1.9 di sheet ada di `Berjalan` (WBS F13, Checklist J39 `Review`, K39 PR #9).
- **Audit aksesibilitas 1.9 (30 Nov)**. Enam cacat diperbaiki, empat tes baru ditambah.
  - Switch consent: `data-state` dipindah ke track dan knob memakai `group-data-[state=on]:translate-x-5`. Sebelumnya knob tidak pernah bergeser karena varian dipasang pada elemen yang tidak membawa `data-state`.
  - Target sentuh switch naik dari 24px ke 44px; tombol tutup `dialog.tsx` dari 36px ke 44px.
  - `aria-describedby` kini mempertahankan hint saat error muncul (`register-form`, `profile-form`).
  - `AlertDescription` mewarisi warna induk, jadi isi alert destructive tidak lagi abu di dalam judul merah.
  - `autoFocus` dihapus dari `/login` dan `/register` supaya tidak memicu lompatan gulir di 360px.
  - `field-errors.ts` baru: `applyFieldErrors` memetakan `error.fields` ke react-hook-form dengan allowlist nama field dan batas panjang pesan.
- **Bug build ditemukan dan diperbaiki**: `crypto.randomUUID()` dipanggil saat render di `consent-panel.tsx` sehingga `next build` gagal di prerender `/pengaturan`. `consentId` sekarang `string | null`, UUID dibuat di handler `grant`.

## Yang sengaja belum dikerjakan di 1.9

- `CONSENT_VERSIONS` masih dipertahankan sebagai fallback (`null`) hanya untuk 4 purpose opsional (`screening`, `intervention`, `partner_summary`, `notifications`) yang belum dikembalikan oleh `GET /me/consent-versions` (`D-017`). Untuk `terms` dan `privacy`, UI sudah membaca versi dan tautan `documentUrl` langsung dari `GET /me/consent-versions` (`D-025`).
- Warna masih token netral WBS 1.6. Palet final menunggu `docs/design/tokens.md` dari Satria (WBS 1.4) dan frame auth 2.11.2.
- Kontras `--input` (`#d4d4d4` pada `#ffffff`, sekitar 1.5:1) masih di bawah 3:1 WCAG 1.4.11. Ditunda menunggu token Satria, keputusan pemilik 30 Nov.
- Skip link dan `id="konten"` pada landmark `main` ditunda ke WBS 2.2, keputusan pemilik 30 Nov.
- Riwayat consent, ekspor data, dan hapus akun: endpoint belum ada (D-020), tombolnya tetap `disabled`.
- Socket.IO belum diputus saat logout karena socket baru ada di WBS 5.4/5.5.

## Langkah berikutnya

1. Buka PR `D-037` UI `F07` (tab `Lingkar` di `/cerita`) dari `dev-iqbal` ke `develop` dengan judul memuat ID WBS, reviewer Farros (data/privasi) dan Satria (desain). Tunggu CI hijau + 1 approve, lalu merge pakai "Create a merge commit".
2. Setelah staging ter-deploy: jalankan `npx playwright test e2e/karya.spec.ts` (PR #112) dengan akun sintetis, lalu ambil tangkapan layar `/karya` 360/768/1440 untuk Issue #70/#101 dan `/cerita` tab `Lingkar` untuk Issue #103.
3. Setelah verifikasi produksi: tawarkan penutupan Issue #70, #91, #96, #100, #101, #103.
4. Keputusan IA `/recovery`, `/konsultasi`, `/notifikasi` (masih `ModuleShellPage`) menunggu Satria + Farros. Kontrak `F06`/`F13` (`D-038`) sudah live, tapi UI-nya belum boleh dikerjakan tanpa keputusan IA.
5. Video demo `WBS 7.4` 15-16 Des dan submission 18 Des; batas keras kode 14 Des 23.59 WIB.

## WBS 2.4 Nyala UI (`/check-in`, Checklist 2.4.1 & 2.4.2) — 3 Des

- Mengimplementasikan halaman terproteksi `/check-in` (`apps/web/src/app/(user)/check-in/page.tsx`) dan modul `apps/web/src/features/recovery/` (`constants.ts`, `schema.ts`, `recovery-api.ts`, `streak-summary.tsx`, `checkin-form.tsx`, `recovery-calendar.tsx`, `milestones-panel.tsx`, `nyala-workspace.tsx`) sesuai `PRD F03`, `TDD 5.1 / 6.2`, `PR #18`, dan `D-028`.
- Mengekstrak pemilih intensitas dorongan `0–10` bersama ke `apps/web/src/components/shared/urge-level-picker.tsx` dan mere-export di `features/intervention/urge-level-picker.tsx` tanpa duplikasi komponen.
- Perilaku kunci yang terimplementasi:
  - `StreakSummary`: `EmptyState` saat `totalCheckins === 0`, dua streak terpisah (`checkinStreak` & `confirmedNoStreak`), lencana `todayProvisional`, serta `skippedDays` terpisah dari `emptyDays`; tidak ada toggle `hide_streak` di P0 (`D-028`, ditunda ke P1 WBS 5.1).
  - `CheckinForm`: pilihan `NO`/`YES`/`SKIP`, intensitas dorongan `0–10` opsional, maks 5 pemicu terurut, catatan pribadi opsional (maks 1000 karakter, tanpa logging konten sensitif), `Idempotency-Key` UUID per payload, serta banner tenang dukungan ke `/jeda` & `/bantuan` saat `YES` atau `urgeLevel >= 8` tanpa mencabut milestone.
  - `NyalaWorkspace` & `RecoveryCalendar`: menarik jendela koreksi 7 hari (`[localToday - 7, localToday]`) secara terpisah dari rentang bulan aktif (<= 31 hari, jauh di bawah batas 93 hari API) agar `revision` tetap akurat meski jendela 7 hari menyeberangi batas bulan, plus mode baca-saja di luar 7 hari dan pemulihan konflik `409` / `422` / `403`.
  - `MilestonesPanel`: merender `EarnedMilestoneDto[]` (`code`, `threshold`, `label`, `unlockedAt`) langsung dari respons `GET /recovery/summary` beserta target kumulatif berikutnya.
- Verifikasi pasca-edit:
  - `@pulih/web` `lint`, `typecheck`, dan `vitest` (`37` berkas / `186` tes lulus, termasuk `constants.spec.ts`, `nyala-workspace.spec.tsx`, `check-in-route.spec.tsx`, dan pembaruan `query-keys.spec.ts`).
  - Browser live (`http://localhost:3000/check-in` tanpa sesi): middleware mengarahkan ke `/login?sesi=kedaluwarsa&lanjut=%2Fcheck-in` dengan `0` console error dan `0px` horizontal overflow pada `1440x900`, `768x1024`, dan `360x800`; alur interaktif form `/check-in` terautentikasi terverifikasi via unit/integration test RTL + Vitest (akun uji terautentikasi live menunggu uji E2E bersama env sesi aktif).
- Revisi review Farros di PR #21 (3 Des):
  - Menahan mount `<CheckinForm>` saat `editWindowQuery.isLoading` dan menampilkan `<ErrorState onRetry>` saat `editWindowQuery.isError` (serta info error ringan + retry di `RecoveryCalendar` saat `monthCheckinsQuery.isError`) agar tidak jatuh diam-diam ke `revision: 0`.
  - Mengangkat `conflictNotice` ke `NyalaWorkspace` (`onConflict`) sehingga pesan konflik `409` tetap terbaca meski `<CheckinForm>` me-remount saat `revision` server naik.
  - Menambahkan invalidasi `queryKeys.dashboard(userId)` ke `invalidateRecovery()`, menyamakan fixture `CheckinSaveDto` (`FIRST_CHECKIN` / `CHECKIN_7`, RFC3339 `unlockedAt`), dan menghapus backtick teknis `` (`USER`) `` dari teks error UI.
- Review yang dibutuhkan dari Satria: peninjauan tata letak, hierarki kartu, simbol non-warna kalender Nyala, dan kelayakan skinning dengan token final `WBS 1.4`.

## WBS 1.9 Lanjutan — Halaman Publik `/ketentuan` dan `/privasi` (1 Des)

- Menambahkan halaman publik statis `/ketentuan` (`apps/web/src/app/(public)/ketentuan/page.tsx`) dan `/privasi` (`apps/web/src/app/(public)/privasi/page.tsx`) plus komponen `apps/web/src/features/legal/` yang merender naskah v1 `2026-11-30-v1` (disinkronkan dari `docs/legal/terms-v1.md` dan `privacy-v1.md` ke dalam `apps/web/src` karena `.dockerignore` mengecualikan `docs/`), serta tautan di `PublicFooter`.
- Verifikasi lokal (`@pulih/web`): `lint`, `typecheck`, `test` (`31` berkas / `162` tes lulus), serta `next build` kompilasi + TypeScript + generate `31/31` halaman statis berhasil; langkah akhir salin symlink `.next/standalone` terkena `EPERM` Windows di mesin lokal sehingga verifikasi build `standalone` mengandalkan Linux `CI` & `Release Web Image`.

## WBS 2.2.1 Landing (`/`), Bantuan Resmi (`/bantuan`), dan FAQ — 3 Des

- Melengkapi aksesibilitas layout publik dengan skip link `"Langsung ke konten utama"` (`href="#konten"`) di `apps/web/src/components/shell/public-header.tsx` dan `id="konten"` (`tabIndex={-1}`) pada `<main>` di `apps/web/src/app/(public)/layout.tsx`.
- Mengimplementasikan direktori bantuan publik `/bantuan` di `apps/web/src/features/public/` (`official-help.ts`, `help-directory.tsx`) dan `apps/web/src/app/(public)/bantuan/page.tsx` memakai 4 kanal resmi terverifikasi (`Healing119`, `AduanKonten`, `CekRekening`, `Sikapi Uangmu`) dengan `rel="noopener noreferrer"`, CTA `/jeda` & `/skrining`, serta kartu jujur status Konsultasi Profesional P1 (tanpa klaim `24/7` maupun nama klinik palsu).
- Memperbarui landing `/` (`apps/web/src/app/(public)/page.tsx`) dengan hero `lg:grid-cols-12` + ilustrasi SVG geometris bertoken semantik WBS 1.6, CTA `Butuh Jeda sekarang` (`/jeda` 1 klik), 3 langkah pemulihan, cuplikan artikel terbaru dalam `<Suspense fallback={null}>` + `connection()` (aman untuk Next.js 16 `cacheComponents`), cuplikan 2 kanal bantuan resmi, dan bagian FAQ (`#faq`) memakai `<details>`/`<summary>`.
- Verifikasi: `@pulih/web` `lint`, `typecheck`, dan `vitest` (`42` berkas / `199` tes lulus termasuk `public-routes.spec.tsx`); browser live `/` (`1440/768/360px`) & `/bantuan` (`1440/360px`) dengan `0px` horizontal overflow.
- Review yang dibutuhkan dari Satria (`Handoff ke`): tata letak hero, hierarki kartu, FAQ, ilustrasi SVG netral, dan kesiapan skinning token `WBS 1.4`.

## Blocker

- Uji E2E penuh jalur consent onboarding (`POST /me/consents` -> `/dashboard`) di browser masih menunggu pengisian `CONSENT_CURRENT_VERSIONS` ber-URL HTTPS di dev oleh Farros (tanpanya `GET /me/consent-versions` membalas `503` dan pengguna ditahan di `/onboarding`). Di laptop pengembang lain, salin `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ke `apps/web/.env.local`.
- Token dan frame auth menunggu Satria (WBS 1.4 dan 2.11.2).

## WBS 2.10 Dashboard Pemulihan (`/dashboard`, Checklist 2.10.1) — 3 Des

- Mengganti placeholder `MOCK_DASHBOARD_PREVIEW` di `apps/web/src/app/(user)/dashboard/page.tsx` dengan implementasi nyata di `apps/web/src/features/dashboard/` (`constants.ts`, `dashboard-api.ts`, `dashboard-actions-card.tsx`, `trigger-pattern-card.tsx`, `dashboard-workspace.tsx`, `dashboard-workspace.spec.tsx`) dan utilitas label bersama `apps/web/src/lib/recovery-labels.ts`, selaras dengan `PRD F10`, `TDD 5.1 / 6.2`, `PR #20`, dan `D-028`.
- Menambahkan `queryKeys.dashboardWindow(userId, windowDays)` di `apps/web/src/lib/api/query-keys.ts` serta invalidasi `queryKeys.dashboard(userId)` saat simpan sesi dan pemberian consent Jeda di `apps/web/src/features/intervention/intervention-api.ts` agar dashboard langsung segar saat user berpindah dari Nyala maupun Jeda (`PRD FR-10.1`).
- Perilaku kunci yang terimplementasi:
  - Pemilih periode `windowDays` (`7`, `30`, `60`, `90` hari) memanggil `GET /api/v1/dashboard?windowDays=...` dengan `Cache-Control: no-store`.
  - Menampilkan dua streak otoritatif Nyala (`checkinStreak`, `confirmedNoStreak`), status hari ini, badge `todayProvisional`, serta ringkasan Jeda (`sessionsInWindow`, status opt-in) tanpa toggle `hide_streak` di P0 (`D-028`).
  - `DashboardActionsCard`: menampilkan urutan aksi harian deterministik dengan alasan (`reasonLabel`), sumber (`source`), dan tombol sembunyikan/pulihkan sementara (`dismissible`), sementara `CrisisReferralCard` bersama tetap selalu tersedia.
  - `TriggerPatternCard`: menampilkan keadaan kosong/progres jujur (`sampleSize` dari minimal `7`) saat `sufficientData === false`, dan grafik batang + angka teks `"Laporan mandiri"` saat `true`.
  - Modul Sprint 3/4 belum aktif (`karya`, `finance`, `consultation` dengan `available: false`) menampilkan status `"Belum tersedia"` tanpa angka `Rp 0` palsu, serta memformat IDR via `formatIdr` saat `available: true`.
- Verifikasi pasca-edit:
  - `@pulih/web` `lint`, `typecheck`, dan `vitest` (`38` berkas / `183` tes lulus).
  - Browser live (`http://localhost:3000/dashboard` tanpa sesi): redirect middleware ke `/login?sesi=kedaluwarsa&lanjut=%2Fdashboard` dengan `0` console error, `0` request gagal, dan `0px` horizontal overflow pada `1440x900`, `768x1024`, dan `360x800`; render terautentikasi lengkap terverifikasi lewat double RTL/Vitest.
- Review yang dibutuhkan dari Satria (`Handoff ke`): tata letak, hierarki kartu mobile/desktop terhadap `W17`/`M05`/`T01`, label `"Laporan mandiri"`, serta kesiapan token `WBS 1.4`.

## WBS 2.8 Kenali Diri UI (`/skrining`, Checklist 2.8.1) — 3 Des

- Mengganti placeholder `/skrining` dengan alur refleksi anonim Tahap A (`REFLECTION_ONLY`, sebelum Gate G02) di `apps/web/src/features/screening/` (`constants.ts`, `screening-api.ts`, `screening-workspace.tsx`, `screening-workspace.spec.tsx`) dan `apps/web/src/app/(public)/skrining/page.tsx` sesuai `PRD F09`, `TDD 3.3 / 4.3 / 5.1 / 6.2 / T09`, `2.7.1` Tahap A (`PR #18`), serta acuan Figma `W07–W09` & `M04` memakai token netral WBS 1.6.
- Mengekstrak `CrisisReferralCard` ke komponen bersama `apps/web/src/components/shared/crisis-referral-card.tsx` dan mere-export ulang di `apps/web/src/features/intervention/crisis-referral-card.tsx` tanpa duplikasi komponen rujukan krisis, serta menambahkan `queryKeys.screeningInstrument` di `apps/web/src/lib/api/query-keys.ts`.
- Perilaku kunci & jaminan privasi `T09`:
  - Membaca `GET /api/v1/screening/instruments/current` (`isPublic: true`, `redirectOnUnauthorized: false`) dengan mode `REFLECTION_ONLY` dan fallback luring statis lokal seketika bila API tidak tersedia.
  - Mode simpan hasil personal & instrumen terverifikasi sengaja belum dipanggil (`POST/GET /screening/attempts` masih `404` menunggu Gate G02) serta dijelaskan secara transparan tanpa mengarang skor klinis, bobot SOGS/PGSI, atau diagnosis.
  - Wizard 6 pertanyaan refleksi netral (progres, *Kembali*, *Lewati pertanyaan ini*, *Lanjut*, reset memori) menjaga semua pilihan hanya di React state `useState` — `0` request jaringan saat menjawab hingga ringkasan, `0` penulisan `localStorage`/`sessionStorage`, `0` query string, dan rujukan `Healing119` + `/jeda` + `/edukasi` selalu tersedia.
- Verifikasi pasca-edit:
  - `@pulih/web` `lint`, `typecheck`, dan `vitest` (`36` berkas / `179` tes lulus).
  - Browser live (`http://localhost:3000/skrining`): uji luring fallback saat API mati dan uji live `GET /api/v1/screening/instruments/current` (`200 OK`, `"Refleksi tanpa skor"`), `0` request tambahan selama Q1–Q6 hingga ringkasan & reset, `0` console error, dan `0px` horizontal overflow pada `1440x900`, `768x1024`, dan `360x800`.
- Review yang dibutuhkan dari Farros (`Handoff ke`): verifikasi privasi jaringan `T09`, kesesuaian dengan `PR #18` Tahap A (`REFLECTION_ONLY`), dan kejelasan batas non-klinis sebelum Gate G02; dari Satria: peninjauan tata letak terhadap `W07–W09`/`M04` dan kesiapan skinning token `WBS 1.4`.

## WBS 2.6 Jeda UI (`/jeda`, Checklist 2.6.1) — 2 Des

- Mengganti placeholder `/jeda` dengan alur interaktif lengkap di `apps/web/src/features/intervention/` (`constants.ts`, `schema.ts`, `intervention-api.ts`, `crisis-referral-card.tsx`, `urge-level-picker.tsx`, `jeda-save-panel.tsx`, `jeda-session-history.tsx`, dan `jeda-workspace.tsx`) sesuai `PRD F11 (FR-11.1, FR-11.2)`, `TDD 5.1 / 6.2 / 7 / T11`, dan `D-026`.
- Perilaku kunci yang terimplementasi:
  - Akses publik tanpa login dan tanpa hitung mundur wajib; 5 pilihan pemicu (`MONEY_STRESS`, `STRESS`, `BOREDOM`, `PEER_INVITATION`, `OTHER`) + intensitas `0–10` opsional.
  - Membaca `GET /interventions/templates` dengan fallback luring statis 5 pemicu (`isFallback: true`) yang aktif seketika saat API tidak tersedia.
  - Melewati langkah (`skippedSteps: true`) tetap membuka `supportOptions`, rujukan resmi (`Healing119`), dan evaluasi `afterLevel` opsional.
  - Penanda `Perlu login` pada tautan `supportOptions` yang mengarah ke rute berproteksi (`/keuangan`, `/cerita`, `/karya`) memakai daftar bersama `PROTECTED_PREFIXES` di `apps/web/src/lib/protected-routes.ts`.
  - Saat distres tinggi (`urgeLevel >= 8` atau `afterLevel >= 8`), rujukan krisis ditekankan dan opsi Karya disembunyikan.
  - Mode tamu tidak pernah mengirim request simpan; mode user login `USER` membaca `GET /me/optional-consent-versions` (`PR #18`) + `GET /me/consents` untuk opt-in izin `intervention` dan menyimpan sesi via `POST /interventions/sessions` dengan `Idempotency-Key` UUID. Menambahkan `redirectOnUnauthorized: false` pada `apiRequest` agar token kedaluwarsa di rute publik `/jeda` tidak mengarahkan pengguna keluar ke `/login`.
- Verifikasi pasca-edit:
  - `@pulih/web` `lint`, `typecheck`, `vitest` (`34` berkas / `174` tes lulus), serta browser live pada `1440x900`, `768x1024`, dan `360x800` (0 console errors, 0 horizontal overflow, API live `GET /interventions/templates` 200 OK).
- Revisi review PR #19 (2 Des malam, menindaklanjuti Farros & Satria):
  - Menghapus klaim `"tersedia 24/7"` di `crisis-referral-card.tsx` (`AGENTS 9`, `FR-06.1`).
  - Memperbaiki evaluasi `effectiveHighDistress` agar `afterLevel < 8` menurunkan status distres berat meski `beforeLevel >= 8`.
  - Memisahkan guard `canQuerySessions` (wajib `ACTIVE`, `adultConfirmed`, dan consent `terms` + `privacy` aktif) sebelum memanggil `GET /interventions/sessions`.
  - Menyesuaikan `chosenActions` ke `.max(10)`, mengganti ikon link internal ke `ArrowRight`, label sumber resmi generik, focus outline link inline, serta menyederhanakan copy teknis.
- Tindak lanjut setelah merge `PR #18`:
  - Tarik `origin/develop` lalu ganti tipe lokal `OptionalConsentVersion` di `intervention-api.ts` agar memakai tipe tergenerate dari `@pulih/contracts` jika perlu, dan sinkronkan Bagian 5 `apps/web/src/features/legal/legal-documents.ts` (`VPS DEPA` & `Cloudflare`) dalam PR terpisah.
- Review yang dibutuhkan dari Satria: kesesuaian alur & copy `/jeda` (terutama penempatan rujukan krisis `360px` dan `1440px`) serta kelayakan skinning dengan token final `WBS 1.4`.

## WBS 2.2 Kenali Judol (F01) — PR #14 Merged (`9e41ef4`, 1 Des)

- Halaman publik `/edukasi` (daftar + pencarian + filter kategori + kalkulator) dan `/edukasi/[slug]` (detail + sumber + 404) sudah di-merge ke `develop` lewat PR #14 (`9e41ef4`, disetujui Farros dan Satria, CI + Docker smoke image lulus).
- Pembacaan data: **Server Component + `fetch` native** dengan `next: { revalidate: 60 }` (TDD 5.6 mengizinkan cache publik ber-TTL pendek). Tanpa dependensi baru, tanpa TanStack Query supaya metadata SEO tetap jalan.
- Kedua route mengekspor `instant = false` karena membaca `searchParams`/`params` di luar Suspense; tanpa itu `next build` gagal di Next 16 ("blocking-prerender-dynamic"). Hasil build: `/edukasi` dan `/edukasi/[slug]` bertanda dinamis, 29 halaman lain tetap statis.
- `body` artikel dirender sebagai **plain text** (`whitespace-pre-line`, `max-w-prose`). Farros mengonfirmasi MVP tetap memakai plain text tanpa parser Markdown.
- Kalkulator: fungsi murni `calculateLoss` di `features/education/calculator.ts`, `bigint` untuk aritmetika uang, frekuensi 0–31, tidak mengirim apa pun ke server (PRD FR-01.2).
- Tes `@pulih/web`: **30 berkas / 159 tes lulus** (termasuk `calculator.spec.ts`, `article-card.spec.tsx`, `education.spec.tsx`, `lib/api/education.spec.ts`, dan `edukasi-routes.spec.tsx`).
- Catatan: `apps/web/tsconfig.json` memakai `target: ES2017`, jadi literal `bigint` (`750_000n`) ditolak `tsc`. Pakai `BigInt(750000)` di tes.

### Status data dev (diperbarui 2 Des)

- PR #20 menambahkan seed artikel `PUBLISHED` (`INTERNAL` & `EXTERNAL`) di Supabase dev.
- Verifikasi browser live pada `http://localhost:3000/edukasi` & `/edukasi/kanal-bantuan-resmi-dan-pelaporan-judi-online` (`360x800`): 3 artikel `PUBLISHED` tampil, filter kategori & pencarian berfungsi, kalkulator (`50.000 x 15` → `Rp 750.000/bln` & `Rp 9.000.000/thn`) akurat, halaman detail `max-w-prose` plain text + 3 tautan sumber resmi aktif, `0` console error, `0px` horizontal overflow (`2.2.2` siap ditandai Selesai).

### Butuh dari Farros untuk 2.2

1. Seed minimal 2 artikel `PUBLISHED` (satu `INTERNAL`, satu `EXTERNAL`) dengan `sources` dan `reviewedAt`, agar kartu dan detail bisa diverifikasi dengan data nyata.

### Butuh dari Satria untuk 2.2 & 1.4

1. Frame final `2.2.1` (landing, bantuan, FAQ) dan `docs/design/tokens.md` (`WBS 1.4`) setelah selesai fokus DevOps PR #16. Tampilan saat ini memakai token netral WBS 1.6.

## Butuh dari anggota lain

- Farros: isi `CONSENT_CURRENT_VERSIONS` (`{"terms":{"version":...,"documentUrl":"https://..."},"privacy":{...}}`) di dev supaya uji browser end-to-end PR #9 lolos sampai `/dashboard`, terapkan migrasi `20261130150000_education_editorial` di dev untuk WBS 2.2, serta rotasi rahasia/password dev sebelum dipakai bersama/produksi.
- Farros: konfirmasi status WBS 1.6 (sheet menulis Selesai, UI-UX-Brief bagian 3 mendaftar 20 komponen, repo punya 14 primitif).
- Farros: ~~sediakan akun sintetis staging~~ sudah selesai. Akun `e2e.wbs62@pulih.test` (`username: e2e_wbs62`, role `USER`, consent active) sudah dipakai E2E 30/30 lulus. Kata sandi akun itu kurotasi 7 Des lewat Supabase Admin API karena sandi aslinya hilang; profil, role, dan consent tidak berubah. Mohon diketahui dan direview di PR #62.
- Satria: review tampilan form auth, `/onboarding`, dan `/pengaturan` terhadap frame 2.11.1 dan 2.11.2, lalu kirim `docs/design/tokens.md` dari WBS 1.4, serta siapkan DKIM/DMARC Brevo saat domain final ditetapkan.
- Farros: `SUPABASE_SERVICE_ROLE_KEY` dev terbaru sudah diterima dan terpasang lokal (7 Des), Admin API `200`. Kalau key itu beredar di luar kanal aman, rotasi sekali lagi dan kirim lewat password manager, bukan chat.
- Farros/Satria: uji live Google OAuth **produksi** (`https://mulaipulih.my.id/login`) setelah WBS 7.2 selesai, untuk menutup sisa syarat `D-034` sebelum 13 Des.
- Farros: ganti pesan `409 USERNAME_TAKEN` di `apps/api/src/common/api-exception.filter.ts:33` dan `:57` dari `"Nama samaran sudah dipakai."` menjadi `"Username sudah dipakai."` agar konsisten dengan label UI baru (lihat bagian 8 Des 2026).
- Farros: keputusan naskah legal. `docs/legal/terms-v1.md`, `docs/legal/privacy-v1.md`, dan salinan di `apps/web/src/features/legal/legal-documents.ts` masih memakai "nama samaran". Perubahan naskah berarti versi dokumen baru dan consent ulang, jadi tidak dikerjakan sepihak dari FE.

## Figma Public Redesign (`feat/figma-public-design`) — 4 Des

- Branch eksplorasi `feat/figma-public-design` (di luar 5 branch standar AGENTS 11.1, belum dibuka PR). Isinya rombak UI publik mengikuti frame Figma PULIH TECHCOMFEST (file `W1G618brdZXX1Z6Gi2tMkI`): Beranda `362:661`, Fitur `362:1590`, Bantuan `362:1880`, Edukasi `362:1322`, Logo `385:282`, Palet `362:1059`.
- Token Figma diterapkan di `apps/web/src/app/globals.css` (Forest Green `#184735`, Warm Terracotta `#8e4a1f`, Soft Sage, Surface Cream, dll). Revisi 4 Des: font display Fraunces dilepas, judul memakai Plus Jakarta Sans sesuai frame publik. Nilai dan kontras dicatat di `docs/design/tokens.md`.
- Logo baru "Jeda & Napas" (dua batang jeda + garis napas) digambar inline di `apps/web/src/components/shared/pulih-mark.tsx` serta diekspor ke `apps/web/public/brand/pulih-mark.svg`, `pulih-mark-inverse.svg`, `pulih-mark-mono.svg`, dan favicon `apps/web/src/app/icon.svg`. `jeda-clock.svg` lama dihapus. Aset dan lisensi dicatat di `docs/design/ASSETS.md`.
- Perubahan halaman:
  - Header `public-header.tsx`: logo memakai `PulihMark`.
  - Footer `public-footer.tsx`: ditulis ulang, kolom Panduan & Alat, Bantuan Resmi, Privasi & Keamanan. Tombol "Keluar Cepat (Quick Exit)" dan `apps/web/src/components/shared/quick-exit.tsx` dihapus pada revisi 4 Des (tidak diminta frame terbaru).
  - Navigasi publik `apps/web/src/lib/navigation.ts`: `Kenali Judol` -> `Artikel`, dan `Kenali Diri` diganti `Fitur` ke route baru `/fitur` (eksplorasi; lihat blocker route).
  - Route baru `/fitur` (`apps/web/src/app/(public)/fitur/page.tsx`): hero + pratinjau, band hijau Jeda, dua kartu Nyala/Keuangan berwidget contoh, alat bantu lain, dan bagian batas peran (non-klinis, non-dompet, non-pengawasan).
  - `/bantuan` (`features/public/help-directory.tsx`, `official-help.ts`): hero, kartu hijau prioritas Healing119, direktori nasional gaya baris, langkah pertama 01-03, catatan transparan. Tetap 4 kanal terverifikasi; item `Satgas PASTI / OJK 157` dari Figma tidak dipakai karena belum terverifikasi.
  - `/edukasi` (`page.tsx`, `article-card.tsx`, `article-search.tsx`): judul baru, kartu unggulan lebar + grid, chip kategori, banner refleksi. Cover pakai bidang token bergradien (cincin napas + garis terakota), bukan foto Figma (lisensi belum jelas).
  - Landing `(public)/page.tsx`: rapikan hero, kartu etika gaya baris, hapus bagian kanal bantuan ringkas (pindah ke `/bantuan`). Bagian artikel pilihan memakai kartu ber-cover besar dengan eyebrow kategori, judul, ringkasan, dan tautan `Baca ringkasan` seperti frame `362:902`.
- Revisi 4 Des (pass kesesuaian Figma):
  - Beranda: tiga kartu artikel pilihan jadi kartu ber-cover penuh (bukan baris teks), grid 2 kolom di tablet dan 3 kolom di desktop; kartu memuat kategori, jenis, tanggal tinjauan, ringkasan, dan `Baca ringkasan`.
  - `/fitur`: kartu Nyala memakai eyebrow `02 / NYALA · CATATAN HARIAN`, judul, deskripsi, kartu dalam 7 lingkaran hari (6 tercentang, satu `–`, hari terakhir outline terakota) plus footer `Sen 01: Provisional` / `Hari berat tetap dihitung sebagai proses`. Kartu Keuangan mengikuti pola yang sama (panel `bg-muted`, dua metrik, footer `Lihat Keuangan`).
  - `/edukasi`: kartu unggulan dengan cover besar di kolom kanan dan grid kartu ber-cover; cover placeholder dibuat lebih menarik (gradien sage, cincin, aksen terakota) tanpa aset berlisensi tidak jelas.
  - Hero device `hero-device.tsx`: shell 310x650 dengan bezel 5px, radius luar 37px, radius layar 32px, tiga tombol samping, notch 80x20 dengan pill 32x4, glow sage + hangat, dan bayangan bawah — mengikuti `362:722`.
  - `QuickExit` dihapus dari footer dan berkas komponennya dihapus.
  - a11y `features/public/landing-interactive.tsx`: tabs pilar dapat `aria-controls`, `role="tabpanel"`, `tabIndex` roving, navigasi panah/Home/End.
- Klaim dilarang Figma tidak dipakai: `119 ext. 8`, `Aktif 24 Jam`, `Jeda 3 Menit`, `Napas 4-4-4`, `pertama di dunia`. Wording diganti jujur (tanpa jam layanan).
- Verifikasi: `pnpm --filter @pulih/web lint` dan `typecheck` exit 0; `test` 43 berkas / 206 tes lulus; `build` exit 0 (33 halaman, termasuk `/fitur`). Browser live `1440x900`, `768x1024`, `360x800` tanpa overflow horizontal pada `/`, `/fitur`, `/edukasi`, dan `/bantuan`.
- Review yang dibutuhkan dari Satria (`Handoff ke`): palet, tipografi Plus Jakarta Sans, dan logo adalah wewenang Satria (AGENTS 8.3). Token di `docs/design/tokens.md` masih usulan.
- Blocker:
  - Farros: nomor `119 ext. 8` / `tel:119` dan jam layanan Healing119 belum terverifikasi di repo; saat ini tidak ditampilkan. Perlu keputusan sebelum menampilkan.
  - Farros: route `/fitur` belum ada di tabel route AGENTS 2.1 / TDD. Kalau dipertahankan, perlu ditambahkan atau diganti.
  - Lisensi foto artikel Figma belum jelas; kartu memakai placeholder token sampai aset berlisensi tersedia.

## Figma Public Redesign — Revisi 5 dari Iqbal (4 Des)

- Lima pilar (`features/public/landing-interactive.tsx`): tab kiri kini judul + deskripsi pendek, tab aktif kartu putih ber-border `border-primary/25`, bukan blok sage penuh. Panel kanan memakai `panelTitle` gabungan per pilar (mis. `Pemulihan Perilaku: Jeda & Nyala`), dua sub-kartu via `PillarPreviewCard` (eyebrow, subtitle, nilai besar terakota, deskripsi), dan jaminan grid 2 kolom ber-ikon `Check` tanpa border per baris. Tablist dan panel `items-stretch` di `lg`.
- Batas peran (`app/(public)/fitur/page.tsx`, bagian `batas-aman`): band `rounded-xl bg-muted/60` dihapus, section jadi flush di cream dengan `border-t border-border pt-10` seperti section lain sehingga tidak ada blok beige yang nabrak.
- Edukasi:
  - `article-search.tsx`: field cari jadi pill dengan ikon kaca pembesar, submit lewat Enter (tanpa tombol `Cari` terpisah), chip kategori sebaris dengan field (kanan di desktop, wrap di mobile) memakai `rounded-full`.
  - `article-card.tsx`: estimasi baca `±N menit baca` dihitung dari judul + ringkasan (200 kata/menit, minimal 1 menit), ditaruh di header kartu (kiri kategori, kanan estimasi) dan di featured (`kategori · ±N menit baca`). Label jenis dan baris tanggal/credit dihapus dari kartu list karena keduanya sudah ada di halaman detail.
  - `apps/api/prisma/seed-dev-education.mjs`: 4 artikel dev baru ditambahkan (total 7 = 1 featured + 6 grid, persis `362:1322`). Seed dijalankan ke Supabase dev (`ALLOW_DEV_SEED=1`): `3 admin accounts ready (0 created), 4 new PUBLISHED articles inserted`. **Data backend dev berubah, mohon review Farros di PR.**
- Header (`components/shell/public-header.tsx`): `Masuk` ganti dari `ghost` ke `outline` + `bg-card` + `rounded-full`; `Butuh Jeda` juga `rounded-full`. Dua CTA pill sejajar (`min-h-11`). Pengecualian pill dicatat di `docs/design/tokens.md`.
- Klaim dilarang tetap tidak dipakai; kalkulator tetap `bigint`; label `Healing119` tanpa jam/nomor.
- Verifikasi pasca-revisi: `lint` exit 0, `typecheck` exit 0, `test` 43 berkas / 206 tes lulus, `build` exit 0 (33 halaman termasuk `/fitur`). Browser hidup tanpa overflow horizontal pada `360/390/768/1024/1440` untuk `/`, `/fitur`, `/edukasi`, `/bantuan`; 0 console error.
- Review yang dibutuhkan: Satria (pill header, desain ulang lima pilar), Farros (data seed dev + route `/fitur`), dan keputusan kategori Figma vs kategori DB.

## Status 4 Des (sore)

- PR #37 (`dev-iqbal` -> `develop`) CI hijau dan Farros approved. Gate: jangan merge sebelum Satria review desain/aset.
- Catatan minor Farros diterapkan: badge kartu `03 / Keuangan privat` di `/fitur` diganti `Contoh - Catatan manual` supaya angka sintetis tidak terbaca data nyata atau tersimpan lokal.
- D-030 dicatat: UI publik/workspace P0 dikerjakan sendiri memakai token/komponen yang ada selama frame WBS 3.5 belum turun. Satria tetap pemilik keputusan visual akhir. (Awalnya ditulis D-029, digeser ke D-030 karena D-029 dipakai `dev-eln` untuk allowlist unggahan Karya.)
- Issue #35 (Google OAuth P1): komentar dikirim, menunggu Farros aktifkan provider Google di Supabase dev dan keputusan naskah privasi. Dikerjakan setelah PR #37 merge dan P0 tidak macet.

## Perbaikan review Satria (4 Des malam)

Menindaklanjuti review `@Jo9looo` di PR #37 (CHANGES_REQUESTED). Empat temuan blocking dan tiga minor dibereskan:

- **Focus ring di permukaan `bg-primary`**: kontainer hijau (`public-footer.tsx`, `help-directory.tsx`, `landing-interactive.tsx` kalkulator, `fitur/page.tsx` band Jeda) meng-override lokal `[--ring:var(--primary-foreground)]` sehingga cincin fokus jadi putih dan terlihat (sebelumnya `#184735` di atas `#184735` = 1:1). Slider kalkulator `accent-warm-cta` (1.58:1) diganti `accent-secondary` (`#e9f1ec`, 9.17:1) dan diberi `focus-visible:outline`.
- **Estimasi baca palsu** (`article-card.tsx`): `estimateReadingMinutes` hanya menghitung judul + ringkasan sehingga selalu `±1 menit baca`. Diganti label jujur dari DTO: `Artikel Pulih` atau `Ringkasan sumber` (dari `kind`). Bisa dikembalikan setelah DTO list punya hitungan kata dari `body`.
- **Aset merek**: `pulih-mark-mono.svg` ditambah garis napas agar konsisten dengan varian lain.
- **Copy `/fitur`**: badge `Contoh · Catatan manual` (dari catatan Farros) plus caption "Angka contoh untuk ilustrasi, bukan data akunmu".
- **Minor**: `article-search.tsx` ikon kaca jadi tombol submit (perbaiki celah Enter-only dan `×` native). `hero-device.tsx` raw hex dipindah ke token `--device-button` dan `--device-shadow`. `pulih-mark.tsx` `role="img"` dihapus dan tile varian inverse pakai token `--brand-mark-inverse` (`#e3f0eb`), selaras `pulih-mark-inverse.svg`.
- **Renumber**: D-029 (own-ui) digeser ke **D-030** karena D-029 dipakai `dev-eln`.
- Verifikasi: `lint`/`typecheck` exit 0, `test` 43 berkas / 207 tes lulus, `build` exit 0. Browser: tanpa overflow horizontal di 360/768/1440 untuk `/`, `/fitur`, `/edukasi`, `/bantuan`; 0 console error; computed `--ring` = `#fff` di footer, kalkulator, band Jeda; slider accent `rgb(233,241,236)`.
- Catatan review Satria soal `article-search.tsx`: tombol submit dibuat, tapi link "Reset pencarian" kedua tidak ditambah karena halaman sudah punya satu di empty state.

## PR #37 merged dan sinkronisasi `develop` (4 Des malam)

- PR #37 merge ke `develop` lewat merge commit `ac99217` (Farros merge 14:03, setelah approval ulang Satria di `13:46` dan CI hijau). PR #34 juga sudah merged sebelumnya (`4c8ae28`).
- PR #38 (`[4.7] Finance ledger`, Farros) merge `4200507` empat detik setelahnya. `dev-iqbal` sudah di-merge ulang dari `origin/develop` sehingga HEAD lokal = `4200507`, tidak ada konflik.
- Verifikasi lokal pasca-merge: `@pulih/contracts` build exit 0, `@pulih/web` `typecheck`/`lint` exit 0, `test` 43 berkas / 207 tes lulus, `build` exit 0.
- Branch eksplorasi `feat/figma-public-design` dihapus lokal. Sisa branch: `main`, `develop`, `dev-eln`, `dev-iqbal`, `dev-satria`.
- Berikutnya di `dev-iqbal`: WBS 3.3 Ruang Cerita memakai UI sendiri sesuai `D-030`, setelah menunggu endpoint komunitas P0 dari Farros. `4.10` UI Keuangan sekarang bisa dimulai karena `4.7` sudah masuk `develop`.

## WBS 3.3.1 Ruang Cerita (4 Des malam)

Implementasi UI Ruang Cerita penuh di `dev-iqbal`, memakai endpoint komunitas P0 yang sudah ada di `apps/api/src/modules/community`.

- Berkas baru `apps/web/src/components/ui/textarea.tsx`: textarea dengan gaya sama seperti `Input` (border, ring, `aria-invalid`).
- `apps/web/src/lib/api/query-keys.ts`: kunci `communityStatus`, `communityFeed(userId, filterKey)`, `communityMine`, `communityPost`, `communityComments`, `communityBlocks` (semua scoped `user:<id>`).
- `apps/web/src/features/community/`:
  - `constants.ts`: tipe dari `@pulih/contracts`, label kategori Indonesia, label status, label alasan moderasi, `formatRelativeId`/`formatDateTimeId` (timezone dipin `Asia/Jakarta` supaya tidak ada hydration drift), `buildCommentTree` (satu level balasan, orphan jadi root), `writeBlockReason` (kill switch + suspend).
  - `community-api.ts`: `apiRequest` meng-unwrap envelope `{data, meta}`; list pakai `apiRequest<Item[]>` dan `meta.nextCursor`. Semua mutasi memakai `Idempotency-Key` (`crypto.randomUUID`) di `POST` pos/komentar/laporan. Tipe body diambil dari generated schema (`PostEnvelopeDto["data"]` dll).
  - `post-composer.tsx`: kategori + isi 1000 char, counter, tombol mati saat kill switch/suspend. Reset lewat `key` remount, bukan effect.
  - `post-card.tsx`: teks saja (tanpa linkify/HTML), menu aksi (sunting/hapus/lapor/blokir), dukung + simpan dengan `aria-pressed`, badge status hanya di Kiriman Saya.
  - `comment-thread.tsx`: satu level balasan, aksi balas/lapor/blokir, tanpa balas-ke-balasan.
  - `report-dialog.tsx`: enam alasan pelapor (tanpa kode moderator), catatan ≤500, status terkirim.
  - `block-list.tsx`: daftar blokir + buka blokir.
  - `community-workspace.tsx`: tab Feed / Kiriman Saya / Blokir, filter kategori, filter simpan, muat-banyak cursor, dialog hapus, banner kill switch/suspend, notice.
  - `post-detail.tsx`: kiriman + komentar, form komentar/reply, laporan post & komentar, blokir dari kartu/komentar.
- Route: `app/(user)/cerita/page.tsx` dari shell placeholder ke workspace; `app/(user)/cerita/[id]/page.tsx` baru dengan `export const instant = false` (params URL + `usePathname` di shell, build blocking, Next 16 `blocking-prerender-dynamic`).
- Tes: `constants.spec.ts` (tree, kill switch, label, tanggal), `community-workspace.spec.tsx` (kill switch menutup composer, feed tayang, buat pos + Idempotency-Key, dukung PUT + lapor POST), `post-detail.spec.tsx` (balasan bersarang, komentar dengan `parentId`, form komentar tertutup saat belum tayang).
- Verifikasi: `pnpm --filter @pulih/web lint` exit 0, `typecheck` exit 0, `test` 46 berkas / 222 tes lulus, `build` exit 0 (`/cerita` dan `/cerita/[id]` tergenerasi).
- Belum teruji: browser authed 360/768/1440 (belum ada akun moderator + seed post `APPROVED`, feed dev kosong), laporan/blokir end-to-end ke DB nyata.
- Butuh dari Farros: akun moderator/ADMIN dan seed post `APPROVED` untuk smoke; status `community_write_enabled` di dev.
- Butuh review: Satria (kesesuaian desain/komponen, copy final label), Farros (aturan moderasi, privasi, IDOR endpoint yang dipakai).

## WBS 3.4.1 Pusat Moderasi (`/moderation`) — 4 Des malam

Commit `9b8c3ac` di `dev-iqbal`. Memakai endpoint moderasi yang sudah ada, tanpa perubahan kontrak.

- `apps/web/src/features/moderation/`:
  - `constants.ts`: label keputusan (`APPROVE`/`HOLD`/`REJECT`/`REMOVE`), alasan (`reasonCode`) per scope, label status laporan, aksi audit, `formatRemainingHours`, `formatDateTimeId` (timezone dipin `Asia/Jakarta`).
  - `moderation-api.ts`: `GET /moderation/queue`, `POST /moderation/cases/:targetId/decision`, `POST /moderation/reports/:id/dismiss`, `GET/POST /moderation/sanctions`, `POST /moderation/sanctions/:id/revoke`, `GET/PUT /moderation/feature-flags/community-write`, `GET /moderation/audit-logs`. Semua mutasi `Idempotency-Key` UUID.
  - `queue-panel.tsx` (antrean POST/COMMENT/REPORT + dialog keputusan), `sanction-panel.tsx` (terbitkan/cabut sanksi), `flag-panel.tsx` (kill switch tulis Ruang Cerita), `audit-panel.tsx` (log audit cursor), `case-dialogs.tsx`, `moderation-workspace.tsx` (tab + role gate `MODERATOR`/`ADMIN`).
- `app/(admin)/moderation/page.tsx` diganti dari placeholder ke workspace.
- Dialog memakai `key` remount untuk reset state (lint `react-hooks/set-state-in-effect` menolak reset di effect). Form validasi kustom pakai `noValidate`.
- Tes: `constants.spec.ts`, `queue-panel.spec.tsx`, `flag-panel.spec.tsx`, `sanction-panel.spec.tsx` (13 tes) lulus.
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 50 berkas / 235 tes, `build` 0 (`/moderation` tergenerasi).
- Belum teruji: aksi moderasi ke DB nyata (menunggu akun moderator dev).

## WBS 3.4.2 Panel Admin (`/admin`) — 4 Des malam

Commit `98064d9` di `dev-iqbal`. Melengkapi placeholder `/admin` dengan empat alur admin yang endpoint-nya sudah ada.

- `apps/web/src/features/admin/`:
  - `constants.ts`: tipe dari `@pulih/contracts` generated (partner/job/dispute/editorial), label status Indonesia, `karyaReasonLabel`, `articlePublishable` (blokir terbit bila `requiresClinicalReview` atau tanpa sumber), `isValidSlug`, `articleTextHasUnsupportedMarkup`, `excerpt`.
  - `admin-api.ts`: `GET /admin/partners|jobs|disputes`, `POST /admin/partners/:id/decision`, `POST /admin/jobs/:id/decision`, `POST /admin/disputes/:id/resolve`, `GET/POST/PATCH /admin/articles`, `POST /admin/articles/:id/{submit-review,review,publish,archive}`, plus `GET /education/categories`. Mutasi keputusan pakai `Idempotency-Key`.
  - `partner-panel.tsx`, `job-panel.tsx`, `dispute-panel.tsx`, `article-panel.tsx` + `article-form.tsx`, `admin-workspace.tsx` (tab Mitra/Pekerjaan/Sengketa/Artikel/Catatan, role gate `ADMIN`).
  - `job-panel.tsx` hanya menawarkan pendanaan valid: `SANDBOX_FUNDED` untuk pekerjaan demo, `CONFIRMED` untuk pekerjaan nyata, mengikuti `assertFundingPublishInvariant` di `karya-rules.ts`. Pendanaan bukan escrow ditulis eksplisit di dialog.
  - `article-panel.tsx` mengikuti state machine API: DRAFT/REVISION_REQUIRED -> PENDING_REVIEW -> PUBLISHED atau REVISION_REQUIRED/REJECTED -> ARCHIVED. Terbit wajib centang `confirmNoClinicalGuidance`.
  - Tab `Catatan` jujur: verifikasi kredensial profesional belum punya endpoint, jadi tidak ada tombol palsu; kill switch mengarah ke Pusat Moderasi.
- `app/(admin)/admin/page.tsx` diganti dari placeholder ke `AdminWorkspace`.
- `apps/web/src/lib/format.ts` ditambah `formatDateTimeId` (dipakai bersama moderasi dan admin); `features/moderation/constants.ts` kini re-export dari sana.
- Tes: `constants.spec.ts`, `panels.spec.tsx` (partner/job/dispute), `article-panel.spec.tsx` (buat draf + terbit) — 10 tes lulus.
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 53 berkas / 245 tes, `build` 0 (`/admin`, `/moderation` tergenerasi).
- Belum teruji: aksi admin ke DB nyata (menunggu akun ADMIN + mitra/pekerjaan/sengketa seed).
- Butuh review: Farros (aturan bisnis pendanaan, state machine artikel, otorisasi), Satria (tata letak panel dan kesiapan skinning `D-030`).

## WBS 4.5.1 Daftar & Detail Karya (`/karya`, `/karya/[id]`) — 5 Des

Commit `021d6e0` di `dev-iqbal` (PR #41). UI sendiri sesuai `D-030`, tanpa perubahan kontrak API.

- `apps/web/src/lib/api/idempotency.ts`: helper `useIdempotencyKeys` (satu UUID per signature payload, `reset()` setelah sukses) — pola yang sama dipakai form check-in, sekarang dipakai bersama.
- `apps/web/src/features/karya/`:
  - `constants.ts`: tipe dari `@pulih/contracts` generated, label enum Indonesia, `formatIdr` (grup digit string, tanpa lewat `Number`), `formatDuration`, `formatDeadline`, `claimBlockedReason`.
  - `karya-api.ts`: `useKaryaSkills`, `useKaryaJobs` (infinite, filter `q`/`skillCode`/`demoOnly`, `meta.nextCursor`), `useKaryaJob`, `useClaimJob` (`Idempotency-Key` ditahan per percobaan), `karyaErrorMessage`.
  - `job-card.tsx`, `job-filters.tsx`, `karya-workspace.tsx`, `job-detail.tsx`.
- Route: `app/(user)/karya/page.tsx` diganti dari placeholder; `app/(user)/karya/[id]/page.tsx` baru dengan `export const instant = false` (params URL + `usePathname` di shell).
- Perilaku kunci:
  - Daftar hanya menampilkan apa yang API tandai `OPEN` + pendanaan jelas + mitra `VERIFIED`; label `fundingLabel`, `Sandbox demo`, dan `nonEscrowNotice` selalu tampil agar pekerjaan demo tidak terbaca sebagai pembayaran nyata.
  - Tombol ambil hanya mencerminkan `isClaimable` + `claimBlockedReason`; server tetap penentu akhir.
  - `409 SLOT_UNAVAILABLE` memunculkan pesan kuota penuh + tombol `Muat ulang pekerjaan` (refetch), `403` menjelaskan penolakan ambil pekerjaan mitra sendiri, `404` menjelaskan pekerjaan sudah tidak tayang.
  - Filter keterampilan gagal dimuat tidak memblokir daftar pekerjaan (banner ringan, daftar tetap tampil).
- Tes: `constants.spec.ts`, `karya-workspace.spec.tsx` (kartu + label, empty state, filter `q`/`skillCode` terkirim, error 503), `job-detail.spec.tsx` (klaim + header `Idempotency-Key`, `409`, `403`, tombol mati saat kuota habis) — 12 tes.

## WBS 4.5.2 Editor Pekerjaan Mitra (`/partner`) — 5 Des

Commit `38dc224` di `dev-iqbal` (PR #41).

- `apps/web/src/features/karya/partner/`:
  - `partner-schema.ts`: mirror `CreatePartnerJobDto`/`UpdatePartnerJobDto` (batas `JOB_LIMITS`), konversi `datetime-local` WIB `<->` RFC3339 (`+07:00`), `toCreatePayload`, `toUpdatePayload` (kirim `revision`, tanpa `demoOnly`).
  - `partner-api.ts`: `usePartnerProfile` (404 = belum jadi mitra), `useApplyPartner`, `usePartnerJobs`, `useCreatePartnerJob`, `useUpdatePartnerJob`, `useSubmitPartnerJobReview`, `useClosePartnerJob`, `partnerErrorMessage`.
  - `partner-apply.tsx`, `job-editor.tsx`, `partner-workspace.tsx`.
- Route: `app/(partner)/partner/page.tsx` diganti dari placeholder ke `PartnerWorkspace`.
- Perilaku kunci:
  - Pendaftaran mitra berstatus `PENDING`; editor pekerjaan tidak muncul sebelum admin memverifikasi. Status ditangguhkan dijelaskan tanpa tombol palsu.
  - Hanya `DRAFT` yang bisa disunting; `PATCH` selalu mengirim `revision` terkini (409 = data berubah, minta muat ulang). `demoOnly` terkunci setelah dibuat.
  - `Kirim untuk ditinjau` dan `Tutup pekerjaan` memakai `Idempotency-Key`; alasan tutup dari enum API (4 pilihan relevan).
  - Catatan tinjauan admin (`reviewReasonCode` + `reviewNote`) tampil di kartu pekerjaan mitra.
  - Status pendanaan (`fundingLabel`) read-only; tidak ada tombol untuk mengubah pendanaan dari UI mitra.
  - `aria-describedby` dipasang di semua field editor dan form pendaftaran (hint tetap terbaca saat error muncul).
- Tes: `partner-schema.spec.ts` (validasi batas, tenggat lampau, maks 5 skill, konversi WIB, `revision` pada PATCH), `partner-workspace.spec.tsx` (form pendaftaran saat 404, editor tertutup saat `PENDING`, catatan admin tampil, buat draf + `Idempotency-Key`, `revision: 5` pada PATCH) — 12 tes.
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 58 berkas / 269 tes, `build` 0 (`/karya`, `/karya/[id]`, `/partner` tergenerasi).
- Belum teruji: browser authed 360/768/1440 dan aksi ke DB nyata (belum ada akun PARTNER `VERIFIED` + seed pekerjaan, dan `dev-iqbal` belum boleh push selama PR #40 terbuka).
- Butuh dari Farros: akun mitra dev `VERIFIED` + seed pekerjaan `OPEN`/`SANDBOX_FUNDED` untuk smoke; konfirmasi `Idempotency-Key` wajib di `POST /partner/jobs` dan `POST /karya/jobs/:id/claim`.
- Butuh review: Farros (4.5.1: kontrak klaim, kuota, privasi data pekerja), Satria (4.5.2: tata letak editor, hierarki kartu, kesiapan skinning `D-030`).

## PR #41 Perbaikan Review Satria — 5 Des

Menindaklanjuti `CHANGES_REQUESTED` dari Satria di PR #41. Commit `78e6e61` dan `ce2acbd` di `dev-iqbal`. Tanpa perubahan kontrak API.

- `EditJobPanel` diberi `key` `${job.id}-${job.revision}` sehingga berpindah draf memaksa remount dan isi draf lama tidak terbawa ke `PATCH` job lain.
- `toUpdatePayload` selalu mengirim `skillRequirements`, termasuk `[]`, jadi menghapus semua keterampilan benar-benar tersimpan (backend hanya membersihkan bila nilainya dikirim).
- Galat `Tutup pekerjaan` dirender di dalam `DialogContent` dan state mutasi direset tiap dialog dibuka.
- `/karya/[id]` menampilkan `paymentCommitment`; `claimBlockedReason` memeriksa `isClaimable` sebagai pengaman terakhir setelah cek status/kuota/tenggat.
- Draft pencarian dinaikkan ke `KaryaWorkspace` (`query` + `onQueryChange`), jadi `Hapus filter` di form maupun `EmptyState` membersihkan kotak cari. `useEffect` dihindari karena lint `react-hooks/set-state-in-effect`.
- Minor: pesan sukses sunting memakai `updated.title`; `/karya` `robots: noindex`; `formatDeadline` re-export `formatDateTimeId`; checkbox sandbox terkunci saat profil mitra `demoOnly`.
- Ditunda: `usePartnerJobs` masih halaman pertama (`useInfiniteQuery` belum perlu, belum ada mitra dengan >20 pekerjaan).
- Tes: `partner-schema.spec.ts` (skill kosong pada PATCH), `partner-workspace.spec.tsx` (PATCH `skillRequirements: []`, pesan judul hasil respons, pindah draf, galat tutup di dialog), `constants.spec.ts` (`isClaimable`), `job-detail.spec.tsx` (komitmen bayar, tombol mati saat `isClaimable: false`), `karya-workspace.spec.tsx` (reset membersihkan pencarian).
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 58 berkas / 275 tes, `build` 0.
- Belum teruji: uji browser authed dengan DB nyata di head ini.
- Status review: Satria `APPROVED` di `02f9984`; Farros `CHANGES_REQUESTED` di `02f9984` (satu P1 + dua minor, lihat bagian berikut).

## PR #41 Perbaikan Review Farros — 5 Des

Menindaklanjuti `CHANGES_REQUESTED` dari Farros (komentar inline `partner-workspace.tsx:223`). Commit `76aeed7` dan `094280b` di `dev-iqbal`. Tanpa perubahan kontrak API.

- P1: `PartnerJobRow` kini menerima prop `locked` dari `PartnerWorkspace` (`editingJobId === job.id`). Selagi draf itu terbuka di editor atau `PATCH`-nya belum selesai, tombol `Kirim untuk ditinjau` dan `Tutup pekerjaan` baris itu nonaktif dengan keterangan singkat. Simpan hanya bisa jalan selama editor terbuka, jadi satu kondisi menutup kedua kasus; `onDone` setelah simpan sukses membukanya lagi. Ini mencegah pengajuan memakai tarif/kriteria lama dan mencegah `PATCH` menabrak draf yang sudah keluar `DRAFT`.
- Minor 2: fixture tenggat tetap (`constants.spec.ts`, `job-detail.spec.tsx`, `karya-workspace.spec.tsx`, `partner-schema.spec.ts`) kini membekukan hanya `Date` di `beforeEach` (`vi.useFakeTimers({ toFake: ["Date"] })` + `setSystemTime`), timer tetap nyata agar `waitFor` jalan. Suite tidak lagi pecah setelah 31 Des 2026.
- Minor 1 (jalur daftar mitra dari navigasi user biasa): ditunda, itu keputusan navigasi/produk, bukan bagian PR ini.
- Tes baru: `partner-workspace.spec.tsx` memastikan aksi status terkunci saat editor draf itu terbuka dan saat simpan berjalan, lalu terbuka lagi setelah simpan selesai.
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 58 berkas / 276 tes, `build` 0.
- Belum teruji: uji browser authed dengan DB nyata di head ini.

## PR #41 Re-review Farros Kedua — 5 Des

Farros `CHANGES_REQUESTED` lagi di `3f23671`: kunci hanya mengikuti ID editor aktif, jadi membuka draf B saat `PATCH` draf A masih jalan membuka lagi aksi status draf A. Commit `abca18b`.

- State `saving` dinaikkan ke `PartnerWorkspace`; `CreateJobPanel` dan `EditJobPanel` melaporkan awal/akhir simpan lewat `onSavingChange` (`onSettled`), bukan cuma mengandalkan `editor` aktif.
- `PartnerJobRow` menerima `locked = saving || editingJobId === job.id`, jadi semua baris terkunci selama simpan berjalan dan "Sunting draf" tidak bisa membuka editor lain di tengah simpan. Tombol aktif lagi setelah request selesai.
- `partner-workspace.spec.tsx`: tes dua draf dengan `PATCH` pertama ditunda (baris tersimpan tetap terkunci, editor lain tak bisa dibuka, lalu terbuka lagi setelah selesai), plus `Date` dibekukan di `beforeEach` karena fixture memakai tenggat tetap 2027.
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 58 berkas / 277 tes, `build` 0.

## WBS 4.6 Alur Tugas Karya (pekerja + panel hasil mitra) — 5 Des

UI sendiri sesuai `D-030`, memakai endpoint Karya yang sudah ada di `develop`, tanpa perubahan kontrak API. Empat commit di `dev-iqbal`: `8f2bc84`, `c67b64c`, `9a0062e`, `1aead4f`.

- `apps/web/src/features/karya/`:
  - `constants.ts` ditambah: tipe `KaryaAssignment`/submission/payment/dispute dari `@pulih/contracts`, label status assignment/pembayaran/sengketa/keputusan tinjauan, batas unggah `D-029` (`SUBMISSION_MAX_BYTES` 10 MiB / `PAYMENT_PROOF_MAX_BYTES` 5 MiB, mime allowlist), predikat state machine `canStartAssignment`/`canSubmitAssignment`/`canReviewAssignment`/`canRequestRevision`/`canDisputeAssignment`/`canSubmitPaymentProof`/`canConfirmPayment`, `latestSubmission`.
  - `upload.ts`: `signAndUpload` (`POST /uploads/sign` lalu `PUT` ke signed URL, hanya `objectKey` yang dikembalikan), `getSignedDownloadUrl`, `uploadValidationError` (validasi tipe+kosong+batas sebelum request).
  - `assignment-api.ts`: `useKaryaAssignments` (infinite, `roleView` + cursor), `useKaryaAssignment`, `useStartAssignment`, `useCreateSubmission`, `useOpenDispute`, `useConfirmPayment`, `assignmentErrorMessage`. Semua mutasi `Idempotency-Key`.
  - `assignment-workspace.tsx` (daftar pekerja, filter status, empty/error/loading), `assignment-detail.tsx` (state machine pekerja + history + aksi), `submission-form.tsx` (`TEXT`/`FILE`/`TEXT_AND_FILE` per `deliverableTypeSnapshot`), `submission-history.tsx`, `dispute-form.tsx`.
  - `partner/partner-api.ts` ditambah `useReviewSubmission` + `useSubmitPaymentProof`.
  - `partner/review-dialog.tsx`: APPROVE/REVISE/REJECT, alasan wajib min 5 untuk REVISE/REJECT, REVISE nonaktif saat jatah habis atau tenggat lewat.
  - `partner/payment-proof-form.tsx`: `amountIdr` terkunci ke `rewardSnapshot` (tanpa input nominal), unggah `KARYA_PAYMENT_PROOF`; bukti bukan status Paid (pekerja tetap mengonfirmasi lewat `confirm-payment`).
  - `partner/partner-workspace.tsx`: panel baru "Hasil masuk" (`roleView=PARTNER`), tombol tinjau/bukti bayar/sengketa per baris.
- Route: `app/(user)/karya/saya/page.tsx` + `app/(user)/karya/saya/[id]/page.tsx` (baru, `export const instant = false`).
- `apps/web/src/test/karya-fixture.ts`: fixture assignment sintetis dipakai lintas spec.
- Tes: `constants.spec.ts` (label + predikat state machine + `latestSubmission`), `upload.spec.ts` (validasi, `signAndUpload` PUT, signature ganda tidak terpanggil), `assignment-workspace.spec.tsx`, `assignment-detail.spec.tsx` (start, submit + `Idempotency-Key`, wajib berkas `FILE`, catatan revisi, konfirmasi bayar, sengketa min 10, `409` reload, `404`), `partner/review-dialog.spec.tsx`, `partner/payment-proof-form.spec.tsx`, `partner/partner-workspace.spec.tsx` (panel hasil masuk).
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 63 berkas / 310 tes, `build` 0 (`/karya/saya`, `/karya/saya/[id]` tergenerasi).
- Belum teruji: browser authed 360/768/1440 dan unggah storage nyata (butuh bucket `pulih-private-uploads` + `SUPABASE_SERVICE_ROLE_KEY`); aksi ke DB nyata (menunggu assignment pekerja dev dengan mitra `VERIFIED`).
- Butuh dari Farros: akun pekerja + assignment dev untuk smoke, konfirmasi `Idempotency-Key` wajib di `POST /karya/submissions/:id/review`, `POST /:id/disputes`, `POST /:id/payment-proof`, `POST /:id/confirm-payment`.
- Butuh review: Farros (state machine assignment, uang/bukti bayar, privasi berkas pekerja), Satria (tata letak workspace pekerja + panel hasil mitra, copy, kesiapan skinning `D-030`).

## Issue #44 Tautan Verifikasi Email — 5 Des

Dua gejala terpisah dari satu laporan. Keduanya sudah merge ke `develop`.

### PR A — token tidak lagi habis oleh prefetch (PR #48, merged `f512d52`)

- Akar masalah: `GET /auth/callback` langsung memanggil `verifyOtp`, jadi pratinjau tautan atau scanner di klien email menghabiskan token sekali pakai sebelum tab asli membukanya. Bukti di issue: akun `7cc77b9c` verify sukses lalu `403 otp_expired` beberapa detik kemudian, tetapi login manual berhasil.
- `apps/web/src/app/auth/callback/route.ts`: `GET` hanya menukar `code` PKCE. `token_hash` diteruskan ke `/konfirmasi?token_hash=…&type=…&next=…` tanpa `verifyOtp`. `POST` baru di route yang sama menjalankan `verifyOtp` di balik cek same-origin (`Origin` dan `Sec-Fetch-Site`), menulis cookie sesi, lalu membalas `303`. Semua redirect `GET`/`POST` membawa `Cache-Control: no-store`; POST tanpa `Origin` dan tanpa `Sec-Fetch-Site` ditolak `403`.
- `apps/web/src/app/(auth)/konfirmasi/page.tsx` + `apps/web/src/features/auth/confirm-email-form.tsx`: form POST biasa (`method="post"`), jadi submit manusia tidak pernah di-prefetch. Tautan tanpa parameter menampilkan penjelasan dan jalan keluar, bukan form. `type=recovery` memakai copy dan tombol sendiri ("Lanjut atur ulang kata sandi") serta fallback ke `/lupa-password`; tombol submit nonaktif setelah ditekan agar klik ganda tidak memakai token dua kali.
- `expired-link-slot.tsx` digeneralisasi: `?tautan=kedaluwarsa` (token mati, ada hint coba masuk dulu di `/verifikasi-email`) dan `?tautan=tidak-lengkap` (tautan datang tanpa parameter). Halaman `/atur-ulang-password` memakai penanda yang sama dengan copy sendiri.
- Template email Supabase dan `emailRedirectTo` tidak diubah, jadi email lama ikut terperbaiki.
- Tes: `route.spec.ts` (GET: forward `token_hash`, PKCE tetap exchange, `error=` -> `kedaluwarsa`, tanpa parameter -> `tidak-lengkap`, origin proxy, header `no-store`; POST: verify + cookie + `303`, token kedaluwarsa, tolak cross-site `403`, tolak POST tanpa header origin, parameter kurang, tujuan recovery), `auth-extras.spec.tsx` (slot dua penanda, form konfirmasi, varian recovery, tombol nonaktif), `auth-routes.spec.tsx` (metadata `/konfirmasi`).
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 63 berkas / 328 tes, `build` 0 (`/konfirmasi` statis).

### PR B — indikator sesi di header publik (PR #52, merged `1ea2161`)

- `PublicHeader` selalu merender `Masuk`/`Daftar Akun`, jadi pengguna yang sudah login di halaman publik tetap diberi tahu bahwa dirinya belum masuk. Sekarang header membaca `useSession`: pengguna masuk melihat `Buka Dashboard` di desktop dan di drawer mobile, sedangkan tautan tamu disembunyikan. Selagi `session.loading`, placeholder berukuran tetap mencegah kedip tamu -> masuk, dan placeholder menghormati `prefers-reduced-motion` (`motion-reduce:animate-none`).
- `useSession` kini punya jalur gagal: `getUser()`/`getSession()` yang reject jatuh ke `keluar`, jadi header tidak tertahan di placeholder saat Supabase Auth tak terjangkau.
- `OnboardingGate` tetap sumber kebenaran redirect; header hanya menampilkan label, tanpa mendeteksi status onboarding (disetujui kedua reviewer).
- Tes `public-header.spec.tsx` (tamu, pengguna masuk, state loading, drawer mobile) dan dua tes baru di `use-session.spec.tsx` untuk jalur gagal.
- Verifikasi penuh di head `3e5dd91`: `lint` 0, `typecheck` 0, `test` 64 berkas / 334 tes, `build` 0.

### Sisa untuk menutup #44

- Uji live Gmail di staging (klik pertama, status konfirmasi, login, onboarding). Butuh `CONSENT_CURRENT_VERSIONS` terpasang di staging (#42).

## Uji live staging WBS 1.9 (#42) — 5 Des

- Konfigurasi staging (`CONSENT_CURRENT_VERSIONS` versi `2026-11-30-v1` untuk `terms`/`privacy`, `intervention` `2026-12-01-v1`) terpasang oleh Satria; dicek ulang: `https://api-dev.mulaipulih.my.id/api/v1/health` `200`, `/ketentuan` & `/privasi` `200`, `GET /me/consent-versions` tanpa sesi `401`.
- Alur live di `https://dev.mulaipulih.my.id` dengan akun sintetis baru: `/register` -> `/verifikasi-email` -> login -> `/onboarding` (`409 PROFILE_SETUP_REQUIRED`) -> `POST /me/bootstrap` `200` -> Langkah 2 membuka kedua dokumen (`documentUrl` `https://dev.mulaipulih.my.id/ketentuan` dan `/privasi`, kedua `200`) -> `POST /me/consents` `200` (terms + privacy) -> `/dashboard` -> `PATCH /me` ubah zona waktu `200` -> logout ke `/login`, lalu `/dashboard` balik `?sesi=kedaluwarsa`.
- Bukti DB (`pulih_private`): profil `2047f072-be41-4d5e-956e-e9ac0fc4803b` (`uji_wbs19_18915`, `Asia/Makassar`, `ACTIVE`), `consents` terms & privacy `v2026-11-30-v1` aktif, `audit_logs` `consent_granted` x2. Laporan lengkap ada di komentar #42.
- Catatan: `POST /me/consents` mengembalikan `200` (controller `@HttpCode(200)`), bukan `201` seperti di teks komentar #42.
- Catatan: `SUPABASE_SERVICE_ROLE_KEY` di `apps/api/.env` lokal `401` ke `auth/v1/admin/*`, jadi konfirmasi email akun uji diset lewat `DIRECT_URL` (setara aksi Admin API). Perlu service role key dev yang aktif untuk uji admin berikutnya.
- Akun uji `uji.wbs19.1796496118915@pulih.test` (auth id `2784d3ea-045f-4ffc-af73-d7c2b52875ef`) dan `uji.wbs19@pulih.test` masih ada, menunggu konfirmasi untuk dibersihkan.

## WBS 4.10 F05 Keuangan UI (`/keuangan`) — 6 Des

Mengganti stub `ModuleShellPage` `/keuangan` menjadi halaman kerja nyata di atas kontrak Finance `@pulih/contracts` (tanpa perubahan API; WBS 4.7/4.8/4.9 sudah di `develop`). Rancangan: `docs/superpowers/specs/2026-12-06-wbs-4-10-keuangan-ui-design.md`. Lima commit di `dev-iqbal`: `bfce784`, `f8cc608`, `69d41ed`, `f8bd299`, `731bb0f`.

- `apps/web/src/features/finance/`: `constants.ts` (tipe kontrak, `normalizeIdrInput`/`toIdrPayload`, `resolveFinancePeriod`, `todayIsoDate`), `schema.ts` (Zod), `finance-api.ts` (semua hook TanStack Query finance, mutasi ber-`Idempotency-Key`, invalidasi area `finance` + `dashboard`), `finance-summary-panel.tsx`, `transaction-form.tsx`, `transaction-panel.tsx`, `void-reason-dialog.tsx` (gerbang alasan bersama semua void), `debt-panel.tsx`, `goal-panel.tsx`, `karya-import-panel.tsx`, `keuangan-workspace.tsx` (gerbang sesi + ringkasan + tab Catatan/Utang/Tujuan).
- Perilaku kunci: nominal selalu string integer (`"250000"`), desimal/koma ditolak; `summary.disclaimer`/`goal.disclaimer`/`projection.disclaimer` selalu dirender; defisit (`summary.isDeficit`, `projection.isDeficit`) diberi lencana tegas; `gamblingExpenseIdr` hanya di kartu privat sendiri; proyeksi sembunyikan estimasi bulan saat `INTEREST_NOT_PROJECTED`, tampilkan `supportReferral` saat defisit; void pembayaran utang lewat `/finance/debts/:id/payments/:paymentId/void` dengan alasan; koreksi (`replacement`) hanya untuk entri `MANUAL`, entri `DEBT` tanpa tombol Batalkan (backend `409`); impor Karya butuh centang eksplisit, nonaktif untuk `demoOnlySnapshot` & yang sudah diimpor.
- Diubah: `apps/web/src/app/(user)/keuangan/page.tsx` (pakai `KeuanganWorkspace`), `apps/web/src/lib/api/query-keys.ts` (+6 kunci finance), `query-keys.spec.ts`.
- Tes: `constants.spec.ts` (normalisasi IDR, periode, tanggal lokal), `keuangan-workspace.spec.tsx` (disclaimer + defisit + kartu judi, ledger kosong, sandbox Karya nonaktif, aksi koreksi hanya entri `MANUAL`), `keuangan-route.spec.tsx` (`/keuangan` terlindungi + tab), `query-keys.spec.ts` (kunci finance dibersihkan saat logout).
- Verifikasi penuh: `lint` 0, `typecheck` 0, `test` 67 berkas / 352 tes, `build` 0 (`/keuangan` tergenerasi).
- Belum teruji: browser authed 360/768/1440 dan smoke ke API staging (butuh sesi user aktif + data finance sintetis).
- Butuh dari Farros: konfirmasi endpoint void entri `KARYA` tanpa `replacement` memang `409`/`422` (UI sudah memblokir koreksi non-`MANUAL`), dan smoke staging setelah merge.
- Butuh review: Farros (aturan uang, idempotensi, void/proyeksi, privasi kartu judi), Satria (tata letak + copy, kesiapan skinning `D-030`).

### Tindak lanjut review Satria (`Jo9looo`, 6 Des)

Review `CHANGES_REQUESTED` pada PR #60 (`12b160f`) ditindaklanjuti di 5 commit `dev-iqbal`: `720d096`, `783fa03`, `df8a566`, `8405566`, `877ddea`.

- P0 build: `/keuangan` kini di-`Suspense` di `app/(user)/keuangan/page.tsx` supaya `todayIsoDate()` tidak dibaca saat prerender (`cacheComponents`). `pnpm build` hijau di `.next` bersih; `/keuangan` tergenerasi.
- P1 a11y: `debt-panel.tsx` `ProjectionCalculator` memakai `id` berprefix `debt.id` sehingga 2 utang aktif tidak lagi menduplikasi 5 HTML `id`; label `htmlFor` tetap unik. Sekalian: input tidak valid (desimal/koma) kini menampilkan pesan validasi, bukan diam-diam jadi `undefined`.
- P1 copy: `karya-import-panel.tsx` empty state menyebut pekerja sebagai yang mengonfirmasi penerimaan (`PRD FR-04.3`, `TDD 5.2`).
- P1 grafik: `finance-summary-panel.tsx` menambah bar kategori proporsional (`bg-primary` masuk, `bg-destructive` keluar, `aria-hidden` pada bar, nominal tabular jadi teks alternatif). Rasio memakai `BigInt` (bukan float). Banner defisit menambah tautan `/bantuan`.
- Minor ditunda: `TransactionForm` `categoryId` controlled (edge-case, non-blocking).
- Tes naik ke 67 berkas / 352 tes (baru: bar kategori + teks alternatif, tautan `/bantuan`, id proyeksi unik, copy Karya).
- **Merged 7 Des**: PR #60 (head `d6ceef4`) di-approve Satria + Farros, CI hijau, merge commit `08d6efb` ke `develop`.
- Sisa: browser authed 360/768/1440 + smoke staging belum dijalankan (rencana WBS 4.11 setelah tampil di staging).

## WBS 4.11 Design QA dan copy minor `/bantuan` — 7 Des

Tindak lanjut catatan minor audit Satria (`docs/design/copy-and-referral-review.md` L32, L51) pada `/bantuan` (`PRD FR-06.1`).

- `apps/web/src/features/public/help-directory.tsx`: headline diganti jadi "Bantuan resmi dan rujukan tepercaya saat kamu membutuhkannya." (menghapus frasa "kapan pun dibutuhkan" yang berpotensi dibaca sebagai janji siaga 24 jam); kartu utama Healing119 kini menampilkan `healingChannel.summary` yang jujur menyatakan jam operasional mengikuti penyelenggara.
- `apps/web/src/app/(public)/public-routes.spec.tsx`: regex heading baru + assertion teks summary Healing119.
- Commit `6ece828` di branch sementara `dev-iqbal-followup` (base `origin/develop` `e022ced`). Tes: `lint` 0, `typecheck` 0, `test` 64 berkas / 335 tes, `build` 0.
- **Merged 7 Des**: PR #61 di-approve Satria + Farros, CI hijau, merge commit `dcf333f` ke `develop`.
- Sisa: verifikasi visual final Satria (Design QA 4.11) di staging.
- Catatan branch: `dev-iqbal-followup` hanya dipakai untuk PR #60 dan #61. Setelah keduanya merge, branch dihapus lokal dan remote (7 Des) sesuai `AGENTS 11.1`. WBS 6.2 dikerjakan di `dev-iqbal`, bukan di branch sementara.

## WBS 6.2 Playwright E2E P0 — 7 Des

Gate rilis `docs/release/wbs-7-1-production-readiness.md` bagian 6.2, dijalankan lawan staging karena middleware, API, dan sesi Supabase hanya berperilaku seperti produksi di sana.

- Baru di `apps/web`: `playwright.config.ts`, `e2e/helpers.ts`, `e2e/public.spec.ts`, `e2e/screening.spec.ts`, `e2e/auth.spec.ts`, `e2e/responsive.spec.ts`, `e2e/checkin.spec.ts`, `e2e/keuangan.spec.ts`.
- `apps/web/package.json`: `@playwright/test` 1.65.2 (tidak punya install script, jadi `pnpm install` tidak mengunduh browser) dan skrip `test:e2e`. Root `pnpm test:e2e` tetap milik API, jadi CI tidak berubah.
- Config: satu project chromium 1440x900, `workers: 1`, `retries: 0`, `forbidOnly: true`, `screenshot`/`video`/`trace` `off` karena halaman uji memuat jawaban refleksi dan catatan keuangan privat (`AGENTS 10`).
- Hasil nyata 7 Des lawan `https://dev.mulaipulih.my.id`: **30 lulus, 0 skip, 0 gagal**, 40.5 detik. `typecheck` 0, `lint` 0, `test` 67 berkas / 352 tes, `build` 0 setelah `.next` dihapus. Akun E2E `e2e.wbs62@pulih.test` (role `USER`).
- Yang lulus: Jeda satu klik dari beranda, `/bantuan` tanpa klaim `24 jam` dan semua tautan luar `rel="noopener noreferrer"`, refleksi anonim tuntas tanpa satu pun request membawa jawaban (T06/T09), redirect anonim ke `/login?sesi=kedaluwarsa&lanjut=...` untuk 5 route terlindungi, dan tanpa overflow horizontal di 360/768/1440 pada 5 route publik.
- 30 tes lulus, 0 skip, 0 gagal lawan staging dengan akun sintetis `e2e.wbs62@pulih.test`. **Gate 6.2 tertutup.** Run pertama 29/30 karena selector `getByRole("heading", { name: /Nyala/ })` kena 3 heading (strict mode); dipersempit ke `/Check-in Harian/` lalu 30/30.
- Commit `5e09fdb` (kode) dan `b0d5cdd` (laporan) di `dev-iqbal`. **PR #62 merge ke `develop` 7 Des (merge commit `35efdf1`, tanpa hapus `dev-iqbal`).** Laporan: `docs/release/wbs-6-2-e2e-report.md`.
- Catatan untuk Satria: `@playwright/test` ikut terpasang di tahap builder `apps/web/Dockerfile` (tidak masuk runtime standalone), dan Playwright belum jalan di CI. `.dockerignore` dan workflow tidak diubah.

## Issue #56 Penyederhanaan Onboarding dan Copy Akses Tanpa Akun — 7 Des

Keputusan Farros 5 Des (Pilihan A, adopsi usulan `@norelac`). Semua frontend; tanpa migrasi DB dan tanpa perubahan kontrak backend. Dikerjakan di `dev-iqbal` tepat setelah PR #62 merge.

- `apps/web/src/features/auth/register-form.tsx`: blok baru di dekat centang 18+ yang menawarkan akses tanpa akun untuk pengunjung di bawah 18 tahun lewat empat tautan `target="_blank" rel="noopener noreferrer"` (`/edukasi`, `/jeda`, `/skrining`, `/bantuan`). Consent Terms/Privacy tetap di `/onboarding` (`D-025`), tidak dipindah.
- `apps/web/src/features/auth/use-session.ts`: `SessionState` menambah `username` dari `user_metadata.username` (hint lintas tab/perangkat, tanpa `sessionStorage`), `null` saat `keluar`. Hanya petunjuk prefill; profil backend tetap sumber kebenaran.
- `apps/web/src/features/auth/onboarding-flow.tsx`: `BootstrapProfileStep` mengisi nama samaran dari metadata; dropdown zona waktu dibuang dan diganti info read-only zona terdeteksi (`Intl.DateTimeFormat().resolvedOptions().timeZone`, fallback `Asia/Jakarta`) plus input hidden; zona bisa diubah di `/pengaturan`.
- `apps/web/src/features/auth/schema.ts`: regex zona dilonggarkan jadi `/^(?:UTC|[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)+)$/` supaya zona multi-segmen (`America/Argentina/Buenos_Aires`) dan `UTC` diterima; backend `@IsTimeZone()` (Intl) tetap sumber kebenaran. `TIMEZONES` tetap dipakai `/pengaturan`.
- `apps/web/src/features/auth/profile-form.tsx`: `Select` zona memuat zona aktif walau di luar `TIMEZONES`, agar tampilan tidak menampilkan opsi berbeda dari nilai tersimpan.
- `apps/web/e2e/public.spec.ts`: satu tes anonim baru untuk blok akses bawah 18 tahun.
- Tes: `schema.spec.ts` (zona multi-segmen/UTC diterima, non-IANA ditolak), `use-session.spec.tsx` (`username` dari metadata, `null` saat keluar), `onboarding-flow.spec.tsx` (prefill pseudonym, tanpa combobox), `auth-forms.spec.tsx` (4 tautan + `rel` aman).
- Verifikasi 7 Des: `lint` 0, `typecheck` 0, `test` 67 berkas / **356 tes lulus**, `build` 0. Tes E2E baru lulus lokal (`1 passed`, 1.2s). Regresi E2E staging tanpa tes baru **30/30 lulus** (56s). Tes E2E baru **belum** dijalankan lawan staging karena `develop` belum memuat perubahan ini; dijalankan setelah deploy staging.
- Butuh review: Farros (privasi metadata, role/consent) dan Satria (komponen UI + copy blok bawah 18 tahun, hierarki visual).
- Review Farros (7 Des, `APPROVED`): privasi `user_metadata.username` aman (hanya prefill, `null` saat keluar, bukan otorisasi), konsisten `D-025`, zona selaras `@IsTimeZone()`. Dua catatan non-blocking ditindaklanjuti di commit `28ad261` dan `166714a`: `defaultTimezone()` kini memvalidasi hasil `Intl` lewat `bootstrapProfileSchema.shape.timezone.safeParse` dan jatuh ke `Asia/Jakarta` bila non-IANA (input `type="hidden"` tak bisa diperbaiki user di layar itu), dan copy blok bawah 18 tahun menyebut langsung layanan yang bisa dipakai tanpa akun alih-alih "sebagian besar Pulih". Tes baru `onboarding-flow.spec.tsx` mengunci fallback zona; total **357 tes lulus**.
- Review Satria (7 Des, `APPROVED` di head `31773b6`): copy blok bawah 18 tahun dinilai pas dan tidak menyaingi CTA utama (`D-030`), zona read-only jelas, `timezoneOptions` konsisten. Satu saran non-blocking untuk PR berikutnya: tambahkan `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-sm` pada 4 tautan bawah 18 tahun agar seragam dengan `/bantuan` dan `/keuangan`.
- Merge 7 Des: PR #64 **merged** ke `develop` (`a7171c9`, 07:31:02Z, `--merge`, tanpa hapus `dev-iqbal`). `dev-iqbal` fast-forward ke `a7171c9` lalu di-push, jadi branch kerja = `develop`.

## Issue #35 Google OAuth Opsional (D-034) — 7 Des

P1 khusus dibuka `D-034` (wajib teruji live staging + produksi sebelum 13 Des). Sisi kode tombol dikerjakan lebih dulu; naskah privasi menunggu keputusan Farros soal versi consent (pertanyaan di Issue #35).

- `apps/web/src/features/auth/google-auth-button.tsx` (baru): tombol "Lanjutkan dengan Google" memanggil `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } })`; `redirectTo` = `${origin}/auth/callback` plus `?next=` bila ada target lanjutan. State loading ("Mengalihkan ke Google…", tombol nonaktif) dan pesan galat. Tidak memakai nama atau avatar Google sebagai nama samaran; onboarding tetap wajib.
- `apps/web/src/features/auth/auth-errors.ts`: `AuthErrorContext` menambah `"oauth"` dengan pesan khusus ("Masuk dengan Google belum aktif di lingkungan ini…"), bukan pesan login generik.
- `apps/web/src/features/auth/login-form.tsx` dan `register-form.tsx`: tombol OAuth sekunder (`variant="outline"`) di bawah tombol utama, dipisah garis "atau". Di `/login` target lanjut diteruskan.
- `apps/web/src/features/auth/register-form.tsx`: saran Satria dipakai di PR ini, 4 tautan bawah 18 tahun kini punya `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring` (commit terpisah `c46018b`).
- `apps/web/src/app/auth/callback/route.ts`: sudah menukar PKCE `code` (`exchangeCodeForSession`) dan akun baru tetap `409 PROFILE_SETUP_REQUIRED` -> `/onboarding`. Perlu diverifikasi live, bukan diasumsikan. Sempat tidak diubah di commit awal; baru disentuh di `6337744` untuk memisahkan jalur OAuth (lihat item 1 review Farros).
- Tes: `google-auth-button.spec.tsx` (OAuth dipicu dengan `provider: "google"`, `next` diteruskan, pesan provider nonaktif, tombol nonaktif saat proses, env kosong), `auth-forms.spec.tsx` (tombol ada di `/login` dan `/register`), `supabase-double.ts` menambah `signInWithOAuth`, `e2e/public.spec.ts` (tombol ada tanpa mengganti form email).
- Commit: `f3eade0` (feat), `c46018b` (style), `3f37520` (feat mark Google), `6337744` (fix batal/gagal), `2328d22` (privasi v2).
- Mark Google `G` 4 warna (`apps/web/src/components/shared/google-mark.tsx`, inline, `aria-hidden`) dipasang di `google-auth-button.tsx`; warna memakai warna merek Google, bukan token tema, dan dicatat di `docs/design/ASSETS.md` (`AGENTS 8.3`). Nama tombol tetap dari teks label.
- Verifikasi 7 Des (head `3f37520`): `typecheck` 0, `lint` 0, `test` 68 berkas / **365 tes lulus** (baru: mark hadir, `aria-hidden`, satu `<svg>`), `build` 0, E2E lokal `Google|bawah 18` **2 lulus** (tombol + `svg[aria-hidden="true"]`).
- Review Farros 7 Des di PR #66 (head `4726526`): `CHANGES_REQUESTED`, dua item, CI 2/2 hijau. Tindak lanjut di commit `6337744` dan `2328d22`:
  - Item 1: OAuth batal/gagal tidak lagi jatuh ke `/verifikasi-email?tautan=kedaluwarsa`. `google-auth-button.tsx` menandai callback dengan `alur=oauth`; `route.ts` mengarahkan `access_denied` ke `/login?masuk=batal` dan kegagalan lain (termasuk `exchangeCodeForSession` gagal atau `code` kosong) ke `/login?masuk=gagal`, sambil membawa `lanjut` bila nilainya aman. Notice baru `oauth-failure-notice.tsx` + `oauth-notice-slot.tsx` dipasang di `/login` dalam `Suspense`. Tes: 6 kasus baru di `route.spec.ts`, `oauth-notice-slot.spec.tsx`.
  - Item 2: keputusan resmi Farros (`D-025`): privacy naik ke **`2026-12-07-v2`**, terms tetap `2026-11-30-v1`. Dua paragraf Google disetujui disalin ke `docs/legal/privacy-v1.md` Bagian 2.1 dan Bagian 5 serta mirror di `apps/web/src/features/legal/legal-documents.ts`. Deskripsi metadata `/privasi` kini membaca `PRIVACY_DOCUMENT.version` (bukan literal) supaya tidak usang. `legal-routes.spec.tsx` diperbarui ke v2 + cek sebutan Google.
- Verifikasi 7 Des (head `2328d22`): `typecheck` 0, `lint` 0, `test` 69 berkas / **373 tes lulus**, `build` 0, E2E lokal `Google|bawah 18` 2 lulus.
- `d749188` menambah E2E `/login?masuk=batal` dan `?masuk=gagal` (memastikan halaman tidak menyebut "tautan verifikasi"); E2E lokal `Google|bawah 18|pembatalan` **3 lulus**.
- Belum / menunggu pihak lain: uji live staging + produksi sebelum 13 Des; provider Google produksi (`eblintpbhbzmifkswgxd`, redirect `https://mulaipulih.my.id/auth/callback`) dijadwalkan Farros bareng WBS 7.1 Tahap B (9-10 Des). Setelah PR merge, Satria set `CONSENT_CURRENT_VERSIONS` staging privacy ke `2026-12-07-v2` dan Farros perbarui consent akun `e2e.wbs62@pulih.test` agar E2E tetap 30/30.
- Belum terverifikasi live: apakah Supabase mempertahankan `alur=oauth` (dan `next=`) saat menempelkan `?error=`/`?code=`. Kalau ternyata hilang, cadangannya penanda cookie jangka pendek.
- Review Satria 7 Des di PR #66 (head `99f7df7`, 09:29Z): `COMMENTED`, bukan `APPROVE`. Visual, hierarki `D-030`, `GoogleMark`, `docs/design/ASSETS.md`, a11y 4 tautan bawah 18 tahun, dan CI 2/2 dinyatakan oke; approve ditahan hanya karena item Farros belum beres. Satu saran non-blocking: baris `text-xs text-muted-foreground` di bawah tombol Google (terutama `/register`) yang menyebut nama asli dan foto profil Google tidak disimpan. Ditunda ke PR redesign auth supaya tidak menambah head review ketiga.
- Merge `origin/develop` 7 Des (`8417e58`, sebelumnya `d82c365`): 3 commit Satria (`.github/workflows/uptime-monitor.yml`, `infra/scripts/*`, `docs/release/wbs-6-4-backup-rollback-monitoring.md`, `docs/handoff/satria.md`). Nol konflik, tidak menyentuh auth. Gerbang setelah merge: `typecheck` 0, `lint` 0, `test` 69 berkas / 373 tes lulus; `build` tidak diulang karena tidak ada perubahan sumber web.
- Merge ke `develop` 7 Des: PR #66 **merged** (`bf2c6f5`, 09:39:56Z, `--merge`, tanpa hapus `dev-iqbal`). Approve: Farros `Elnathz` di head final `4f5b69e` (09:36Z), Satria `Jo9looo` di `99f7df7` (09:31Z; selisih hanya merge commit `develop` + commit handoff). CI di `4f5b69e` 2 job `SUCCESS`. `dev-iqbal` fast-forward ke `bf2c6f5` lalu di-push, jadi branch kerja = `develop`.
- Issue #35 tetap `OPEN`. Staging sudah lulus (uji manual Farros, 7 Des), tinggal produksi pasca WBS 7.2 sesuai syarat `D-034`, bukan ditutup saat merge.

## Redesign kartu auth (opsi A) - 7 Des

Keputusan user: opsi A, header ramping sendiri (bukan `PublicHeader` penuh), supaya grup auth tetap server component tanpa tombol "Masuk" yang no-op. Acuan token: `docs/design/tokens.md` baris 76 (border 1px, tanpa shadow), `--radius` 12px.

- `apps/web/src/app/(auth)/layout.tsx`: header `border-b border-border bg-background`, isi `max-w-[480px]`, brand `PulihMark` + teks `Pulih` warna primary (lockup sama dengan `PublicHeader`, tanpa nav), `HelpCta` kanan. Main `max-w-[480px]`, isi dibungkus `rounded-lg border border-border bg-card p-6 sm:p-8`. Efeknya tujuh halaman grup ikut (login, register, lupa-password, verifikasi-email, konfirmasi, atur-ulang-password, onboarding).
- `apps/web/src/app/(auth)/login/page.tsx`: tautan "Buka Jeda tanpa login" dihapus (duplikat `HelpCta` di header). "Belum punya akun? Daftar" + "Lupa kata sandi?" jadi satu baris `flex-wrap justify-between`.
- `apps/web/src/features/auth/session-expired-notice.tsx`: ikon `AlertTriangle` -> `Clock`, teks tidak berubah.
- `apps/web/src/features/auth/google-auth-button.tsx`: baris `text-xs text-muted-foreground` (saran non-blocking Satria di PR #66) yang menyebut nama asli dan foto profil Google tidak disimpan serta nama samaran tetap dipilih sendiri. Tes baru di `google-auth-button.spec.tsx`.
- `apps/web/e2e/responsive.spec.ts`: `/login` dan `/register` masuk daftar overflow 360/768/1440.
- Commit: `7cc1b87` (kartu + header), `6db01e7` (footer login + ikon jam), `775b0be` (baris privasi Google), `27bed52` (E2E responsif).
- Verifikasi 7 Des: `typecheck` 0, `lint` 0, `test` 69 berkas / 373 lulus (sebelum tes baris privasi; `google-auth-button.spec.tsx` 7 lulus setelahnya), `build` 0 (37 halaman), E2E lokal `public.spec.ts` + `responsive.spec.ts` **26 lulus / 3 skip** (skip = `/keuangan` tanpa kredensial).
- Visual dicek 360/768/1440 untuk `/login`, `/register`, `/login?masuk=batal` (tangkapan di luar repo, tidak di-commit).
- Belum: review Satria (visual) + Farros (copy satu baris), dan belum ada PR.
- Temuan di luar kode: login Google di dev gagal `Error 400: redirect_uri_mismatch` karena `https://lbxwayciquyjskufsyjv.supabase.co/auth/v1/callback` belum terdaftar di OAuth Client ID Google (`835175798930-...`). Bukan bug web. Milik Farros.
- PR #67 dibuka (7 Des). Review Farros `CHANGES_REQUESTED` di `d83ec8d` (10:28Z), satu temuan copy: Supabase Auth tetap menyimpan `full_name` dan `avatar_url` di `auth.users.raw_user_meta_data`, jadi "tidak disimpan" salah teknis dan melebihi `privacy-v1.md`. Kalimat diganti jadi "Nama asli dan foto profil Google tidak dipakai untuk profil Pulih." di `google-auth-button.tsx` + assertion tes (`090f3da`). Satria belum review.
- Farros menyatakan akan mendaftarkan callback dev dan produksi di OAuth Client ID Google Cloud Console.
- PR #67 **merged** ke `develop` 7 Des (`c7d8839`, 11:49:59Z, `--merge`, branch tidak dihapus). Approve Farros `Elnathz` (11:44:55Z) dan Satria `Jo9looo` (11:46:49Z) di head `6315639`. CI 2/2 `SUCCESS`. `dev-iqbal` fast-forward ke `c7d8839`.
- Uji live Google 7 Des. Fix Google Console Farros terbukti: `GET /auth/v1/authorize` mendarat di `accounts.google.com`, tanpa `redirect_uri_mismatch`. Auto-deploy staging `develop` hijau; `dev.mulaipulih.my.id` sudah memuat build #67 (chunk `3_gjf1lchuk9-.js` berisi copy baru).
- Parameter `alur=oauth` terbukti terjaga saat Supabase menempelkan `?error=`. Ambil `state` authorize Supabase yang valid, panggil `/auth/v1/callback?error=access_denied&state=...` -> `302 Location: /auth/callback?alur=oauth&error=access_denied&error_description=denied&next=%2Fkonsultasi#...`. Risiko yang kucatat sebelumnya gugur.
- Routing callback lokal + staging (`/auth/callback`): cancel -> `/login?masuk=batal&lanjut=...`, provider error -> `masuk=gagal&lanjut=...`, tanpa code -> `masuk=gagal`, `next` absolut/protokol-relative dibuang, email biasa -> `/verifikasi-email?tautan=kedaluwarsa`. Semua `307` + `Cache-Control: no-store`. Browser staging+lokal menampilkan notice `batal`/`gagal` dan copy baru.
- Belum kututup: login sukses end-to-end butuh akun Google sungguhan. E2E staging penuh menunggu Farros memperbarui consent akun `e2e.wbs62@pulih.test` ke `2026-12-07-v2` (env staging sudah naik ke v2 oleh Satria). Komentar status di Issue #35: https://github.com/Elnathz/pulih/issues/35#issuecomment-7481270927
- 7 Des, consent E2E sudah diperbarui Farros (12:01Z). Regresi E2E staging penuh lawan `develop` `edba650`: **39 lulus, 0 skip, 0 gagal** (50,7 detik). Consent aktif saat run: terms `2026-11-30-v1`, privacy `2026-12-07-v2`; `/me` dan `/finance/summary` balas `200`. Laporan diperbarui di `docs/release/wbs-6-2-e2e-report.md`.
- Sandi akun E2E tidak hilang: masih tersimpan di file lokal `C:\Users\xiqba\AppData\Local\Temp\opencode\e2e-account.txt` (di luar repo, dibuat `provision-e2e.mjs`). Diverifikasi masih valid 7 Des.
- `SUPABASE_SERVICE_ROLE_KEY` di `apps/api/.env` sudah diganti dengan key dev terbaru dari Farros (`sb_secret_...`, hanya lokal, `.env` di-gitignore). Admin API balas `200`, 18 user, akun `e2e.wbs62@pulih.test` ketemu dan `email_confirmed_at` terisi. **Penyebab 401 sebelumnya bukan key rusak:** Supabase menolak secret key `sb_secret_...` bila `User-Agent` mirip browser, dan `Invoke-WebRequest` PowerShell mengirim UA browser. Untuk cek Admin API dari PowerShell kirim UA non-browser dan taruh key di header `apikey`, bukan `Authorization: Bearer` (key baru bukan JWT).
- **Uji live Google OAuth staging lulus.** Farros menekan "Lanjutkan dengan Google" di `https://dev.mulaipulih.my.id/login` (7 Des) dan berhasil masuk. Ini menutup sisi staging `D-034`; sisa satu syarat: uji live **produksi** setelah WBS 7.2. Komentar: https://github.com/Elnathz/pulih/issues/35#issuecomment-7484649804
- Saran Satria di PR #67 (`focus-visible` tautan teks grup auth) dikerjakan: 6 tautan di 5 halaman (`login` 2 tautan, `register`, `lupa-password`, `atur-ulang-password`, `verifikasi-email`). Commit `dd32b8a`. Diverifikasi keyboard nyata di build produksi lokal: semua ring `solid 2px rgb(24,71,53)` (`--ring`). CTA header "Butuh Jeda" sempat terbaca putih karena `transition-colors` Tailwind v4 ikut meng-animasikan `outline-color`; settle ke hijau setelah ±400 ms, bukan cacat.
- Sisa dua tautan `text-xs` di `features/auth` (form consent) ditutup lewat **PR #71** (`7593537`, merged `67ac24e`). Tidak ada lagi tautan teks di grup auth tanpa focus ring.
- `dev-iqbal` disinkronkan ke `develop` `edba650` lewat merge `5444506` (fast-forward gagal karena commit handoff hasil amend, jadi dipakai merge).
- **PR #69 merged** ke `develop` 7 Des (`925ec8f`, 14:07:40Z, `--merge`, branch tidak dihapus). Isi: focus ring grup auth (`dd32b8a`) + laporan E2E 39/39 (`4433d4f`). Approve Satria `Jo9looo` (13:04:45Z) dan Farros `Elnathz` (13:17:41Z), keduanya di head `4433d4f`; CI 2/2 `SUCCESS`. `dev-iqbal` fast-forward ke `925ec8f`, jadi branch kerja = `develop`.


