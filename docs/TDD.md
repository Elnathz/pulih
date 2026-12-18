# Pulih: Technical Design Document

| | |
|---|---|
| Tim | Tiga Mahasiswa Melawan Bandar |
| Versi | 1.2, draft revisi desain dan milestone, 28 November 2026 |
| Acuan | PRD v1.2, WBS TECHCOMFEST 2027, keputusan tim soal stack dan deployment |
| Pemilik teknis | Farros (Project Lead dan Backend Engineer) |
| Review | Iqbal (Frontend Engineer) dan Satria (UI/UX Designer dan DevOps) |

## Daftar isi

1. Pendahuluan
2. Arsitektur sistem
3. Peran, permission, dan autentikasi
4. Skema database
5. Layanan domain dan state machine
6. Kontrak API
7. Implementasi frontend
8. Keamanan, privasi, dan batas klinis
9. Integrasi, scheduler, dan performa
10. Deployment, monitoring, dan pemulihan
11. Rencana tes dan keterlacakan
12. Tim, milestone, dan tanggung jawab
13. Asumsi, keputusan, dan risiko
14. Environment variable dan serah terima setup
15. Referensi
16. Rekayasa UI dan serah terima desain

## 1. Pendahuluan

Dokumen ini menerjemahkan PRD menjadi desain implementasi. ID F00 sampai F14 dan FR di PRD adalah sumber keterlacakan kebutuhan. Isinya mencakup arsitektur, peran, database, desain modul, kontrak API, status, integrasi, penanganan kegagalan, deployment, pengujian, dan keputusan yang masih terbuka.

### 1.1 Baseline scope

- P0: auth dan consent, edukasi, skrining anonim dan personal bersyarat, Jeda, check-in dan streak, dashboard, Karya pilot (tanpa wallet), transaksi, utang dan tujuan, direktori bantuan, feed teks saja, dan moderasi.
- P1: booking terverifikasi, chat terkait assignment atau appointment, circle berbasis thread, laporan judol, payday, progressive benefits, dan kuis.
- P2: sponsor, mentoring, layanan klinis, dan ekspansi.

Tidak ada grup WhatsApp, DM bebas, AI psikolog, integrasi pembayaran, scraper, pemblokir perangkat, atau hadiah acak. Fitur P1 dikendalikan feature flag dan P0 harus lulus lebih dulu.

### 1.2 Istilah

| Istilah | Arti |
|---|---|
| Assignment | Satu pekerjaan Karya yang diambil satu pekerja |
| Abstinence | Status tidak berjudi yang dilaporkan sendiri, bukan hasil verifikasi klinis |
| Idempotensi | Request yang diulang tidak membuat efek bisnis tambahan |
| RBAC | Izin berdasarkan role, ditambah kepemilikan dan kebijakan per resource |
| RLS | Row Level Security PostgreSQL. Membatasi akses per baris dan bukan pengganti kebijakan di backend |
| Outbox | Event atau notifikasi yang dicatat bersama transaksi lalu diterbitkan setelah commit |
| Sandbox | Lingkungan demo dengan data fiktif dan tanpa pembayaran nyata |
| Feature flag | Sakelar di server yang menentukan sebuah fitur tersedia atau ditutup |

## 2. Arsitektur sistem

### 2.1 Tech stack dan keputusan

| Layer | Teknologi | Alasan |
|---|---|---|
| Runtime | Node.js LTS yang kompatibel, versi pnpm dipin | Menyamakan lokal, CI, dan server. Versi persis ditentukan setelah PoC |
| Frontend | Next.js App Router, React, TypeScript | Dashboard interaktif. Halaman publik memakai SSR atau static |
| UI | Tailwind CSS, shadcn/ui, Lucide, Recharts | Design system konsisten dan visualisasi data |
| Form dan state | React Hook Form dan Zod. TanStack Query untuk server state | Validasi UX dan cache privat. Zustand hanya jika terbukti perlu |
| Backend | NestJS modular monolith, REST `/api/v1` | Domain service, guard, DTO, transaksi, OpenAPI |
| Data | Supabase PostgreSQL dan Prisma | Database terkelola, migrasi dan transaksi eksplisit |
| Auth | Supabase Auth email dan password | JWT diverifikasi NestJS, role diambil dari DB |
| Storage | Supabase Storage dengan bucket privat | Signed URL dan pembatasan akses |
| Realtime | Socket.IO Gateway di NestJS | Satu room per conversation. HTTP tetap sumber kebenaran |
| Testing | Vitest (web dan API), Supertest, Playwright, k6 atau Artillery | Unit, integrasi, E2E, dan beban. Semua paket memakai ESM |
| Repo | Monorepo GitHub dengan pnpm workspaces | Satu sumber kebenaran, tidak perlu Nx atau Turborepo |
| Delivery | Vercel (web), DEPA VPS (api), GHCR, GitHub Actions, Caddy, Cloudflare DNS | Pengembangan native, produksi dengan Docker |

Catatan keputusan:

- Chat tidak memakai Supabase Realtime dan Socket.IO sekaligus. Supabase Auth dan Storage tetap dipakai, tetapi tabel bisnis hanya diakses lewat NestJS.
- Redis dan BullMQ tidak dipakai di MVP. Tambahkan jika pengukuran membuktikan perlu.
- Paket Vercel harus sesuai ketentuan kolaborasi dan penggunaan nonkomersial. Konfigurasi final diverifikasi sebelum demo.

### 2.2 Diagram komponen

```mermaid
flowchart TB
 Browser[Browser / Next.js UI] -->|HTTPS| Web[Vercel Next.js]
 Browser -->|HTTPS REST + WSS| Edge[Caddy / DEPA VPS]
 Browser -->|Auth| Auth[Supabase Auth]
 Web -->|Authorized server requests| Edge
 Edge --> API[NestJS API + Socket.IO Gateway]
 API --> DB[(Supabase PostgreSQL / Prisma)]
 API --> Storage[Supabase private Storage]
 API --> Auth
 API -->|post-commit| WS[Private socket rooms]
 WS --> Browser
 CI[GitHub Actions] --> GHCR[GHCR image]
 GHCR --> API
```

Aturan alur data:

- Browser tidak mengakses tabel bisnis secara langsung.
- Supabase Auth memberi access token. NestJS memverifikasinya lalu mengambil role dan status aktif dari database.
- Upload dan download privat memakai signed URL yang diterbitkan backend setelah otorisasi. Tidak ada bucket publik.
- Server component Next.js boleh memanggil API dengan kredensial user, tanpa cache publik.
- Halaman publik tidak butuh token.
- WSS tersambung langsung ke backend. Jangan proxy socket lewat route serverless di web.

### 2.3 Prinsip desain

- Backend adalah sumber kebenaran untuk uang, status, kelayakan, permission, dan agregat. Client hanya melakukan validasi UX. Owner, role, dan harga dari client tidak pernah dianggap otoritatif.
- Alur lapisan: Controller, lalu DTO dan Guard, lalu Service dan Policy, lalu repository atau transaksi Prisma. Dependensi domain satu arah. Antarmodul lewat service contract dan event setelah commit. Hindari circular import.
- Data privat default deny dengan least privilege dan response DTO yang eksplisit. Audit hanya berisi metadata tanpa payload sensitif. Admin tidak punya query lintas user kecuali fungsi operasional yang memang perlu.
- Semua waktu absolut memakai `timestamptz` UTC. Tanggal check-in adalah `date` lokal. Uang IDR memakai `bigint` atau decimal eksak dan dikirim sebagai string JSON. Tidak ada float.
- Retry harus idempotent. State machine eksplisit. Locking di server dan unique constraint. Tidak ada broadcast sebelum commit.
- Migrasi skema berversi dan forward-compatible. Rollback aplikasi tidak otomatis me-rollback DB.

### 2.4 Struktur monorepo

```
pulih/
 apps/
 web/src/app/(public|auth|user|partner|professional|admin)/
 web/src/features/{recovery,karya,finance,community,consultation,...}/
 web/src/{components,lib,hooks}/
 api/src/modules/{auth,users,education,screening,recovery,intervention,
 karya,finance,community,moderation,consultation,messaging,reporting,
 notifications,audit,health}/
 api/src/common/{guards,policies,filters,pipes,interceptors}/
 api/prisma/{schema.prisma,migrations,seed.ts}
 packages/contracts/ # tipe DTO dan klien OpenAPI hasil generate, tanpa secret
 infra/caddy/Caddyfile
 .github/workflows/{ci,release-api}.yml
 docs/{PRD,TDD,SETUP}.md
 AGENTS.md
 compose.prod.yml
 compose.dev.yml # opsional untuk tes integrasi, bukan alur harian
 pnpm-workspace.yaml
 pnpm-lock.yaml
 package.json
```

Nama package: `@pulih/web`, `@pulih/api`, dan `packages/contracts`.

### 2.5 Lingkungan

| Env | Web dan API | Data dan auth | Tujuan |
|---|---|---|---|
| Local | Windows native atau WSL (filesystem Linux), port 3000 dan 3001 | Supabase development | Hot reload dan seed sintetis |
| CI | Runner Linux, PostgreSQL uji sementara | JWT fixture atau mock Auth, lingkungan integrasi terisolasi | Lint, tes, build |
| Staging | Vercel preview dengan backend terpisah, atau tunnel demo lokal hanya jika disetujui | Supabase dev, data sintetis | UAT dan gladi demo |
| Produksi kompetisi | Vercel dan Docker di DEPA | Proyek Supabase kompetisi yang terpisah | Demo publik, hanya akun sintetis atau akun uji yang menyetujui |

Aturan lingkungan:

- Jangan menjalankan seed atau reset migrasi di produksi.
- Demo publik tidak boleh memuat data kesehatan nyata.
- Backend bind ke `0.0.0.0:3001` di dalam container. Hanya Caddy yang membuka port 80 dan 443 ke publik.
- Frontend memakai `pnpm dev` native. Docker tidak wajib dalam pengembangan harian.
- Pin Node dan pnpm. CI di Linux menangkap masalah path dan huruf besar kecil.
- Semua paket memakai ESM (`"type": "module"` di package.json, import relatif memakai ekstensi sesuai aturan resolusi yang dipilih di tsconfig).
- Test runner adalah Vitest untuk web, API, dan contracts. Jest tidak dipakai.
- NestJS butuh metadata decorator untuk injeksi dependensi. PoC WBS 1.5 (28 Nov 2026) membuktikan Vitest 4 dengan Vite 8 sudah mengeluarkannya, jadi API tidak memakai plugin SWC. Buktinya tes `apps/api/src/health/health.controller.spec.ts`. Jika tes itu gagal setelah upgrade, pakai `unplugin-swc` dengan `decoratorMetadata` aktif.
- Tes integrasi API memakai Supertest di atas Vitest dengan database tes sementara.

## 3. Peran, permission, dan autentikasi

### 3.1 Role matrix

| Resource atau aksi | Guest | User | Partner | Professional | Admin |
|---|---|---|---|---|---|
| Edukasi terbit, Jeda, skrining anonim | R | R | R | R | R |
| Editorial Kenali Judol | Tidak | Kiriman sendiri saat P1 aktif | Hanya lewat role User | Hanya lewat role User | Kelola antrean, tinjau naskah yang tidak ikut dikerjakan |
| Skrining, check-in, dan keuangan sendiri | Tidak | CRUD milik sendiri | Tidak | Tidak (lihat catatan) | Tidak |
| Post komunitas | Tidak bisa menulis | Tulis sendiri, baca yang disetujui | Hanya lewat role User | Hanya lewat role User | Tinjau antrean dan kelola kebijakan |
| Daftar Karya | Publik terbatas | Baca dan klaim | CRUD pekerjaan sendiri | Tidak | Verifikasi pekerjaan |
| Submission dan pembayaran | Tidak | Submit, konfirmasi, dan sengketa milik sendiri | Review dan bukti bayar untuk pekerjaan sendiri | Tidak | Metadata sengketa dan reviewer yang ditugaskan |
| Appointment | Tidak | Minta dan baca milik sendiri | Tidak | Slot dan appointment sendiri | Verifikasi dan metadata |
| Conversation pekerjaan | Tidak | Anggota | Anggota | Tidak | Khusus kasus tertentu |
| Koordinasi konsultasi | Tidak | Anggota | Tidak | Anggota | Tanpa akses menyeluruh |
| Laporan judol | Submit terbatas | Milik sendiri | Tidak | Tidak | Tinjau laporan dan kelola status resmi |
| Konfigurasi admin, role, audit | Tidak | Tidak | Tidak | Tidak | Berwenang |

Catatan:

- Profesional hanya boleh melihat ringkasan yang diberikan user untuk appointment tertentu lewat persetujuan eksplisit, bukan seluruh catatan.
- Role operasional boleh digabung dengan role USER.
- D-041: Pusat Moderasi memakai role `ADMIN`. Migrasi menghapus grant `MODERATOR` dan entri role tersebut. Grant lain serta referensi profil pada riwayat audit tetap utuh.
- Pemberian role dicatat di audit, dikendalikan server, dan dicabut seketika. Akun yang disuspend kehilangan akses tulis.
- Untuk feed publik, user harus login. Guest hanya melihat konten edukasi.
- Jangan pernah mengandalkan guard frontend saja atau `user_metadata` di JWT Supabase untuk role.

### 3.2 Alur autentikasi

1. Login, registrasi, dan verifikasi email lewat Supabase Auth. Next.js mengelola sesi lewat integrasi cookie SSR resmi, lalu token diteruskan sebagai Bearer ke NestJS lewat HTTPS. Jangan menyimpan token mentah di localStorage secara manual. Logout memutus socket dan mengosongkan query cache.
2. Guard JWT di NestJS memvalidasi tanda tangan lewat JWKS Supabase (atau fallback SDK Auth yang tervalidasi), issuer, expiry, audience, dan subject, lalu mencari `profiles.auth_user_id`. Jangan mempercayai decode yang belum diverifikasi. Service role key tidak pernah ada di browser.
3. Profil dibuat secara idempotent dari subject yang terautentikasi. Operasi tulis mensyaratkan email terverifikasi, persetujuan dewasa, dan status aktif. Guard role dan policy resource berlaku di setiap endpoint serta pada join dan send websocket.
4. CORS memakai allowlist origin frontend yang persis, tanpa wildcard untuk kredensial, dan localhost dituliskan eksplisit untuk dev. Jika mutasi API memakai cookie dan bukan Bearer, wajib ada proteksi CSRF dan pengaturan SameSite. Jangan mencampur keduanya secara diam-diam.
5. API privat memakai `Cache-Control: no-store`. Fetch server Next.js memakai `cache: no-store`. Query cache dikosongkan saat logout. Pesan galat bersifat generik dan pemulihan akun tidak membocorkan keberadaan user.

### 3.3 Audit dan consent

Hal yang diaudit: pemberian role, moderasi, persetujuan pekerjaan, status assignment, konfirmasi pembayaran, pelaporan resmi, dan perubahan consent.

Field audit: aktor, aksi, tipe dan ID entitas, status lama dan baru (metadata nonsensitif), waktu, dan requestId.

Yang tidak boleh masuk log: JWT, jurnal, isi pesan, jawaban skrining, utang, dan URL bukti.

Consent dicatat per tujuan dan versi: terms, privasi, simpan skrining opsional, riwayat intervensi opsional, ringkasan untuk partner, dan notifikasi. Penarikan consent menghentikan akses atau pembagian di masa depan. Alur penghapusan harus menilai kewajiban retensi yang sah. Operator tidak punya akses bebas ke data privat.

Maksimal satu consent aktif per pengguna dan tujuan (D-015). Persetujuan eksplisit untuk versi baru menonaktifkan versi lama dan membuat catatan baru dalam satu transaksi; tidak ada persetujuan otomatis. Riwayat tetap tersedia dan audit membedakan pergantian versi dari pencabutan oleh pengguna.

Kode tujuan API adalah `terms`, `privacy`, `screening`, `intervention`, `partner_summary`, dan `notifications` (D-017). API hanya menerima pemberian consent untuk versi terkini yang dikonfigurasi server; versi yang tidak tersedia menghasilkan 503, versi tidak cocok menghasilkan 422. Pencabutan tetap dapat dilakukan tanpa konfigurasi versi saat ini. Ulangan pencabutan mengembalikan waktu sebelumnya tanpa audit baru; catatan yang tidak ada menghasilkan 404.

Onboarding WBS 1.9 (D-025): `GET /me` mengembalikan `409 PROFILE_SETUP_REQUIRED` untuk pemilik token terverifikasi yang belum punya profil dan sudah memverifikasi email. Web melanjutkan ke `POST /me/bootstrap`. Setelah profil dibuat, `GET /me/consent-versions` mengembalikan tujuan, versi, dan URL HTTPS untuk Terms dan Privacy dari `CONSENT_CURRENT_VERSIONS`. Keduanya bisa dibaca dari web sebelum pengguna memberikan consent, dan masing-masing persetujuan diberikan secara eksplisit setelah dokumen ditampilkan atau dapat dibuka. Jika katalog belum lengkap, API mengembalikan 503.

Pencabutan menyertakan `consentId` catatan yang dituju; jika ada catatan aktif lain untuk tujuan yang sama, API mengembalikan 409 agar pencabutan lama tidak mencabut persetujuan baru (D-018). `GET /me/consents` mengembalikan consent aktif milik pengguna. Akses fitur akun mensyaratkan terms dan privacy aktif, dengan pengecualian akses publik, bootstrap, pembacaan profil sendiri untuk setup, dan pengaturan consent (D-019).

Saat memberikan consent, klien membuat UUID `consentId` dan memakai UUID yang sama untuk retry; untuk persetujuan baru setelah pencabutan, klien membuat UUID baru (D-020). Retry pemberian yang sudah dicabut menghasilkan 409 dan tidak mengaktifkan ulang consent.

Setiap `POST /me/consents` juga mewajibkan header `Idempotency-Key` UUID yang berbeda untuk tiap tindakan grant atau revoke; retry tindakan yang sama menggunakan key dan payload yang sama (D-021). Dalam 24 jam, key yang sama dengan payload berbeda menghasilkan 409. Setelah 24 jam key boleh dipakai kembali; `consentId` tetap melindungi catatan lama. Key dan hash request disimpan atomik bersama consent dan audit, tanpa body atau respons tersimpan. Pembersihan key kedaluwarsa berlangsung saat mutasi consent pengguna berikutnya berhasil commit; tanpa aktivitas berhasil, metadata kedaluwarsa belum otomatis dihapus.

Retry grant yang catatannya masih aktif mengembalikan catatan tersebut meskipun konfigurasi versi telah berubah. Jika catatannya telah dicabut, retry grant menghasilkan 409. Retry revoke mengembalikan catatan yang telah dicabut bila belum ada consent baru untuk tujuan tersebut; bila consent baru telah aktif, respons 409 agar klien memuat ulang status. Ini bukan replay buta atas respons lama.

## 4. Skema database

### 4.1 Konvensi dan ERD

- Setiap tabel bisnis memakai primary key UUID `id`, kecuali PK komposit yang disebutkan eksplisit. Kolom `created_at` dan `updated_at` dipakai bila relevan. FK yang sering di-query diberi indeks.
- `auth.users` dikelola Supabase dan dikaitkan lewat `profiles.auth_user_id` yang unik.
- Kolom nullable ditandai `?`. Selain itu NOT NULL kecuali disebut lain.
- Nilai status ditegakkan lewat enum PostgreSQL atau CHECK. Migrasi bersumber dari Prisma ditambah SQL mentah bila perlu.
- Gunakan `onDelete: Restrict` untuk bukti keuangan dan operasional. Penghapusan privasi adalah alur eksplisit, bukan cascade luas. Konten anak yang sekali pakai boleh cascade setelah otorisasi dan tinjauan retensi.
- Kolom uang bertipe `bigint` IDR nonnegatif dan dikirim sebagai string.
- `idempotency_key` bertipe UUID per aktor dan aksi untuk mutasi kritis. Kunci transaksi harus unik.

```mermaid
erDiagram
 PROFILES ||--o{ DAILY_CHECKINS : owns
 PROFILES ||--o{ SCREENING_ATTEMPTS : owns
 PROFILES ||--o{ INTERVENTION_SESSIONS : owns
 PROFILES ||--o{ USER_MILESTONES : earns
 PROFILES ||--o{ POSTS : authors
 POSTS ||--o{ COMMENTS : has
 PARTNERS ||--o{ JOBS : publishes
 JOBS ||--o{ JOB_ASSIGNMENTS : allocates
 PROFILES ||--o{ JOB_ASSIGNMENTS : claims
 JOB_ASSIGNMENTS ||--o{ JOB_SUBMISSIONS : contains
 JOB_ASSIGNMENTS ||--o| JOB_PAYMENTS : records
 JOB_PAYMENTS ||--o| TRANSACTIONS : optionally_imported
 PROFILES ||--o{ TRANSACTIONS : owns
 PROFILES ||--o{ DEBTS : owes
 DEBTS ||--o{ DEBT_PAYMENTS : repays
 PROFESSIONALS ||--o{ AVAILABILITY_SLOTS : offers
 AVAILABILITY_SLOTS ||--o{ APPOINTMENTS : history
 PROFILES ||--o{ APPOINTMENTS : books
 JOB_ASSIGNMENTS ||--o| CONVERSATIONS : scopes
 APPOINTMENTS ||--o| CONVERSATIONS : scopes
 CONVERSATIONS ||--o{ MESSAGES : contains
 GAMBLING_REPORTS ||--o{ REPORT_EVIDENCES : contains
```

### 4.2 Akun dan sistem

| Tabel | Kolom (selain id dan timestamp) | Constraint dan indeks |
|---|---|---|
| profiles | auth_user_id uuid, username varchar(32), timezone varchar(64), adult_confirmed_at timestamp?, status enum ACTIVE/SUSPENDED/DELETION_PENDING, locale varchar(8) | UQ auth_user_id, FK auth.users ON DELETE RESTRICT, UQ lower(username), tidak ada email publik |
| roles | code varchar(32), label varchar(80) | UQ code |
| user_roles | user_id uuid FK profiles, role_id uuid FK roles, granted_by uuid? | PK user_id+role_id |
| consents | user_id FK, purpose varchar, version varchar, granted_at timestamp, revoked_at timestamp? | Indeks user_id, purpose, granted_at; partial unique user_id+purpose untuk revoked_at IS NULL (D-015, implementasi WBS 1.8) |
| audit_logs | actor_id FK?, action varchar, entity_type varchar, entity_id uuid?, request_id uuid, metadata jsonb, occurred_at timestamp | Append-only untuk role aplikasi, indeks entity, tipe, waktu |
| feature_flags | key varchar, enabled bool, environment varchar, config jsonb | UQ key+environment, perubahan diaudit |
| idempotency_keys | user_id FK, operation varchar, key uuid, request_hash varchar, resource_id uuid?, result_status int, expires_at timestamp | UQ user+operation+key, tidak menyimpan response sensitif |
| notifications | recipient_id FK, type varchar, entity_id uuid?, read_at timestamp?, created_at | Indeks recipient_id, created_at, teks netral |
| outbox_events | event_type varchar, entity_id uuid, recipient_id uuid?, payload jsonb minimal, published_at timestamp?, attempts int, next_attempt_at timestamp | Indeks published_at, next_attempt_at, tanpa isi rahasia |

### 4.3 Edukasi, skrining, dan pemulihan

| Tabel | Kolom | Constraint dan indeks |
|---|---|---|
| article_categories | slug varchar, name varchar | UQ slug |
| articles | category_id FK, kind INTERNAL/EXTERNAL (COMMUNITY di P1), slug varchar, title varchar, summary text, body text, sources jsonb, author_id FK, editorial_reviewer_id FK?, requires_clinical_review bool, review_reason varchar?, reviewed_at timestamp?, status enum, revision int, published_at timestamp? | UQ slug, indeks status dan (published_at, id), sumber berisi judul/penerbit/URL, isi menolak HTML mentah dan tautan yang disisipkan di naskah |
| article_editors | article_id FK, editor_id FK | PK article_id+editor_id, catat admin yang mengubah substansi naskah |
| article_decision_reasons | article_id FK, revision int, reason varchar | PK article_id+revision, privat dan append-only untuk runtime |
| article_bookmarks | user_id FK, article_id FK | PK user_id+article_id |
| screening_instruments | code varchar, version varchar, locale varchar, schema jsonb, scoring_config jsonb, approved_at timestamp?, source_url text, status enum | UQ code, version, locale. Immutable setelah terbit |
| screening_attempts | user_id FK, instrument_id FK, score_ciphertext text?, interpretation_code text?, completed_at timestamp, consent_id FK | Hanya personal yang opt-in. Indeks user_id, completed_at. Guest tidak punya baris |
| recovery_profiles | user_id FK, reasons_ciphertext text?, triggers jsonb, preferred_actions jsonb, started_on date?, hide_streak bool | UQ user_id, privat |
| recovery_plans | user_id FK, version int, plan_json jsonb (enkripsi bagian sensitif), status ACTIVE/ARCHIVED, accepted_at timestamp | UQ user_id+version, partial UQ untuk plan aktif |
| daily_checkins | user_id FK, local_date date, timezone_at_entry varchar, gambling_status enum NO/YES/SKIP, urge_level smallint?, triggers CheckinTrigger[], note_ciphertext text?, revision int | UQ dan indeks user_id+local_date, CHECK urge 0 sampai 10, maksimal lima pemicu, revision positif |
| milestones | code varchar, threshold int untuk jumlah check-in, label varchar, enabled bool | UQ code, threshold positif |
| user_milestones | user_id FK, milestone_id FK, unlocked_at timestamp | PK user_id+milestone_id, tidak pernah dicabut karena kekambuhan |
| intervention_templates | trigger_code CheckinTrigger, version int, title varchar, steps_json jsonb, support_options_json jsonb, high_distress_threshold smallint, clinical_reviewed bool, reviewed_at timestamp?, source_url text, status enum | UQ trigger_code+version, partial UQ satu status APPROVED per trigger_code, CHECK source_url HTTPS dan clinical_reviewed butuh reviewed_at (D-026) |
| intervention_sessions | user_id FK, template_id FK, trigger_code CheckinTrigger, before_level smallint?, after_level smallint?, chosen_actions jsonb, skipped_steps bool, ready_for_karya bool, consent_id FK, completed_at timestamp?, created_at timestamp | Opsional dengan consent `intervention` aktif, hanya pemilik, cek level 0 sampai 10, indeks `(user_id, created_at, id)` |

Aturan data skrining:

- Jawaban mentah skrining tidak disimpan di MVP.
- Skor anonim dihitung lokal memakai konfigurasi instrumen publik yang immutable dan sudah disetujui. Tidak ada request saat menjawab atau submit.
- Endpoint personal menerima versi yang disetujui dan jawaban secara transien, menghitung skor di server, dan hanya menyimpan hasil minimal yang disetujui. Jawaban mentah tidak masuk log.
- Jika instrumen belum disetujui, tidak ada skor klinis yang dibuat.
- Label pemicu di profil pemulihan bersifat sensitif walau tanpa teks bebas. Enkripsi atau minimalkan, lalu otorisasi.

### 4.4 Komunitas dan moderasi

| Tabel | Kolom | Constraint dan indeks |
|---|---|---|
| circles | slug varchar, title varchar, description text, active bool | UQ slug, P1 |
| circle_members | circle_id FK, user_id FK, joined_at timestamp | PK circle_id+user_id |
| posts | author_id FK, circle_id FK?, category enum, body text, status enum PENDING/APPROVED/REJECTED/REMOVED, edited_at timestamp? | Indeks status, created_at, id. Panjang maksimal 1000 |
| comments | post_id FK, author_id FK, parent_id FK?, body text, status enum, edited_at timestamp? | Indeks post_id, status, created_at. Panjang maksimal 500. Satu level balasan di MVP |
| reactions | user_id FK, post_id FK, kind enum SUPPORT | PK user_id+post_id |
| bookmarks | user_id FK, post_id FK | PK user_id+post_id |
| user_blocks | blocker_id FK, blocked_id FK, created_at | PK pasangan, CHECK ID berbeda |
| content_reports | reporter_id FK, post_id FK?, comment_id FK?, message_id FK?, reason_code, note_ciphertext?, status enum | Tepat satu target, indeks status dan created_at |
| moderation_actions | moderator_id FK, report_id FK?, target_type enum POST/COMMENT, target_id uuid, decision enum APPROVE/HOLD/REJECT/REMOVE, reason_code, note?, created_at | Indeks target_type+target_id+created_at, append-only runtime (`SELECT, INSERT`), diaudit |
| sanctions | user_id FK, issued_by FK?, revoked_by FK?, action enum WARN/SUSPEND, reason_code, starts_at, ends_at?, revoked_at? | Indeks user_id, action, ends_at |

Ketentuan feed:

- Feed hanya teks. Semua post dan komentar baru berstatus pending dan menunggu persetujuan manual selama kompetisi.
- Tidak ada tautan eksternal yang bisa diklik, gambar, nomor telepon publik, atau pencarian user lewat nomor telepon.
- Nama samaran bukan jaminan anonimitas. Pemberitahuan moderasi dan kanal dukungan menjelaskan batasnya.

### 4.5 Karya

| Tabel | Kolom | Constraint dan indeks |
|---|---|---|
| partners | owner_id FK profiles (UQ), display_name, description, demo_only bool, status PENDING/VERIFIED/SUSPENDED, verified_by FK?, verified_at?, review_reason_code? | Indeks `(status, created_at DESC, id DESC)` |
| skills | code varchar, name varchar, active bool | UQ code, seed 6 kompetensi dasar |
| user_skills | user_id FK, skill_id FK, level smallint, verified_at?, verifier_id FK? | PK user_id+skill_id, level 1 sampai 4 (P1) |
| jobs | partner_id FK, title, description, instructions, deliverable_type enum, acceptance_criteria, estimated_minutes int, reward_idr bigint, quota int, claimed_count int default 0, deadline_at timestamp, revision_limit int, payment_commitment text, funding_status enum UNFUNDED/SANDBOX_FUNDED/CONFIRMED, status DRAFT/REVIEW/OPEN/CLOSED/CANCELLED, demo_only bool, revision int, reviewed_by FK?, reviewed_at?, review_reason_code?, review_note? | CHECK reward >= 0, quota 1–1000, 0 <= claimed <= quota, revision_limit 0–5. Indeks `(status, deadline_at, id)` dan `(partner_id, created_at DESC, id DESC)` |
| job_skill_requirements | job_id FK, skill_id FK, min_level int | PK job_id+skill_id |
| job_assignments | job_id FK, worker_id FK, status JobAssignmentStatus, title_snapshot, instructions_snapshot, deliverable_type_snapshot, criteria_snapshot, reward_snapshot bigint, deadline_snapshot timestamp, revision_limit_snapshot int, payment_commitment_snapshot, demo_only_snapshot bool, funding_status_snapshot, revisions_used int, assigned_at timestamp, started_at timestamp?, expires_at timestamp? | UQ `(job_id, worker_id)`, indeks `(worker_id, status, assigned_at DESC, id DESC)` dan `(job_id, status, assigned_at DESC, id DESC)`, tanpa `DELETE` runtime |
| job_submissions | assignment_id FK, version int, text_body text?, submitted_at timestamp | UQ `(assignment_id, version)`, CHECK `version > 0`, append-only (`SELECT, INSERT` runtime) |
| job_submission_files | submission_id FK, object_key text, mime varchar(120), size_bytes bigint | UQ `object_key`, CHECK `size_bytes` 1–25 MiB, prefix privat `karya/assignments/<id>/submissions/`, append-only |
| job_reviews | submission_id FK, reviewer_id FK, decision APPROVE/REVISE/REJECT, reason text?, created_at | UQ `submission_id`, CHECK alasan wajib 5–1000 karakter jika `REVISE`/`REJECT`, append-only |
| job_payments | assignment_id FK, amount_idr bigint, status AWAITING/PROOF_SUBMITTED/CONFIRMED/DISPUTED, proof_object_key text?, paid_claimed_at?, confirmed_at?, payer_id FK?, receiver_id FK, created_at, updated_at | UQ `assignment_id`, CHECK `amount_idr >= 0`, dibuat atomik saat `APPROVE -> AWAITING_PAYMENT`, tanpa `DELETE` runtime |
| job_disputes | assignment_id FK, opened_by FK, previous_status JobAssignmentStatus, reason text, status OPEN/RESOLVED, resolution text?, resolved_by FK?, resolved_at?, created_at, updated_at | Partial UQ `assignment_id WHERE status = 'OPEN'`, CHECK konsistensi resolusi `OPEN`/`RESOLVED`, indeks antrean FIFO `(status, created_at, id)`, tanpa `DELETE` runtime |
| job_status_events | assignment_id FK, actor_id FK?, from_status, to_status, reason_code, created_at | Append-only, indeks assignment_id dan created_at |

Media Karya (D-040): kolom logo_object_key pada partners dan cover_object_key pada jobs bersifat opsional. Pendaftaran menerima logoObjectKey. Buat dan ubah draf menerima coverObjectKey. Respons daftar hanya menandai keberadaan gambar. Kunci objek disimpan di database, dan URL baca diterbitkan per permintaan setelah cek akses. Penyimpanan memakai bucket privat yang sama. Berkas yang diunggah tetapi gagal ditautkan mengikuti pekerjaan pembersihan objek yatim Storage pada D-029.

Aturan kuota dan pendanaan:

- Hitungan klaim adalah jumlah kursi yang pernah dialokasikan. Assignment yang batal atau kedaluwarsa tidak otomatis mengembalikan kuota di MVP. Membuka kembali slot butuh pekerjaan baru yang disetujui moderator, atau kebijakan masa depan yang eksplisit dan diaudit. Ini mencegah klaim ganda.
- Ketersediaan diturunkan dari status dan tenggat, bukan hanya `claimed_count`.
- Pendanaan berarti konfirmasi partner atau admin, bukan escrow atau jaminan.
- Pendanaan dan pembayaran SANDBOX dipisah dari yang live. Saldo sintetis tidak pernah ditampilkan sebagai saldo nyata.

### 4.6 Keuangan

| Tabel | Kolom | Constraint dan indeks |
|---|---|---|
| transaction_categories | user_id FK?, code varchar(48), label varchar(80), direction INCOME/EXPENSE, is_gambling_related bool, active bool, created_at | Partial UQ `(code)` untuk sistem (`user_id IS NULL`) dan `(user_id, code)` untuk pengguna, seed 10 kategori sistem (termasuk `GAMBLING_LOSS` privat), `SELECT, INSERT` runtime |
| transactions | user_id FK, category_id FK, direction INCOME/EXPENSE, amount_idr bigint, occurred_on date, note_ciphertext text?, source_type MANUAL/KARYA/DEBT, source_id uuid?, voided_at timestamp?, void_reason varchar(250)?, replacement_of uuid?, created_at, updated_at | CHECK `amount_idr > 0`, konsistensi `voided_at`/`void_reason`, `replacement_of <> id`; partial UQ `(user_id, source_type, source_id) WHERE source_id IS NOT NULL AND voided_at IS NULL` & `(replacement_of) WHERE replacement_of IS NOT NULL`; indeks `(user_id, occurred_on DESC, created_at DESC, id DESC)` dan `(user_id, voided_at, occurred_on)`; tanpa `DELETE` runtime |
| debts | user_id FK, creditor_alias_ciphertext text, initial_amount_idr bigint, outstanding_idr bigint, interest_bps int?, fees_idr bigint?, due_on date?, status ACTIVE/PAID, created_at, updated_at | CHECK `initial_amount_idr > 0`, `0 <= outstanding <= initial`, konsistensi `status`/`outstanding`, tanpa kredensial/nomor rekening asli, indeks `(user_id, status, due_on, id)`, tanpa `DELETE` runtime |
| debt_payments | debt_id FK, transaction_id FK, principal_idr bigint, interest_idr bigint, fee_idr bigint, paid_on date, voided_at?, void_reason?, created_at | UQ `transaction_id`, semua nominal `>= 0`, total `> 0`, pembayaran & transaksi atomik, reversal hitung ulang di bawah lock, tanpa `DELETE` runtime |
| financial_goals | user_id FK, name varchar(80), target_idr bigint, status ACTIVE/ARCHIVED, created_at, updated_at | CHECK `target_idr > 0`, indeks `(user_id, status, created_at DESC, id DESC)`, tanpa `DELETE` runtime |
| goal_allocations | goal_id FK, user_id FK, amount_idr bigint, allocated_on date, voided_at?, void_reason?, created_at | CHECK `amount_idr > 0`, indeks `(goal_id, allocated_on DESC, created_at DESC, id DESC)`, terpisah dari transaksi pengeluaran, bukan saldo bank, tanpa `DELETE` runtime |
| payday_plans | user_id FK, period date, income_idr bigint, status DRAFT/ACTIVE/COMPLETE | UQ user_id+period, P1 |
| payday_items | plan_id FK, category varchar, amount_idr bigint, confirmed_at? | amount >= 0, P1 |

Aturan perhitungan data:

- Tidak ada pengurangan ganda. Satu pembayaran utang menghasilkan tepat satu transaksi EXPENSE. Sisa utang hanya berkurang oleh pokok, bukan bunga atau biaya.
- Koreksi lewat reversal transaksional dan penghitungan ulang. Impor dari Karya bersifat opsional dan unik.
- Jangan membuat klaim saldo rekening dari data yang tidak lengkap.
- Alokasi tujuan berbeda dari transaksi kecuali dihubungkan secara eksplisit, dan tidak otomatis dihitung sebagai pengeluaran.

### 4.7 Dukungan profesional dan messaging (P1)

| Tabel | Kolom | Constraint dan indeks |
|---|---|---|
| professionals | user_id FK, display_name, category enum, credential_status, specialties jsonb, active bool, verified_at? | UQ user_id, verifikasi privat |
| professional_verifications | professional_id FK, credential_kind, credential_reference, issuer, practice_scope?, practice_location?, document_key text?, reviewer_id FK?, status, checked_at?, valid_until? | Privat. Mulai dari pengecekan sumber resmi. Simpan object key hanya jika dokumen harus diunggah |
| availability_slots | professional_id FK, starts_at timestamp, ends_at timestamp, status OPEN/HELD/BOOKED/CLOSED | CHECK starts < ends, indeks professional dan start, exclusion untuk slot yang tumpang tindih bila memungkinkan |
| appointments | slot_id FK, user_id FK, status REQUESTED/CONFIRMED/COMPLETED/REJECTED/CANCELLED/NO_SHOW, requested_at, expires_at?, session_link_ciphertext?, supersedes_id FK? | Partial UQ slot_id WHERE status IN ('REQUESTED','CONFIRMED'), indeks user_id dan status |
| appointment_consents | appointment_id FK, user_id FK, purpose, granted_at, revoked_at? | Indeks appointment_id, berbagi bersifat opsional dan eksplisit |
| conversations | kind JOB/CONSULTATION/SUPPORT, assignment_id FK?, appointment_id FK?, status OPEN/READ_ONLY/CLOSED | Unik per assignment atau appointment bila tidak null, CHECK sesuai kind |
| conversation_members | conversation_id FK, user_id FK, joined_at, revoked_at?, last_read_message_id FK? | PK conversation_id+user_id |
| messages | conversation_id FK, sender_id FK, client_message_id uuid, body_ciphertext text, created_at, removed_at? | UQ conversation_id+sender_id+client_message_id, indeks conversation_id, created_at, id |
| support_tickets | user_id FK, conversation_id FK, status OPEN/CLOSED, assigned_moderator_id FK? | UQ conversation_id, hanya anggota terkait |

Aturan konsultasi:

- Feature flag konsultasi untuk layanan klinis berbasis teks live bernilai off secara default. Di P1 hanya koordinasi appointment, kecuali profesional dan gerbang privasi serta retensi sudah menyetujui.
- Untuk demo P1, seed appointment sintetis dan beri label jelas bahwa booking sesungguhnya belum tersedia.
- Pakai role dan policy, bukan akses moderator umum.
- Tidak ada lampiran publik atau file pesan di MVP.
- Tautan sesi diverifikasi dan hanya bisa diakses peserta.

### 4.8 Pelaporan

| Tabel | Kolom | Constraint dan indeks |
|---|---|---|
| gambling_reports | reporter_id FK?, guest_token_hash varchar?, category, platform, target_ciphertext text, target_hash varchar, description_ciphertext text?, observed_at timestamp, status enum, official_reference_ciphertext? | Tepat satu dari guest atau user, indeks target_hash dan status, token berentropi tinggi |
| report_evidences | report_id FK, object_key text, mime, size_bytes, uploaded_at | UQ object_key, privat |
| report_status_histories | report_id FK, actor_id FK?, from_status, to_status, reason_code, created_at | Indeks report_id dan created_at, append-only |

Normalisasi target: trim, hostname huruf kecil, buang fragment dan parameter pelacakan yang jelas hanya bila aman. Normalisasi ini di-HMAC agar URL mentah tidak terbuka dan hash tidak bisa ditebak. Tidak ada crawling, DNS fetch, preview URL, atau daftar publik. Duplikat persis menandai review moderator tanpa membuka data antarpelapor.

### 4.9 Constraint fisik, indeks, dan migrasi

- Gunakan partial unique index dan CHECK lewat migrasi SQL eksplisit, karena skema Prisma saja belum tentu bisa menyatakan semuanya.
- Tambahkan `pgcrypto` hanya jika disetujui atau diperlukan. Pakai manajemen kunci di aplikasi, jangan bergantung pada plaintext di DB.
- Indeks penting: feed `(status, created_at DESC, id DESC)`, check-in `(user_id, local_date)`, jobs `(status, deadline_at)`, assignments `(worker_id, status)`, appointments `(slot_id, status)`, messages `(conversation_id, created_at, id)`, notifications `(recipient_id, created_at)`, reports `(status, created_at)`. Konfirmasi dengan `EXPLAIN ANALYZE` pada beban sintetis.
- Migrasi berjalan lewat koneksi direct atau session pool yang cocok untuk Prisma. Runtime memakai koneksi pooled dengan pool kecil. Verifikasi konektivitas IPv4 atau IPv6 dari VPS.
- Reset skema hanya boleh di DB lokal atau tes yang khusus. Backup dulu sebelum migrasi produksi. Pakai pola expand lalu contract, dan tidak ada migrasi destruktif tanpa review.
- Semua tabel bisnis berada di schema privat atau aksesnya dicabut dari anon dan authenticated lewat Data API Supabase. Terapkan RLS default deny pada schema yang terekspos.
- Role DB berhak istimewa milik Prisma bisa mem-bypass RLS, jadi policy resource di aplikasi tetap wajib. Pakai kredensial runtime dengan hak minimal dan kredensial migrasi yang terpisah.
- Kebijakan bucket Storage membatasi objek. Service key backend tidak pernah ke browser.

## 5. Layanan domain dan state machine

### 5.1 Pemulihan dan skrining (F03, F09, F10, F11, F12)

Aturan streak:

- RecoveryService menurunkan ringkasan harian dari tanggal yang berurutan.
- Hari ini yang belum diisi bersifat provisional. Streak dihitung berakhir kemarin. Jika kemarin juga kosong, hasilnya 0.
- Baris berstatus SKIP tetap dihitung sebagai check-in, tetapi memutus streak bebas judi yang terkonfirmasi.
- Koreksi mundur boleh sampai 7 hari dan agregat dihitung ulang. Streak tidak boleh dibuat-buat.
- Hitungan milestone adalah jumlah `local_date` berbeda yang punya check-in diterima. Ambang dibuka dengan `INSERT ... ON CONFLICT DO NOTHING`. Status klinis tidak pernah dipakai untuk membuka uang.
- Zona waktu profil menentukan hari ini. Koreksi check-in mempertahankan `local_date` dan `timezone_at_entry` yang sudah tersimpan. Jumlah total dan milestone memakai seluruh check-in yang pernah diterima.
- Ringkasan memakai `asOfDate` sebagai tanggal akhir hitungan streak. `emptyDays` menghitung tanggal kosong antara check-in pertama dan `asOfDate`. `todayProvisional` menandai hari ini yang belum diisi.
- Catatan opsional dienkripsi dengan AES-256-GCM dan kunci acak per catatan. API memakai `APP_ENCRYPTION_KEY` dan `KEY_VERSION` yang stabil. Sebelum rotasi, siapkan dan uji migrasi yang membungkus ulang kunci catatan, simpan cadangan terenkripsi dan kunci lama, lalu hentikan penulisan sampai key idempotensi terakhir kedaluwarsa (24 jam). Ganti konfigurasi setelah data lama lolos verifikasi baca dengan kunci baru. Pertahankan kunci lama selama masa pemulihan cadangan.

```
checkIn(user, localDate, dto, idempotencyKey):
 transaksi: kunci profil pemilik dan cek ulang akses
 cek ulangan key, lalu validasi localDate dalam [today-7, today] untuk mutasi baru
 revision 0 membuat check-in, revision yang cocok mengoreksi isi dan menaikkan revision
 hitung distinct date, buat milestone baru sekali saja
 kembalikan ringkasan yang dihitung dari baris tersimpan
```

Layanan lain:

- ScreeningService memuat versi instrumen yang disetujui, memvalidasi set jawaban, menghitung ulang skor untuk personal yang opt-in, dan menyimpan hasil minimal terenkripsi. Web anonim memakai konfigurasi publik yang immutable tanpa jaringan saat selesai. Tidak ada cutoff skor yang dikarang.
- JedaService memetakan pemicu pilihan user ke template yang disetujui. User boleh melewati intensitas. Saat distres berat, rujukan tampil walau belum login.
- DashboardService membaca sumber independen dengan query terbatas dan aturan tindakan yang deterministik. Setiap item memuat `reason_code`, `source`, dan `updated_at`. Data yang hilang dianggap tidak diketahui. Tidak ada model risiko klinis.
- Progressive benefits adalah kesempatan belajar yang kumulatif, bukan uang tunai. Kompetensi Karya diverifikasi secara terpisah.

### 5.2 Klaim, submission, dan pembayaran Karya (F04)

Status pekerjaan: DRAFT, REVIEW, OPEN, CLOSED. REVIEW boleh kembali ke DRAFT. Pembatalan sebelum pekerjaan aktif butuh audit. Assignment yang aktif tidak boleh dibatalkan diam-diam.

Transisi assignment di bawah ini lengkap untuk MVP.

| Dari | Ke | Aktor dan syarat |
|---|---|---|
| none | ASSIGNED | Worker. Pekerjaan terverifikasi dan OPEN, pendanaan terkonfirmasi, tenggat belum lewat, kelayakan dan kuota lolos |
| ASSIGNED | IN_PROGRESS | Worker mulai bekerja. Boleh satu aksi dengan klaim |
| ASSIGNED, IN_PROGRESS, REVISION_REQUESTED | SUBMITTED | Worker mengirim versi terbaru sebelum tenggat, file tervalidasi |
| SUBMITTED | UNDER_REVIEW | Partner membuka review, idempotent |
| SUBMITTED, UNDER_REVIEW | REVISION_REQUESTED | Partner memberi alasan, revisions_used < limit, tenggat masih memungkinkan |
| SUBMITTED, UNDER_REVIEW | APPROVED | Partner menerima submission terbaru |
| APPROVED | AWAITING_PAYMENT | Sistem membuat baris pembayaran unik dalam transaksi yang sama |
| AWAITING_PAYMENT | PROOF_SUBMITTED | Partner mengirim bukti dan nominal tepat dicatat |
| PROOF_SUBMITTED | PAID | Worker mengonfirmasi penerimaan, pembayaran CONFIRMED secara atomik |
| SUBMITTED, UNDER_REVIEW, PROOF_SUBMITTED, AWAITING_PAYMENT | DISPUTED | Peserta membuka kasus dengan alasan, aksi destruktif dibekukan |
| DISPUTED | Status valid sebelumnya, PAID, atau CANCELLED | Admin yang ditugaskan menyelesaikan dengan alasan dan bukti. Tidak ada paid otomatis |
| ASSIGNED, IN_PROGRESS | EXPIRED atau CANCELLED | Tenggat lewat atau pembatalan yang disepakati. Pekerjaan yang sudah dikirim tidak otomatis kedaluwarsa |

Transaksi klaim memakai interactive transaction Prisma dengan SQL berparameter atau conditional update:

```sql
UPDATE jobs SET claimed_count = claimed_count + 1
WHERE id = $1 AND status = 'OPEN' AND funding_status = 'CONFIRMED'
 AND deadline_at > now() AND claimed_count < quota
RETURNING id, reward_idr, deadline_at, acceptance_criteria, revision_limit;
```

Aturan setelah update:

- Dalam transaksi yang sama, validasi konteks demo partner dan pekerjaan, lalu kelayakan dari DB tepercaya. Buat assignment unik `(job_id, worker_id)` dengan snapshot.
- Jika tidak ada baris yang dikembalikan, jawab 409 `SLOT_UNAVAILABLE`.
- Jika terjadi konflik unique, rollback kenaikan hitungan. Request yang sama dengan key yang sama mengembalikan resource sebelumnya.
- Harga tidak pernah diambil dari client.
- Untuk review dan pembayaran, kunci baris assignment atau pakai conditional update dengan versi yang diharapkan. Jawab 409 jika status sudah usang.
- Upload bukti memakai signed URL privat dan validasi metadata. Tangkapan layar saja tidak mengonfirmasi transfer. Worker boleh mengajukan sengketa.
- Impor pendapatan Karya hanya membuat satu transaksi bila pembayaran sudah terkonfirmasi dan worker menyetujui. Idempotent lewat source ID yang unik.
- Assignment yang sudah Paid tetap ada walau terjadi kekambuhan. Tidak ada integrasi bank otomatis.

### 5.3 Perhitungan keuangan (F05)

- `balance = SUM(INCOME aktif) - SUM(EXPENSE aktif)` untuk periode terpilih. Ini bukan saldo bank. Penjumlahan memakai BigInt atau decimal.
- `available = income - essentials - reserve - mandatory obligations`. Jika hasilnya nol atau negatif, tampilkan defisit dan rujukan dukungan.
- `months = ceil(principal / monthlyAllocation)` hanya untuk skenario tanpa bunga dan biaya yang diketahui. Skenario lain memakai label yang jelas.
- Pembayaran utang: kunci baris utang, validasi pokok <= sisa, buat transaksi dan debt payment, kurangi pokok, tandai lunas saat nol.
- Reversal menghitung ulang di bawah lock. Nominal pembayaran yang terhubung tidak diedit langsung.
- Progres tujuan = jumlah alokasi aktif dibagi target. Nominal boleh melewati target, batas hanya untuk tampilan.
- Total alokasi payday tidak boleh melebihi pendapatan yang dideklarasikan saat plan diaktifkan. Defisit ditampilkan di draft.

### 5.4 Komunitas dan moderasi (F02, F07, F14)

- Status konten: PENDING menjadi APPROVED atau REJECTED, lalu REMOVED. Edit mengembalikan ke PENDING.
- Normalisasi Unicode NFKC, hapus karakter zero-width, deteksi pola URL dan kontak, batasi panjang, sanitasi teks, dan blokir tautan eksternal secara default. Regex bersifat heuristik. Tidak ada diagnosis otomatis atau ban permanen karena kata kunci.
- Post dan komentar baru selalu dimoderasi manual. Query feed hanya mengambil yang APPROVED dan tidak diblokir dari kedua arah.
- Block dan mute dicek saat membaca dan berinteraksi.
- Laporan disimpan terpisah dan moderator harus punya izin antrean.
- Tidak ada preview tautan dan tidak ada gambar di konten.
- Akun yang disuspend tidak bisa menulis, tetapi tetap bisa membaca pemulihan dan bantuan miliknya.
- Laporan penyalahgunaan dari chat pekerjaan hanya menampilkan konteks minimal kepada reviewer yang ditugaskan. Tidak ada review chat klinis secara umum.
- Kill switch mematikan posting dan komentar baru bila tidak ada moderator yang bertugas (`pulih_private.feature_flags` key `community_write_enabled`, environment `default`, nilai awal `false` fail-closed). Saat mati, `POST/PATCH /community/posts` dan `POST /community/posts/:id/comments` mengembalikan `503 COMMUNITY_WRITE_DISABLED`, sedangkan baca feed, kiriman sendiri, hapus kiriman sendiri, dukungan, bookmark, block, dan laporan tetap aktif. Frontend membaca statusnya lewat `GET /community/status`.

### 5.5 Booking dan komunikasi (F06, F13)

Booking:

- Pembuatan slot memeriksa waktu mulai dan selesai di masa depan serta tidak ada tumpang tindih. Gunakan exclusion constraint per profesional dan waktu bila memungkinkan, jika tidak pakai transaksi atau advisory lock.
- Booking mengunci slot, memvalidasi OPEN dan tenggat, membuat REQUESTED, lalu mengubah slot ke HELD. Partial unique index menahan race.
- Konfirmasi mengubah ke BOOKED. Penolakan, pembatalan, atau request kedaluwarsa mengembalikan slot ke OPEN jika masih di masa depan, selain itu CLOSED.
- Jadwal ulang bersifat atomik: reservasi slot baru, batalkan appointment lama, buat penerus dengan `supersedes_id`. Semua di-rollback jika slot baru tidak tersedia.
- Appointment yang sudah lewat ditandai completed atau no-show secara eksplisit, tanpa ketersediaan palsu.
- User harus melihat ketentuan dan cakupan layanan penyedia. Booking P1 tetap nonaktif sampai verifikasi profesional, persetujuan operasional, dan prosedur privasi siap. Direktori P0 dapat digunakan tanpa login.

Rancangan pilot F06 (usulan P1):

- Jenis slot perkenalan gratis dan layanan berbayar dibedakan. Rencana awal perkenalan sekitar 15 menit, 0–5 slot individu per profesional per bulan, sesuai pilihan profesional. Angka itu parameter pilot. Jika batas disetujui, backend memvalidasi kuota saat slot gratis dibuat. Sesi berbayar perlu booking terpisah dengan durasi dan tarif terlihat sebelum pemesanan. Pulih tidak menagih atau memproses pembayaran.
- Admin yang ditugaskan memeriksa identitas, status registrasi atau izin, cakupan, lokasi praktik, spesialisasi bila diperlukan, dan afiliasi penyedia sesuai profesi. Tinjau ulang ketika izin kedaluwarsa, dicabut, atau tempat/cakupan praktik berubah. Tahan slot dan booking baru saat verifikasi belum memadai. Tandai kasus dengan appointment berjalan untuk tindak lanjut operasional.
- Bukti unggahan hanya bila pengecekan resmi belum cukup, lewat penyimpanan privat dan akses berumur pendek untuk verifikator yang ditugaskan. Catat keputusan dan waktu review di audit tanpa nomor izin, file, atau URL akses. Tetapkan retensi dan penghapusan sebelum menerima dokumen sungguhan. Profil publik hanya memuat data profil dan tanggal verifikasi yang aman.

Conversation:

- Conversation dibuat setelah assignment atau booking terkonfirmasi, dan anggota dimasukkan dalam transaksi yang sama. Konteks harus valid dan bisa ditulisi.
- Chat pekerjaan ditutup setelah PAID atau CANCELLED kecuali ada sengketa.
- Koordinasi konsultasi ditutup saat sesi selesai atau dibatalkan. Tindak lanjut lewat appointment baru, bukan chat tanpa akhir.
- DM antarpengguna dinonaktifkan. Penugasan anggota tiket dukungan bersifat eksplisit.

Alur pesan:

1. REST `POST /conversations/:id/messages` dengan `clientMessageId`.
2. Server memverifikasi keanggotaan dan status tulis, memvalidasi teks, lalu menyimpan pesan terenkripsi, satu baris `pulih_private.messaging_outbox` bertipe `MESSAGE_NEW`, dan notifikasi netral dalam satu transaksi.
3. Setelah commit, service memicu drain outbox. Socket menyiarkan `message:new` ke room `conversation:{id}`. Payload memuat `id`, `conversationId`, `senderId`, `senderUsername`, `clientMessageId`, `text`, `createdAt`, serta `editedAt` dan metadata `photo` jika tersedia. Klien menurunkan `isMine` dari `senderId`.
4. Client memperlakukan event sebagai petunjuk, mengambil riwayat lewat REST yang terotorisasi saat connect atau reconnect, dan menghapus duplikat berdasarkan id. Baca pesan memicu `message:read` langsung setelah update commit.
5. Pengiriman bersifat at-least-once, bukan exactly-once. Baris outbox baru ditandai `published_at` setelah emit dipanggil, jadi proses yang mati sebelum drain akan menyapu sisa baris itu saat start atau join berikutnya. Baris yang gagal diproses 5 kali (misalnya ciphertext tidak bisa dibaca) ditandai published supaya tidak menyumbat batch; riwayat REST tetap menjadi acuan.
6. Pada conversation `OPEN`, pengirim dapat mengedit teks atau menarik pesan untuk kedua peserta. Mutasi menulis audit tanpa isi pesan dan baris `MESSAGE_CHANGED` dalam transaksi yang sama. Socket mengirim `message:changed` berisi `conversationId` dan `messageId` supaya klien dapat mengambil keadaan terbaru dari REST. Pesan yang ditarik tetap di posisi semula sebagai penanda kosong. Penanda baca tetap dapat merujuk ke posisi itu.
7. Pada conversation `JOB` yang `OPEN`, anggota boleh mengirim JPEG atau PNG berukuran maksimal 5 MiB, dengan keterangan opsional. Server memvalidasi jenis dan struktur file, memilih object key, dan menyimpan foto di bucket privat. Anggota aktif dapat meminta tautan unduhan 60 detik selama pesan masih terlihat. Penarikan menghentikan penerbitan tautan dan memicu penghapusan objek. Jenis berkas lain tetap melalui penyerahan hasil Karya.

Pengamanan socket (D-039):

- Token JWT hanya dibaca dari `handshake.auth.token`, bukan query string, lalu diverifikasi kriptografis lewat jalur yang sama dengan REST (JWKS, issuer, audience, expiry). Profil harus `ACTIVE`, consent wajib lengkap, dan punya salah satu role `USER`, `PARTNER`, atau `PROFESSIONAL`. Gagal handshake menghasilkan `UNAUTHORIZED` tanpa membocorkan alasan.
- Origin browser wajib cocok persis dengan `CORS_ORIGINS`. Klien tanpa header Origin (tes server, klien native) diizinkan karena tidak membawa cookie ambient. Daftar kosong berarti semua origin browser ditolak; tidak ada wildcard.
- Room bernama `conversation:{id}`. Setiap `conversation:join` memeriksa keanggotaan di database dan menjawab ack generik `NOT_FOUND` baik untuk conversation yang tidak ada maupun yang bukan miliknya, supaya socket tidak bisa dipakai untuk enumerasi.
- Maksimum 10 koneksi aktif per pengguna dan 20 percobaan join per menit per socket. Tidak ada broadcast global. `serveClient` dimatikan dan `maxHttpBufferSize` 16 KB.
- Token kedaluwarsa memutus socket lewat timer berbasis `exp`. `evictConversation` sudah tersedia untuk mengeluarkan anggota dari room, tetapi sampai sekarang belum ada alur pencabutan keanggotaan saat runtime, jadi jalur itu belum aktif.
- Token, payload, dan isi pesan tidak di-log.
- Adapter in-memory dan satu instance API. Tidak ada Redis atau adapter multi-node. Kalau instance API ditambah, room dan drain outbox harus memakai adapter bersama lebih dulu.
- Socket bukan sumber durabilitas. Klien selalu bisa memulihkan keadaan lewat REST.

### 5.6 Pelaporan dan edukasi (F01, F08)

- Status laporan: SUBMITTED, UNDER_REVIEW, READY_TO_REPORT, FORWARDED, EXTERNAL_UPDATE. REJECTED dan NEEDS_INFO boleh dari tahap review.
- FORWARDED butuh konfirmasi atau referensi nyata, atau laporan mandiri yang terdokumentasi dan diberi label berbeda. Jangan mengklaim sebuah situs terblokir tanpa bukti eksternal.
- Guest menerima token pelacakan buram sekali saja. Hash disimpan dan brute force dibatasi. Laporan lain tidak pernah terungkap.
- Ringkasan ekspor memuat target hanya sebagai teks yang tidak bisa diklik untuk pengajuan resmi. Target tidak pernah dibuka atau dipindai.

#### Alur editorial Kenali Judol (WBS 2.1)

- Admin membuat draft `INTERNAL` (artikel Pulih) atau `EXTERNAL` (ringkasan orisinal atas sumber luar). Keduanya pakai kategori, judul, ringkasan, isi, dan setidaknya satu referensi. Untuk `EXTERNAL`, sumber utama memuat judul, penerbit, dan URL HTTPS asli. Saat review, periksa atribusi, sumber, tautan, dan potensi promosi. API tidak mengambil isi URL. Publikasi ulang penuh perlu izin dan berada di luar cakupan kurasi ini.
- Alur status: `DRAFT` atau `REVISION_REQUIRED` → `PENDING_REVIEW` saat dikirim. Admin yang berwenang dapat memberi keputusan `REVISION_REQUIRED` atau `REJECTED` dengan alasan. `PENDING_REVIEW` → `PUBLISHED` menggabungkan persetujuan dan publikasi dalam satu transaksi. `PUBLISHED` → `ARCHIVED` menyembunyikan artikel dan dicatat dengan alasan. Kiriman yang sedang ditinjau tidak bisa diedit.
- Publish memerlukan admin berbeda dari penulis dan seluruh admin yang tercatat mengedit substansi naskah itu. Panduan klinis memerlukan bukti tinjauan profesional sesuai lingkup dan revisi yang dipublikasikan. Publish memeriksa gerbang ini di server, memakai kondisi status dan revisi yang ditinjau, lalu mencatat reviewer, waktu, dan audit dalam transaksi yang sama. Konflik karena keputusan bersamaan atau revisi usang menghasilkan 409.
- Implementasi awal WBS 2.1 menahan artikel yang ditandai memerlukan tinjauan klinis. Sebelum publish, admin reviewer juga harus mengonfirmasi secara eksplisit bahwa revisi itu tidak mengandung panduan klinis. Tampilkan isi sebagai teks atau Markdown aman. Hanya URL sumber yang sudah ditinjau tersedia sebagai tautan. Riwayat alasan per revisi tersimpan di data editorial privat. Audit menyimpan perubahan status dan revisi, tanpa isi naskah atau teks alasan.
- Slug publik unik dan stabil. Untuk perubahan substansi setelah terbit, siapkan draft pengganti dan tinjau ulang. Artikel lama dapat diarsipkan segera bila membahayakan pembaca atau privasi. Admin yang membuka antrean menerima catatan internal. DTO publik hanya memuat konten `PUBLISHED` dengan kredit yang boleh ditampilkan, tanpa ID internal penulis atau reviewer. Detail nonpublik mengembalikan 404. Daftar publik memakai filter kategori, pencarian judul, dan cursor berurutan stabil `(published_at, id)`. Cache publik ber-TTL pendek boleh digunakan dengan invalidasi saat publish atau archive.
- P1 `COMMUNITY` memakai antrean editorial yang sama setelah kapasitas, pedoman moderasi, dan penanganan privasi siap. Gunakan role `USER` dan `ADMIN` yang sudah ada. Pengguna terverifikasi hanya bisa mengelola dan melihat status kiriman sendiri. Nama samaran tampil jika penulis memilihnya. Catatan review tidak tampil di publik. Kontrak kiriman, UI, dan unggahan media ditetapkan di pekerjaan P1.

## 6. Kontrak API

### 6.1 Konvensi

- Base path `/api/v1`. JSON UTF-8. JWT Bearer untuk endpoint privat. Guest dibatasi.
- ID berupa UUID, tanggal `YYYY-MM-DD`, waktu RFC3339 UTC, mata uang string IDR.
- Paginasi cursor `?limit=20&cursor=...`, maksimal 50, urutan stabil `(createdAt, id)`.
- Sukses: `{data:..., meta:{nextCursor?}}`. Galat: `{error:{code,message,requestId,fields?}}`.
- Kode status: 400 validasi, 401 belum autentikasi, 403 dilarang, 404 resource tidak ada atau tidak boleh diakses (mengurangi enumerasi), 409 konflik, 422 validasi domain, 429 throttled, 503 sementara tidak tersedia.
- `Idempotency-Key` UUID untuk mutasi kritis. Key sama dengan request hash berbeda menghasilkan 409.
- Jangan pernah menyertakan field sensitif di galat atau log.
- OpenAPI dihasilkan dari DTO Nest. Tipe bersama di-generate ke `packages/contracts` tanpa secret. Perubahan yang merusak ditinjau secara eksplisit.

### 6.2 Katalog endpoint

Path relatif terhadap `/api/v1`.

| Method dan path | Aktor | Request dan response, atau aturan |
|---|---|---|
| GET /health | Publik | Liveness saja, tanpa secret |
| GET /ready | Ops terbatas | Kesehatan DB, status 200 atau 503 |
| POST /me/bootstrap | Auth | username, adultConsent, timezone, hasilnya profil. Ulangan dengan data sama mengembalikan profil; data berbeda menghasilkan 409 (D-016) |
| GET /me | Auth | Profil sendiri beserta role, flag, dan preferensi `hideStreak` (`D-036`). 409 PROFILE_SETUP_REQUIRED jika email sudah terverifikasi dan profil belum dibuat |
| PATCH /me | User | Hanya field dalam allowlist (`username?`, `timezone?`, `locale?`, `hideStreak?` per `D-036`) |
| GET /me/consents | User | Daftar consent aktif milik pengguna, termasuk ID untuk pencabutan |
| GET /me/consent-versions | User dengan profil | Daftar `purpose`, `version`, dan `documentUrl` untuk Terms dan Privacy. Tersedia sebelum consent aktif. 503 bila dokumen wajib belum lengkap |
| GET /me/optional-consent-versions | User dengan profil | Daftar `purpose`, `version`, dan `documentUrl?` untuk tujuan opsional (`screening`, `intervention`, `partner_summary`, `notifications`) yang dikonfigurasi di `CONSENT_CURRENT_VERSIONS`. Mengembalikan `[]` jika belum disetel; terpisah dari `/me/consent-versions` agar tidak memblokir onboarding wajib |
| POST /me/consents | User | Header Idempotency-Key dan body purpose, version, granted, consentId; hasilnya catatan |
| POST /me/export | User | Permintaan ekspor milik sendiri, butuh reauth baru |
| POST /me/deletion | User | Permintaan penghapusan, butuh reauth baru |
| GET /education/categories | Guest | Daftar kategori artikel yang diisi pada migrasi |
| GET /education/articles | Guest | category, search (judul), cursor, limit maksimal 50. Hanya ringkasan artikel terbit |
| GET /education/articles/:slug | Guest | Detail artikel terbit dan sumber. Artikel nonpublik 404 |
| GET /admin/articles dan GET /admin/articles/:id | Admin | Antrean berdasarkan status dan detail editorial, termasuk maksimal 20 alasan keputusan terbaru |
| POST /admin/articles dan PATCH /admin/articles/:id | Admin | Buat draft atau edit naskah draft/perlu revisi. Edit membawa revisi terkini |
| POST /admin/articles/:id/submit-review | Admin | Ajukan naskah draft/perlu revisi dengan sumber dan revisi terkini |
| POST /admin/articles/:id/review | Admin reviewer | Minta revisi atau tolak naskah berdasarkan revisi dan alasan |
| POST /admin/articles/:id/publish | Admin reviewer | Body `revision` dan `confirmNoClinicalGuidance: true`. Setujui dan terbitkan revisi yang lolos gerbang sumber dan tinjauan secara atomik |
| POST /admin/articles/:id/archive | Admin | Arsipkan artikel terbit dengan alasan dan revisi terkini |
| GET /screening/instruments/current | Guest | Tahap A (sebelum Gate G02 terpenuhi): mengembalikan `{ mode: "REFLECTION_ONLY" }` dengan `no-store` tanpa membaca DB atau skor klinis. Setelah G02 disetujui, hanya mengembalikan versi instrumen yang disetujui; respons tidak di-log |
| POST /screening/attempts | User | Belum dibuka sebelum Gate G02 (`404`). Setelah G02: `version`, `answers` (transien), pilihan simpan eksplisit, consent `screening` aktif, `Idempotency-Key`, hasilnya skor minimal terenkripsi |
| GET /screening/attempts | User | Belum dibuka sebelum Gate G02 (`404`). Setelah G02: hasil minimal milik sendiri dengan paginasi cursor dan `no-store` |
| GET dan PATCH /recovery/profile | User | Preferensi dan pemicu |
| GET /recovery/plan | User | Versi saat ini |
| POST /recovery/plans | User | Konfirmasi versi baru |
| PUT /recovery/checkins/:localDate | User aktif, pemilik | `Idempotency-Key` UUID, `gamblingStatus`, `urgeLevel?`, `triggers?`, `note?`, `revision`. Respons berisi tanggal, revision, dan ringkasan saat ini (termasuk `milestones` terstruktur) |
| GET /recovery/checkins | User, pemilik | `from` dan `to` inklusif, maksimal 93 hari. Respons berisi check-in yang tersimpan. Tanggal tanpa entri berarti belum diisi |
| GET /recovery/summary | User, pemilik | Hitungan, dua streak, dan daftar milestone terstruktur (`code`, `threshold`, `label`, `unlockedAt`) |
| GET /interventions/templates | Guest | Query opsional `trigger` dan `urgeLevel` (0–10). Template `APPROVED` berversi dengan penanda `NON_CLINICAL_SELF_HELP`, `clinicalReviewed`, dan rujukan krisis selalu tersedia (D-026); ada fallback statis di web |
| POST /interventions/sessions | User aktif, pemilik | Header `Idempotency-Key` UUID; mensyaratkan consent `intervention` aktif di database. Body `templateId`, `triggerCode`, `beforeLevel?`, `afterLevel?`, `chosenActions`, `skippedSteps?`, `readyForKarya?`, `completed?` |
| GET /interventions/sessions | User, pemilik | Riwayat sesi Jeda milik sendiri dengan paginasi cursor `(createdAt, id)` maksimal 50 dan `no-store` |
| GET /dashboard | User aktif, pemilik | Query opsional `windowDays` (`7`, `30`, `60`, `90`, default `30`). Agregasi `recovery` (sama dengan `/recovery/summary` plus `todayStatus`, `recentRelapseDate`, dan `hideStreak` per `D-036`), `triggerPattern` (min 7 check-in berpemicu dalam `windowDays`), `jeda`, modul `karya`/`finance`/`consultation` bertanda `available: false` sampai siap, `crisisReferral`, dan `actions` deterministik dengan `reasonCode`/`source`/`updatedAt` (`D-028`, `no-store`) |
| GET /community/status | User | Status kill switch (`writeEnabled`) dan pembatasan tulis (`suspendedUntil`) untuk banner mode baca-saja di UI (`no-store`) |
| GET /community/posts | User | Query `category?`, `circleId?`, `bookmarkedOnly?`, `cursor?`, `limit` (1–50, default 20). Hanya post `APPROVED` yang tidak terblokir dua arah, urutan kronologis `(createdAt DESC, id DESC)`. Tanpa `circleId` (dan bukan `bookmarkedOnly`) menampilkan feed umum (`circle_id IS NULL`); dengan `circleId` menampilkan thread circle aktif (`404` bila circle tidak ada/nonaktif, `D-037`) |
| GET /community/posts/mine | User | Daftar kiriman milik sendiri (`PENDING`, `APPROVED`, `REJECTED`, `REMOVED`) dengan paginasi cursor agar penulis bisa memantau status moderasi |
| GET /community/posts/:id | User | Detail post `APPROVED` (atau milik sendiri) yang tidak terblokir dua arah; selain itu `404` |
| POST /community/posts | User aktif | Header `Idempotency-Key` UUID, body `category`, `body` (1–1000), opsional `circleId?` (wajib anggota circle aktif -> `403` bila belum join, `404` bila circle tidak ada/nonaktif, `D-037`). Cek kill switch (`503 COMMUNITY_WRITE_DISABLED`), suspend (`403`), rate limit 5/10 menit (`429`), filter NFKC/URL/kontak/promo (`422`), hasilnya `PENDING` |
| PATCH dan DELETE /community/posts/:id | Pemilik | Edit membawa `revision` + `body` (+ `category?`), cek kill switch/suspend/filter, mengembalikan ke `PENDING`. Delete mengubah status menjadi `REMOVED` (soft-remove) |
| GET /community/posts/:id/comments | User | Daftar komentar `APPROVED` (tidak terblokir dua arah) berurutan kronologis `(createdAt ASC, id ASC)` dengan paginasi cursor |
| POST /community/posts/:id/comments | User aktif | Header `Idempotency-Key` UUID, body `body` (1–500), `parentId?` (maks 1 level balasan). Cek kill switch (`503`), suspend (`403`), rate limit 15/10 menit (`429`), filter (`422`), hasilnya `PENDING` |
| PUT dan DELETE /community/posts/:id/support | User | Toggle dukungan (`SUPPORT`) yang idempotent pada post `APPROVED` |
| PUT dan DELETE /community/posts/:id/bookmark | User | Toggle bookmark milik sendiri pada post `APPROVED` |
| GET, PUT, dan DELETE /community/blocks/:userId | User | Daftar blokir (`GET /community/blocks`), block atau unblock dua arah (`422` bila blokir diri sendiri) |
| POST /community/reports | User aktif | Header `Idempotency-Key` UUID, body `targetType` (`POST`/`COMMENT`), `targetId`, `reasonCode`, `note?` (dienkripsi AES-256-GCM). Cegah laporan `OPEN` ganda (`409`) |
| GET /community/circles | User | Daftar Recovery Circles aktif (`id`, `slug`, `title`, `description`, `rules`, `memberCount`, `joined`, `D-037`, `no-store`) |
| POST dan DELETE /community/circles/:id/join | User | Gabung (`POST`) atau keluar (`DELETE`) circle aktif secara idempotent (`404` bila circle tidak ditemukan/nonaktif), mengembalikan ringkasan circle terbaru (`D-037`) |
| GET /moderation/queue | Admin | Query `scope` (`POST`/`COMMENT`/`REPORT`), `status?`, `cursor?`, `limit` (1–50), urutan FIFO. `COMMENT` menyertakan konteks post/komentar induk (`targetBody`, `parentBody`); `REPORT` mendekripsi catatan tanpa `reporterId`/`reporterUsername` |
| POST /moderation/cases/:targetId/decision | Admin | Header `Idempotency-Key` UUID, body `targetType`, `decision` (`APPROVE`/`HOLD`/`REJECT`/`REMOVE`), `reasonCode` (katalog enum resmi), `note?`, `reportId?`. Kunci baris, tolak self-moderation (`403`) & konflik (`409`), tutup laporan `OPEN` saat `REJECT`/`REMOVE` |
| POST /moderation/reports/:id/dismiss | Admin | Header `Idempotency-Key` UUID, body `reasonCode`, `note?`. Menutup laporan `OPEN` menjadi `DISMISSED` tanpa menghapus konten; tolak self-dismissal terhadap konten sendiri (`403`) |
| GET, POST /moderation/sanctions dan POST /moderation/sanctions/:id/revoke | Admin | Daftar sanksi (`userId?`, `activeOnly?`), terbitkan `WARN` atau `SUSPEND` (wajib `durationHours` 1–720, tolak self-sanction `422`), serta cabut sanksi aktif (`Idempotency-Key` + audit) |
| GET dan PUT /moderation/feature-flags/community-write | Admin | Membaca dan mengubah kill switch `community_write_enabled` (`enabled`, `reasonCode`, `Idempotency-Key`) dengan audit `oldEnabled`/`newEnabled` |
| GET /moderation/audit-logs | Admin | Paginasi cursor `(occurredAt DESC, id DESC)` khusus entitas moderasi (`post`, `comment`, `content_report`, `sanction`, `feature_flag`), metadata minimal tanpa teks sensitif |
| GET /karya/skills | User, Partner, Admin | Daftar kompetensi aktif untuk filter Karya dan form editor mitra |
| GET /admin/karya/skill-catalog | Admin | Daftar kategori dan keterampilan aktif maupun nonaktif |
| PUT /admin/karya/skill-categories/:code | Admin | Tambah atau ubah nama kategori. Kode tetap dan perubahan diaudit |
| PUT /admin/karya/skills/:code | Admin | Tambah atau sunting keterampilan, kategori, dan status aktif. Penautan lama tetap tersedia dan perubahan diaudit |
| GET /karya/earnings | User | Jumlah pembayaran riil milik pengguna yang penerimaannya sudah dikonfirmasi. `confirmedIncomeIdr` berupa string IDR, termasuk `"0"` saat belum ada pembayaran |
| GET /karya/my-skills | User aktif | Daftar keterampilan milik pengguna sendiri (`skillCode`, `skillName`, `level` 1–4, `source`, `verifiedAt`, `updatedAt`, `D-036`, `no-store`) |
| PUT /karya/my-skills/:skillCode | User aktif | Body `{ level }` (`1..2` untuk `SELF_DECLARED`, `422` bila `level` di luar `1..2`, `404` bila skill tidak ditemukan/tidak aktif; tolak menimpa `VERIFIED_WORK`/`ADMIN_VERIFIED` `409`) |
| DELETE /karya/my-skills/:skillCode | User aktif | Hapus keterampilan `SELF_DECLARED` milik sendiri (`409` bila `VERIFIED_WORK` atau `ADMIN_VERIFIED`, `404` bila belum dimiliki) |
| GET /karya/jobs | User | Query `q?`, `skillCode?`, `demoOnly?`, `sort?`, `cursor?`, `limit` (1–50). Default sesuai tenggat terdekat. Urutan opsional memakai waktu terbit, tarif, atau estimasi durasi. Pekerjaan tanpa pembayaran diletakkan setelah pekerjaan berbayar pada urutan tarif. Cursor terikat pada urutannya. Hanya job `OPEN`, mitra `VERIFIED`, `fundingStatus` `CONFIRMED`/`SANDBOX_FUNDED`, `deadlineAt > now`, beserta `remainingSlots`, `fundingLabel`, `nonEscrowNotice`, dan ringkasan non-blocking `skillMatch` (`D-036`, `no-store`) |
| POST /partner/images | User atau mitra | Multipart kind PARTNER_LOGO atau JOB_COVER dan file JPEG/PNG, maksimum 2 MiB. API membatasi ukuran dan memeriksa signature sebelum menyimpan ke bucket privat. Sampul hanya untuk mitra terverifikasi. Kunci objek acak terikat ke pemilik dan tujuan. |
| GET /partner/profile/logo | Pemilik akun mitra | Signed URL maksimum 5 menit. Profil tanpa logo mengembalikan 404. |
| PATCH /partner/profile/logo | Pemilik akun mitra | Body logoObjectKey. Backend memeriksa pemilik, tujuan, ukuran, MIME, dan signature. Perubahan diaudit. |
| GET /karya/jobs/:id/cover | Mitra pemilik, Admin, atau pengguna untuk pekerjaan tayang | Signed URL maksimum 5 menit, 404 bila tak punya akses atau sampul kosong. |
| GET /karya/jobs/:id | User | Ketentuan, persyaratan, label pendanaan, `demoOnly`, `rewardIdr` string integer, dan ringkasan non-blocking `skillMatch` (`D-036`); selain job tayang -> `404` |
| GET dan POST /partner/profile | User / Partner | Lihat profil mitra sendiri atau ajukan profil mitra baru (`Idempotency-Key`, status awal `PENDING`, tidak bisa self-verify) |
| GET /partner/summary | Partner pemilik | Hitungan tanpa paginasi untuk mitra sendiri: `totalJobs` semua status, `openJobs` status `OPEN`, `inProgressAssignments` status `ASSIGNED`, `IN_PROGRESS`, atau `REVISION_REQUESTED`, dan `incomingAssignments` status `SUBMITTED` atau `UNDER_REVIEW`. `404` bila profil mitra tidak ada. `no-store`. |
| GET /partner/jobs dan GET /partner/jobs/:id | Partner pemilik | Daftar dan detail job milik mitra sendiri, termasuk `reviewReasonCode` dan `reviewNote`. Daftar mendukung `status` opsional sebelum paginasi. |
| POST /partner/jobs | Partner terverifikasi | Header `Idempotency-Key` UUID; buat `DRAFT` dengan validasi `rewardIdr` string integer dan filter anti-deposit/promosi judi (`422`). Mitra `demoOnly` dipaksa job `demoOnly` |
| PATCH /partner/jobs/:id | Partner pemilik | Draf dan pekerjaan terbuka dapat disunting dengan `revision` terkini. Penyuntingan `OPEN` mengembalikan pekerjaan ke `DRAFT` dengan `UNFUNDED` untuk tinjauan ulang dan dicatat di audit. Penugasan yang sudah dibuat tetap memakai snapshot awal. Kuota minimal sama dengan jumlah penugasan yang sudah diambil. `409` untuk revisi usang atau status yang terkunci. |
| POST /partner/jobs/:id/submit-review | Partner pemilik | Header `Idempotency-Key` UUID; validasi tenggat & mitra `VERIFIED`, transisi `DRAFT -> REVIEW` |
| POST /partner/jobs/:id/close | Partner pemilik | Header `Idempotency-Key` UUID; tutup `OPEN -> CLOSED` atau batalkan `DRAFT`/`REVIEW -> CANCELLED` dengan `reasonCode` |
| GET /admin/partners dan POST /admin/partners/:id/decision | Admin | Daftar mitra & keputusan `APPROVE` (`VERIFIED` + beri role `PARTNER` di `user_roles` secara atomik) atau `SUSPEND` (tutup seluruh job `OPEN` miliknya ke `CLOSED`). Tolak self-verification (`403`) |
| GET /admin/jobs dan POST /admin/jobs/:id/decision | Admin | Daftar antrean job (default `REVIEW`) & keputusan `APPROVE` (wajib mitra `VERIFIED`, `deadlineAt > now`, dan kecocokan `SANDBOX_FUNDED`/`CONFIRMED`, dan `revision` yang sesuai jika ada sampul. Perubahan revisi menghasilkan `409`. Tolak self-approval `403`), `REQUEST_CHANGES` (`REVIEW -> DRAFT`), atau `CANCEL` |
| POST /karya/jobs/:id/claim | User aktif | Header `Idempotency-Key` UUID; atomic conditional update kuota (`409 SLOT_UNAVAILABLE` bila penuh/tutup/kedaluwarsa, `404` bila `DRAFT`/`REVIEW`/`UNFUNDED`/mitra belum `VERIFIED`, `403` bila self-claim). Hitung hari check-in dalam transaksi dan batalkan transaksi dengan `403 KARYA_LEVEL_REQUIRED` bila belum memenuhi minimum atau batas tarif. Berhasil menghasilkan assignment dengan snapshot immutable dan event `JOB_CLAIMED`. |
| GET /karya/level | User aktif, pemilik | Tingkat, hari check-in kumulatif, batas tarif IDR, sasaran berikutnya, dan pilihan tampil di Ruang Cerita. Satu tanggal dihitung sekali lewat constraint `daily_checkins`. |
| PUT /karya/level/visibility | User aktif, pemilik | Simpan pilihan `showInCommunity`, bawaan false. Kiriman dan komentar menampilkan `authorKaryaLevel` hanya jika pemilik memilih dan tingkat sudah terbuka. |
| GET /karya/assignments | User atau partner | Query `roleView?` (`WORKER`/`PARTNER`), `jobId?`, `status?`, `stage?` (`ACTIVE`/`REVIEW`/`COMPLETE`), `cursor?`, `limit` (1–50). Filter tahap diterapkan sebelum paginasi. `REVIEW` mencakup kiriman baru dan yang sedang ditinjau. Revisi dan pembayaran tertunda masih `ACTIVE`. Daftar assignment sesuai cakupan sendiri tanpa data kesehatan/keuangan pekerja. |
| GET /karya/assignments/:id | Peserta | Detail workspace snapshot immutable + riwayat `events`, `submissions` (termasuk `files` dan `review`), ringkasan `payment`, dan `disputes`; peserta asing -> `404` |
| POST /karya/assignments/:id/start | Worker pemilik | Header `Idempotency-Key` UUID; transisi `ASSIGNED -> IN_PROGRESS` dengan row lock (`422` bila lewat tenggat, `409` bila status bukan `ASSIGNED`) |
| POST /karya/assignments/:id/submissions | Worker pemilik | Header `Idempotency-Key` UUID; body `textBody?`, `files?` (kunci privat `karya/assignments/:id/submissions/...`, allowlist `TDD 8`: PDF/JPEG/PNG/TXT/CSV, maks 10 MiB, verifikasi `Storage.info()` di luar transaksi DB atas keberadaan, ukuran aktual, dan kecocokan `contentType`+ekstensi, lihat `D-029`). Validasi `deliverableTypeSnapshot` & tenggat (`422`), membuat versi append-only baru, berpindah ke `SUBMITTED` |
| POST /karya/submissions/:id/review | Partner pemilik | Header `Idempotency-Key` UUID; body `decision` (`APPROVE`/`REVISE`/`REJECT`), `reason?` (wajib 5–1000 karakter untuk `REVISE`/`REJECT`). Hanya versi terbaru yang belum direview, tolak self-review (`403`), cek `revisionsUsed < revisionLimitSnapshot` & tenggat (`422`), `APPROVE` membuat baris `job_payments` (`AWAITING`) secara atomik |
| POST /karya/assignments/:id/payment-proof | Partner pemilik | Header `Idempotency-Key` UUID; body `proofObjectKey` (`karya/assignments/:id/payment-proof/...`, ekstensi PDF/JPEG/PNG) dan `amountIdr` (wajib persis sama dengan `rewardSnapshot`, `422` bila beda). Verifikasi `Storage.info()` di luar transaksi DB (keberadaan, ukuran aktual maks 5 MiB, kecocokan `contentType`+ekstensi), tolak self-payment (`403`), transisi atomik `AWAITING_PAYMENT -> PROOF_SUBMITTED` (tidak pernah otomatis `PAID`) |
| POST /karya/assignments/:id/confirm-payment | Worker pemilik | Header `Idempotency-Key` UUID; wajib status `PROOF_SUBMITTED` (`409` selain itu), transisi atomik `job_payments.status -> CONFIRMED` (`confirmedAt`) dan `job_assignments.status -> PAID` tanpa saldo/escrow |
| POST /karya/assignments/:id/disputes | Peserta | Header `Idempotency-Key` UUID; body `reason` (10–2000 karakter). Hanya status `SUBMITTED`/`UNDER_REVIEW`/`REVISION_REQUESTED`/`AWAITING_PAYMENT`/`PROOF_SUBMITTED`, cegah sengketa `OPEN` ganda (`409`), simpan `previousStatus`, bekukan assignment & pembayaran ke `DISPUTED` |
| GET /admin/disputes dan POST /admin/disputes/:id/resolve | Admin | Antrean sengketa FIFO (`status` default `OPEN`) & penyelesaian dengan `Idempotency-Key`, `targetStatus` (`PREVIOUS`/`AWAITING_PAYMENT`/`CANCELLED`, tanpa `PAID` otomatis), `resolution` (10–2000 karakter). Tolak self-resolution (`403`), sinkronkan `job_payments`, dan catat audit |
| GET /finance/categories | User | Query opsional `direction` (`INCOME`/`EXPENSE`). Daftar kategori sistem aktif dan milik sendiri (`isGamblingRelated`, `isSystem`, `no-store`) |
| GET /finance/transactions | User | Query `from?`, `to?` (maks 366 hari), `direction?`, `categoryId?`, `includeVoided?` (default `false`), `cursor?`, `limit` (1–50). Urutan stabil `(occurredOn DESC, createdAt DESC, id DESC)`, catatan didekripsi hanya untuk pemilik (`no-store`) |
| POST /finance/transactions | User | Header `Idempotency-Key` UUID; body `categoryId`, `direction`, `amountIdr` (string integer positif 1–12 digit, `422` bila `<= 0`/desimal), `occurredOn` (`YYYY-MM-DD`, tolak masa depan `422`), `note?` (dienkripsi AES-256-GCM terikat `userId`+`transactionId`, bebas audit/log) |
| POST /finance/transactions/:id/void | Pemilik | Header `Idempotency-Key` UUID; body `reason` (3–250 karakter) dan opsional `replacement` (`CreateTransactionDto`). Kunci baris `FOR UPDATE`, tolak asing (`404`), tolak sudah void (`409`), tolak sumber `DEBT` (`409`), dan tolak `replacement` pada sumber `KARYA` (`422` agar tidak hitung ganda saat impor ulang); pengganti atomik dengan `replacementOf` tanpa penghitungan ganda |
| GET /finance/import-karya | Worker pemilik | Daftar pembayaran Karya terkonfirmasi (`job_payments.status = CONFIRMED` dan `assignment.status = PAID`) milik sendiri (maks 50) beserta `demoOnlySnapshot`, `canImport`, dan `importedTransactionId` (`null` jika belum/sudah di-void); privat per pekerja dan tidak pernah dibuka ke mitra |
| POST /finance/import-karya/:paymentId | Worker pemilik | Header `Idempotency-Key` UUID; body `confirmImport` (wajib `true`, selain itu `422`), opsional `occurredOn` (`YYYY-MM-DD`, default tanggal lokal `confirmedAt` sesuai timezone profil, tolak masa depan `422`), dan opsional `note` (dienkripsi AES-256-GCM, default `Impor Karya: <titleSnapshot>`). Kunci `job_payments` `FOR UPDATE`, tolak asing (`404`), tolak sandbox `demoOnlySnapshot = true` (`422`), tolak belum `CONFIRMED`/`PAID` (`409`), buat tepat 1 transaksi `INCOME` kategori sistem `KARYA` (`sourceType = KARYA`, `sourceId = paymentId`); retry key sama maupun key baru saat masih aktif mengembalikan transaksi yang sama dengan `alreadyImported: true` tanpa duplikasi (`transactions_active_source_uidx`) |
| GET /finance/summary | User | Query `from?`, `to?` (default bulan berjalan sesuai timezone profil, maks 366 hari). Agregat `BigInt` murni transaksi aktif (`voidedAt IS NULL`): `totalIncomeIdr`, `totalExpenseIdr`, `netCashflowIdr` (jujur negatif), `isDeficit`, `gamblingExpenseIdr` (privat), `activeCount`, `byCategory`, dan `disclaimer` bukan saldo rekening |
| GET dan POST /finance/debts | User | Daftar (`status?`) dan buat utang milik sendiri (`Idempotency-Key`, alias kreditur terenkripsi AES-256-GCM, `initialAmountIdr > 0`, `no-store`) |
| POST /finance/debts/:id/payments | Pemilik | Header `Idempotency-Key` UUID; `principalIdr`, `interestIdr?`, `feeIdr?`, `paidOn`, `note?`. Kunci baris `FOR UPDATE`, validasi `principal <= outstanding` (`422`), buat tepat 1 transaksi `EXPENSE` (`DEBT_PAYMENT`) dan 1 `debt_payments`, kurangi pokok saja, otomatis `PAID` saat 0 |
| POST /finance/debts/:id/payments/:paymentId/void | Pemilik | Header `Idempotency-Key` UUID; `reason` (3–250). Void `debt_payments` dan transaksi terkait atomik di bawah `FOR UPDATE`, hitung ulang `outstandingIdr` dan status |
| GET /finance/debts/:id/projection | Pemilik | Query `monthlyAllocationIdr` atau breakdown `monthlyIncomeIdr`/`essentialsIdr`/`reserveIdr`/`mandatoryObligationsIdr`. Hitung ceiling `BigInt` murni tanpa bunga, tolak proyeksi palsu pada utang berbunga (`INTEREST_NOT_PROJECTED`), tampilkan defisit jujur + rujukan dukungan |
| GET, POST, dan PATCH /finance/goals | User | Daftar (`status?`), buat (`Idempotency-Key`), dan ubah/arsipkan tujuan dana milik sendiri beserta progres aktual dan penafian bukan saldo bank |
| POST /finance/goals/:id/allocations dan .../void | Pemilik | Header `Idempotency-Key` UUID; catat atau batalkan alokasi aktual (`amountIdr > 0`, `allocatedOn`), terpisah dari transaksi pengeluaran, boleh melewati target (`displayPercent` maks 100) |
| GET /finance/payday | User | Query opsional `cycleMonth` (`YYYY-MM`, default bulan lokal sesuai timezone profil). Mengembalikan rencana payday, `isPaydayWindow` (H-1 s.d. H+2 dengan clamping akhir bulan), `items` (item aktif + item nonaktif yang punya centang di siklus itu), `completedCount`, `totalActiveCount`, `completedTargetIdr`, `totalTargetIdr`, `note` terdekripsi milik sendiri, dan `disclaimer` checklist manual non-transfer (`D-036`, `no-store`) |
| PUT /finance/payday | User | Header `Idempotency-Key` UUID; body `paydayDay` (`1..31`), `reminderOptIn`, `note?` (dienkripsi AES-256-GCM), dan `items` (1–15 item: `id?`, `label` 2–80 karakter, `targetIdr` string integer positif). Item lama yang tidak dikirim di-soft-deactivate (`active = false`) agar riwayat siklus lama tetap utuh (`D-036`) |
| PUT /finance/payday/cycles/:cycleMonth/items/:itemId | Pemilik | Header `Idempotency-Key` UUID; body `{ checked: boolean }`. Konfirmasi atau batalkan centang item pada siklus `YYYY-MM` secara idempotent (tolak item asing `404`, tolak item nonaktif saat `checked: true` `409`, `D-036`) |
| GET /support/directory | Guest | Daftar rujukan terverifikasi |
| GET /professionals | User, Professional, Admin | Daftar profesional aktif dan terverifikasi (`demoOnly`, `sandboxNotice`, `openSlotCount`, menyapu hold `REQUESTED` kedaluwarsa secara malas ke `EXPIRED`, Mode Sandbox Terlabel per `D-038`, `no-store`) |
| GET /professionals/:id/slots | User, Professional, Admin | Daftar slot `OPEN` masa depan milik profesional aktif terverifikasi setelah menyapu hold kedaluwarsa (`404` bila tidak aktif/tidak ada, `D-038`, `no-store`) |
| POST /professional/slots | Profesional, Admin (khusus Sandbox `user_id IS NULL`) | Body `professionalId?` (wajib bagi `ADMIN` untuk profil Sandbox terverifikasi `demoOnly: true` tanpa `user_id`), `startsAt`, `endsAt` (masa depan, 15–180 menit), `kind` (`FREE_INTRO`/`PAID_EXTERNAL`), `feeIdr?`. Tolak tumpang tindih slot aktif di bawah lock (`409`, diaudit di `audit_logs`, `D-038`) |
| POST /appointments | User | Header `Idempotency-Key` UUID; body `slotId`, `note?` (catatan topik pra-sesi dibagikan antara pemesan & profesional/reviewer Sandbox, dienkripsi AES-256-GCM). Menyapu hold kedaluwarsa, lock slot `FOR UPDATE`, tolak slot penuh/kedaluwarsa (`409`), tolak self-booking (`403`), ubah slot `HELD`, buat `REQUESTED` (`demoOnly`, `nonClinicalNotice`, `D-038`) |
| GET /appointments | Peserta (User, Professional, atau Admin untuk antrean Sandbox) | Daftar booking milik sendiri (atau seluruh booking Sandbox `demoOnly: true` tanpa `user_id` bagi `ADMIN`) setelah menyapu hold kedaluwarsa, beserta `demoOnly` dan `nonClinicalNotice` (`no-store`) |
| POST /appointments/:id/confirm | Profesional pemilik (atau Admin pada demo sintetis) | Header `Idempotency-Key` UUID; hanya `REQUESTED -> CONFIRMED` dan slot `BOOKED`; siapkan conversation `CONSULTATION` bila akun profesional tertaut (`D-038`) |
| POST /appointments/:id/cancel | Peserta | Header `Idempotency-Key` UUID; body `reason?`; hanya `REQUESTED`/`CONFIRMED -> CANCELLED`, bebaskan slot ke `OPEN` bila masa depan else `CLOSED`, ubah conversation terkait menjadi `READ_ONLY` (`D-038`) |
| POST /appointments/:id/reschedule | User pemesan | Header `Idempotency-Key` UUID; body `newSlotId`, `note?`; menyapu hold kedaluwarsa, atomik batalkan lama + bebaskan slot lama + hold slot baru + buat penerus dengan `supersedesId` (`409` bila slot baru tidak tersedia, `D-038`) |
| POST /appointments/:id/complete | Profesional pemilik (atau Admin pada demo sintetis) | Header `Idempotency-Key` UUID; hanya `CONFIRMED -> COMPLETED`, ubah conversation terkait menjadi `READ_ONLY` (`D-038`) |
| POST /conversations/for-assignment/:assignmentId | Worker atau Partner pemilik assignment | Idempoten membuka/mengembalikan conversation scoped `JOB` untuk assignment Karya aktif (`404` bila asing, `D-038`) |
| GET /conversations | Peserta | Daftar conversation scoped (`JOB`/`CONSULTATION`) yang bisa diakses beserta `status`, `canWrite`, `unreadCount`, dan `participants` (tanpa DM antarpengguna, `D-038`, `no-store`) |
| GET /conversations/:id/messages | Anggota aktif | Riwayat pesan terdekripsi milik conversation maks 50 (`404` bila bukan anggota/dicabut, `no-store`). Muatan awal tanpa `cursor`/`before` mengembalikan `limit` pesan terbaru dalam urutan kronologis (`ASC`) dengan `meta: { hasMore, prevCursor?, nextCursor? }`; `before` memuat riwayat lebih lama dan `cursor` melakukan polling pesan lebih baru (`400` bila keduanya dikirim bersamaan, `D-038`) |
| POST /conversations/:id/messages | Anggota aktif | Body `clientMessageId` UUID (idempoten) dan `text` (1–1000, teks biasa non-HTML, dienkripsi AES-256-GCM). Tolak jika `READ_ONLY`/`CLOSED` (`409`), rate limit 20 pesan/menit per user per conversation (`429` + `Retry-After`, `D-038`) |
| GET /conversations/:id/messages/:messageId | Anggota aktif | Mengambil satu pesan atau penanda pesan ditarik, dengan `404` untuk akses atau konteks yang salah |
| PATCH /conversations/:id/messages/:messageId | Pengirim, anggota aktif | Body `text` (1–1000). Mengembalikan pesan dengan `editedAt` jika berubah. `409` bila pesan sudah ditarik atau conversation tidak `OPEN` |
| DELETE /conversations/:id/messages/:messageId | Pengirim, anggota aktif | Menarik pesan dan mengembalikan penanda dengan `removedAt` dan teks kosong. `409` bila conversation tidak `OPEN` |
| POST /conversations/:id/messages/photo | Anggota aktif `JOB` | Multipart `clientMessageId` UUID, `file` JPEG/PNG maksimal 5 MiB, dan `text` opsional. Memakai aturan status, idempotensi, dan batas kirim pesan teks. Response menambahkan `photo.mimeType` |
| GET /conversations/:id/messages/:messageId/photo | Anggota aktif `JOB` | Mengembalikan `url` bertanda tangan dan `expiresIn` 60 detik. `404` bila foto, pesan, atau keanggotaan tidak tersedia |
| POST /conversations/:id/read | Anggota aktif | Body `lastReadMessageId` UUID; memperbarui penanda baca secara idempoten (`404` bila pesan/room bukan miliknya, `D-038`) |
| POST /uploads/sign | User atau Partner | Body `purpose` (`KARYA_SUBMISSION` PDF/JPEG/PNG/TXT/CSV maks 10 MiB / `KARYA_PAYMENT_PROOF` PDF/JPEG/PNG maks 5 MiB sesuai `D-029`), `assignmentId`, `fileName`, `mime`, `sizeBytes`. Rate limit 20/10 menit (`429`), validasi kepemilikan & status (`404`/`409`/`422`), kembalikan `{ objectKey, uploadUrl, token, expiresInSeconds, maxBytes }` (`expiresInSeconds` petunjuk UI; `503` bila Storage belum siap/gagal transport, tanpa log URL) |
| POST /uploads/sign-download | Peserta atau Admin (sengketa `OPEN`) | Body `assignmentId` dan `objectKey` terdaftar pada `job_submission_files` atau `job_payments.proof_object_key` (`404` bila asing/tidak terdaftar/sengketa sudah `RESOLVED`). Kembalikan `{ objectKey, downloadUrl, expiresInSeconds: 300 }` (TTL maks 5 menit, tanpa query string) |
| POST /reports/upload-sign | User aktif | Body `fileName`, `mime` (`application/pdf`, `image/jpeg`, `image/png`), `sizeBytes` (maks 5 MiB). Rate limit 20/10 menit (`429`), terpisah dari DTO Karya (`D-035`). Kembalikan `{ objectKey, uploadUrl, token, expiresInSeconds, maxBytes }` |
| POST /reports/:id/evidences/:evidenceId/sign-download | Pemilik laporan atau Admin | Memverifikasi kepemilikan atau role `ADMIN` (`404` bila asing/tidak ada), kembalikan `{ objectKey, downloadUrl, expiresInSeconds: 300 }` (tanpa query string, `no-store`) |
| POST /reports | Guest atau User aktif (`@OptionalAuth()`) | Header `Idempotency-Key` UUID; body `category` (`SITE_URL`/`SOCIAL_ACCOUNT`/`PROMO_CONTENT`/`BANK_OR_EWALLET_ACCOUNT`), `platform`, `target` (teks biasa non-klik, tolak HTML mentah, tanpa fetch/SSRF), `description?`, `observedAt`, `enableTracking?` (Guest), `evidences?` (khusus User aktif, maks 3, diverifikasi `Storage.info()`, ditolak `422` untuk Guest). Rate limit Guest 5/jam/IP, User 10/jam/profil (`429` + `Retry-After`). Kembalikan tanda terima, `safeSummary` non-klik, `officialChannel`, dan `guestTrackingToken` sekali saja bila Guest mengaktifkan pelacakan |
| GET /reports/mine | User aktif | Daftar laporan milik sendiri (cursor pagination maks 50, urutan `(createdAt, id)`), `no-store` |
| GET /reports/:id | Pemilik, Admin, atau Guest via header `X-Report-Token` | Status, riwayat status, `safeSummary` non-klik, dan `officialChannel` sesuai cakupan tanpa membuka pelapor lain. Brute force token Guest dibatasi `(IP + reportId)` 10/15 menit & IP 30/15 menit (`429` + `Retry-After`), ID tidak ada atau token salah sama-sama `404` |
| GET /moderation/gambling-reports | Admin | Antrean laporan judol filter `status?`, cursor pagination maks 50; menyertakan `duplicateCount` internal berbasis `target_hash` tanpa membuka identitas/isi pelapor lain |
| POST /moderation/gambling-reports/:id/transition | Admin | Header `Idempotency-Key` UUID; body `revision`, `toStatus`, `reasonCode`, `forwardingChannel?`, `officialReference?` (wajib non-kosong pada `FORWARDED`/`EXTERNAL_UPDATE`). Tolak self-moderation (`403`), konflik revisi (`409`), dan transisi ilegal (`422`) |
| GET /notifications | Auth | Daftar notifikasi privat netral milik sendiri (urutan `(createdAt DESC, id DESC)`, maks 50, filter `unreadOnly?`, `meta: { unreadCount, hasMore, nextCursor? }`, tanpa isi sensitif, `WBS 5.5`, `no-store`) |
| POST /notifications/:id/read | Pemilik | Menandai satu notifikasi sebagai terbaca secara idempoten (`404` bila milik pengguna lain atau tidak ada, `WBS 5.5`) |
| POST /notifications/read-all | Auth | Menandai seluruh notifikasi belum terbaca milik sendiri sekaligus secara idempoten (`WBS 5.5`) |
| GET /admin/flags | Admin | Daftar |
| PATCH /admin/flags/:key | Admin | Audit dan gerbang |

Catatan implementasi:

- Varian GET, POST, dan PATCH diimplementasikan satu per satu di OpenAPI.
- Upload laporan guest di P1 boleh tanpa lampiran dulu untuk mencegah penyalahgunaan storage anonim. Jika diaktifkan, pakai tiket upload berumur pendek dan CAPTCHA serta rate limit.
- Autentikasi tidak boleh dibuat dengan mempercayai user ID dari request.
- Endpoint autentikasi ditangani SDK Supabase, bukan backend password ganda.

### 6.3 Contoh payload

`PUT` check-in mengganti isi untuk tanggal itu. Field opsional yang dilewatkan atau diberi `null` dikosongkan. Jika penyimpanan perlu diulang dalam 24 jam, kirim key dan payload yang sama. Selama entri belum dikoreksi lagi, ulangan mengembalikan revision hasil penyimpanan dan ringkasan saat ini tanpa menulis ulang. Key yang sama dengan isi berbeda atau revision yang sudah berubah menghasilkan 409. Muat ulang check-in sebelum mengoreksi lagi.

```json
// PUT /recovery/checkins/2026-12-03 (Idempotency-Key: uuid)
{"gamblingStatus":"NO","urgeLevel":3,"triggers":["STRESS"],"revision":0}
// 200
{"data":{"localDate":"2026-12-03","revision":1,"localToday":"2026-12-03","asOfDate":"2026-12-03","todayProvisional":false,"checkinStreak":1,"confirmedNoStreak":1,"totalCheckins":1,"confirmedNoDays":1,"skippedDays":0,"emptyDays":0,"milestones":["FIRST_CHECKIN"]}}
```

```json
// POST /karya/jobs/{uuid}/claim (Idempotency-Key: uuid)
{}
// 201
{"data":{"assignmentId":"<uuid>","status":"ASSIGNED","rewardIdr":"20000","demoOnly":true}}
// 409
{"error":{"code":"SLOT_UNAVAILABLE","message":"Kuota pekerjaan sudah penuh.","requestId":"<uuid>"}}
```

```json
// POST /finance/debts/{uuid}/payments
{"principalIdr":"750000","interestIdr":"0","feeIdr":"0","paidOn":"2026-12-05"}
// 201
{"data":{"paymentId":"<uuid>","outstandingIdr":"5250000","transactionId":"<uuid>"}}
```

```json
// POST /conversations/{uuid}/messages
{"clientMessageId":"<uuid>","text":"Apakah format hasil berupa spreadsheet?"}
// 201
{"data":{"id":"<uuid>","conversationId":"<uuid>","senderId":"<uuid>","senderUsername":"pekerja_pulih","clientMessageId":"<uuid>","text":"Apakah format hasil berupa spreadsheet?","isMine":true,"createdAt":"2026-12-05T10:00:00Z"}}
```

Event socket:

| Event | Arah | Isi |
|---|---|---|
| conversation:join | client ke server | `{conversationId}`, dijawab ack `{ok:true}` atau `{ok:false, code: "NOT_FOUND" \| "RATE_LIMITED" \| "UNAUTHORIZED"}`. `TOO_MANY_CONNECTIONS` hanya muncul di handshake |
| conversation:leave | client ke server | `{conversationId}`, dijawab ack dengan bentuk yang sama |
| message:new | server ke room `conversation:{id}` | `{id, conversationId, senderId, senderUsername, clientMessageId, text, createdAt}` |
| message:read | server ke room `conversation:{id}` | `{conversationId, userId, lastReadMessageId, readAt}` |
| notification:new | server ke user | Belum dirilis. Di luar WBS 5.4 |

Typing indicator tidak masuk MVP. Payload event tidak memuat isi kesehatan atau keuangan. Riwayat saat reconnect diambil lewat REST. Join dibatasi lajunya, keanggotaan diverifikasi di setiap join, dan pesan tetap tersimpan sebelum event dikirim.

## 7. Implementasi frontend

Aturan umum:

- Route group Next.js: `(public)`, `(auth)`, `(user)`, `(partner)`, `(professional)`, `(admin)`. Layout berbagi navigasi. Permission tercermin di UX, tetapi API yang memutuskan.
- Halaman publik static atau SSR. Data personal dinamis dan no-store, tanpa prerender publik yang membawa secret.
- Key TanStack Query memuat scope user atau sesi dan resource. Invalidasi setelah mutasi dan event socket, dan dikosongkan saat logout.
- RHF dan Zod untuk input user. Galat DTO backend dipetakan ke field.
- Navigasi keyboard, label, fokus, responsif 360px, skeleton memuat, serta keadaan kosong, galat, dan disabled.
- Tidak ada infinite scroll atau tekanan notifikasi.
- Jeda bisa diakses dari header publik dan dashboard, dengan fallback statis yang sudah ditinjau dan tidak bergantung pada API.

| Grup halaman | Data pemilik dan keadaan tepi |
|---|---|
| `/`, `/edukasi`, `/skrining`, `/jeda`, `/bantuan` | Konten publik, jawaban anonim hanya lokal, fallback bila persetujuan tidak tersedia |
| `/dashboard`, `/check-in`, `/recovery` | Ringkasan milik sendiri, tanggal yang hilang, opt-out streak, tanpa skor klinis |
| `/cerita`, `/circles` | Teks yang disetujui, indikator pending untuk post sendiri, lapor dan block, fitur nonaktif |
| `/karya`, `/karya/saya`, `/partner` | Daftar, workspace, 409 kuota, revisi, bukti dan konfirmasi, label sandbox |
| `/keuangan` | Ledger, utang, dan tujuan milik sendiri, anggaran negatif, estimasi terpisah |
| `/konsultasi`, `/professional` | Rujukan sebagai default, slot terverifikasi bila aktif, konflik booking |
| `/lapor`, `/laporan-saya` | Bukti privat, target tidak bisa diklik, catatan status eksternal |
| `/admin` | Verifikasi mitra dan pekerjaan, sengketa, kurasi artikel, tautan Pusat Moderasi |
| `/admin/moderasi` | Antrean, laporan judol, sanksi, audit, flag. `/moderation` mengarah ke rute ini |

## 8. Keamanan, privasi, dan batas klinis

Data kesehatan dan keuangan pribadi tergolong data pribadi spesifik menurut UU PDP (PRD R12). Cakupan kompetisi hanya demo sintetis. Peluncuran nyata butuh tinjauan hukum, privasi, dan profesional, juga consent, respons operasional, dan perlindungan pengguna.

Kontrol umum:

- TLS untuk HTTPS dan WSS. Secret di environment.
- Bucket file privat dengan signed URL maksimal 5 menit (usulan).
- Cek MIME sniffing dan ukuran. Hapus EXIF bila perlu. Scan atau karantina bila tersedia.
- Tolak file executable, SVG atau HTML, dan fetch URL sembarang.
- Allowlist awal untuk file pekerjaan: PDF, JPEG, PNG, TXT, CSV, maksimal 10 MB. Video lewat alur eksternal aman yang disetujui atau P2, tanpa tautan publik. Gambar bukti maksimal 5 MB.
- Tolak executable dan makro spreadsheet. Periksa injeksi formula CSV pada ekspor.
- Simpan object key, jangan pernah menyimpan signed link di log. Hapus upload yatim yang kedaluwarsa.

Enkripsi:

- Envelope encryption tingkat aplikasi untuk catatan, pengenal keuangan pribadi, skor skrining, isi konsultasi dan pesan, serta teks target bukti.
- Kunci dari secret storage, dengan ID kunci berversi, authenticated encryption, dan rencana rotasi.
- Angka saldo dan status check-in yang dibutuhkan untuk komputasi dilindungi enkripsi saat transit dan saat disimpan dari penyedia bila tersedia, dengan least privilege, RLS atau schema privat, dan policy pemilik.
- Jangan mengklaim E2EE. Server bisa mendekripsi field yang berwenang.

Lain-lain:

- Tidak ada data privat di analytics klien, telemetri, parameter query URL, atau crash log.
- Akses admin dibatasi pada role dan metadata. Eskalasi dukungan eksplisit dan diaudit.
- Cloudflare DNS dan TLS. Jangan cache API yang terautentikasi.
- CSP, HSTS setelah HTTPS tervalidasi, secure headers, CSRF bila memakai cookie auth, validasi request, rate limiting, dan konten yang disanitasi.
- Tinjau dependensi dan lockfile.
- Jangan pernah membuka situs judi nyata untuk pengujian.

### 8.1 Usulan retensi

Usulan ini butuh persetujuan sebelum peluncuran nyata.

| Data | Penanganan yang diusulkan |
|---|---|
| Skrining anonim dan Jeda | Hanya di memori browser, tanpa catatan server |
| Pemulihan dan keuangan personal | Sampai ada permintaan hapus atau kebijakan retensi. Ekspor data sendiri. Purge setelah permintaan terverifikasi dengan target 30 hari, tunduk pada kewajiban yang sah |
| Bukti dan sengketa Karya | Simpan bukti minimal selama sengketa dan kewajiban pembayaran ada, tinjau 90 hari setelah selesai |
| Pesan koordinasi pekerjaan | Usulan 90 hari setelah selesai kecuali ada sengketa aktif |
| Koordinasi konsultasi | Kebijakan terpisah dengan profesional. Isi klinis dinonaktifkan sampai disetujui |
| Laporan dan bukti | Usulan 90 hari setelah selesai, kecuali proses eksternal yang sah masih berjalan |
| Moderasi dan audit | Usulan 180 hari untuk metadata, tanpa teks kesehatan atau keuangan |
| Backup | Terenkripsi di luar situs, usulan 7 salinan harian, akses dibatasi, penghapusan tercermin setelah kedaluwarsa |

Ini adalah default rekayasa untuk pilot sintetis, bukan penetapan retensi menurut undang-undang. Job penghapusan mencabut sesi, menghapus data dan objek privat sesuai kebijakan, menganonimkan metadata transaksi yang dipertahankan secara sah, dan mencatat status tanpa menyimpan isi sensitif.

## 9. Integrasi, scheduler, dan performa

| Eksternal | Penggunaan | Penanganan kegagalan |
|---|---|---|
| Supabase Auth | Auth dan JWT | Refresh sekali, kedaluwarsa mengarah ke login, Jeda publik tidak terpengaruh |
| Supabase PostgreSQL | Transaksi Prisma | 503 dengan request ID, retry hanya untuk operasi aman dan idempotent |
| Supabase Storage | File privat | Retry upload, signed key kedaluwarsa, pembersihan file yatim |
| DEPA dan Caddy | Web (Next.js standalone), API, dan WSS (D-027) | Restart container, pulihkan digest GHCR sebelumnya (`WEB_IMAGE` / `API_IMAGE`) |
| Rujukan resmi | Tautan eksternal | Verifikasi berkala, tanpa ketersediaan karangan |
| AduanKonten dan CekRekening | Pelaporan eksternal | Serah terima manual user atau admin, tanpa asumsi API |

Scheduler:

- Satu instance Nest di MVP. Scheduler memakai `@nestjs/schedule` atau cron eksplisit.
- Job: kedaluwarsakan hold booking yang pending (tiap menit, usulan hold 15 menit, kebijakan konfirmasi mungkin butuh lebih lama), tandai assignment yang tidak dikirim dan sudah kedaluwarsa (tiap jam), retry outbox (tiap menit), bersihkan file yatim (harian), notifikasi opt-in (harian), backup (harian), verifikasi tautan (manual mingguan).
- Update bersifat idempotent dengan WHERE status dan waktu. Tidak ada notifikasi ganda (event key). Hanya satu instance, atau pakai advisory lock bila multi-replika.
- Jangan menghapus pekerjaan yang sudah dikirim secara otomatis. Jangan menjanjikan respons profesional 24 jam.

Performa:

- Cache hanya artikel dan template publik. Respons privat no-store.
- Paginasi cursor, DTO proyeksi terbatas, hindari N+1, filter beralaskan indeks, koneksi Prisma pooled.
- Target beban awal: 20 VU dengan alur campuran realistis (publik, check-in, daftar pekerjaan, 10 socket chat bersamaan), p95 baca di bawah 500 ms, mutasi di bawah 1 detik, galat di bawah 1%. Laporan benchmark yang sebenarnya mencatat kondisi dan bottleneck, bukan janji.
- DEPA (diperbarui D-027): 2 vCPU, RAM 4 GB, disk 30 GB, menjalankan container `@pulih/web` (Next.js standalone), `@pulih/api` (NestJS + Socket.IO), dan Caddy. PostgreSQL serta Storage tetap di Supabase.
- Build image web dan API dilakukan di GitHub Actions Linux (GHCR), bukan di VPS. Tidak ada DB atau Redis lokal di VPS.
- Pantau RSS, CPU, dan disk. Upgrade bila tekanan memori berkelanjutan. Latensi jaringan ke region Supabase harus diukur.
- Batas resource dipasang konservatif setelah profiling, dengan restart policy dan rotasi log.

## 10. Deployment, monitoring, dan pemulihan

Setup server:

- Satria sebagai PIC: Ubuntu LTS di DEPA, SSH key, user deploy non-root, SSH dibatasi, firewall hanya 80 dan 443, port internal 3000 (web) dan 3001 (API) tidak publik, Docker dan Compose, reverse proxy Caddy, Cloudflare DNS.
- Farros mereview migrasi auth dan DB serta secret. Iqbal memvalidasi build dan rilis `@pulih/web` beserta env `NEXT_PUBLIC_*`.
- Domain khusus belum ditetapkan. Pilih `<domain>` dan `api.<domain>`, verifikasi kepemilikan, dan arahkan record DNS A keduanya ke IPv4 VPS DEPA (D-027).
- HTTPS dan WSS wajib. Swagger tidak diekspos di produksi kecuali dengan akses terbatas. Health publik tidak memuat info sensitif.
- Kuota gratis Supabase (termasuk pause) dan masa aktif VPS DEPA harus diverifikasi sebelum submission dan sampai final. Siapkan anggaran dan kontak cadangan.

Alur rilis:

1. PR, lalu CI menjalankan lint, typecheck, tes, build, serta container smoke test web dan API.
2. Merge ke develop untuk staging, lalu UAT.
3. Tag atau merge ke main setelah persetujuan Farros.
4. Image GHCR immutable (`pulih-api` dan `pulih-web`) dengan commit SHA dan digest.
5. Migrasi dengan kredensial terpisah pada langkah terkendali (backup dulu).
6. Pull image `API_IMAGE` dan `WEB_IMAGE`, lalu compose up di VPS DEPA.
7. Smoke check untuk health API, halaman web publik, auth, check-in, dan chat (sintetis).
8. Catat digest rilis (`API_IMAGE` dan `WEB_IMAGE`) beserta bukti.

Aturan tambahan: jangan jalankan migrasi destruktif otomatis saat container start. Rollback API maupun web memakai digest image GHCR sebelumnya di `/opt/pulih/.env` lalu compose up (D-027). Rollback DB hanya jika aman, selain itu perbaiki ke depan. Uji rollback terdokumentasi sebelum final.

Monitoring:

- Health check HTTPS eksternal, log JSON yang disamarkan dengan requestId.
- Alarm untuk 5xx berulang, migrasi gagal, uptime, disk di atas 80%, RAM di atas 80% secara berkelanjutan, backup gagal, konektivitas DB, dan antrean moderasi menumpuk. Ambang awal bisa disesuaikan.
- Backup DB terenkripsi lewat dump atau ekspor yang didukung penyedia, disimpan di luar situs dengan akses terbatas. Uji restore ke DB sintetis yang terpisah.
- Backup storage untuk artefak yang relevan. Tidak ada backup yang bisa diunduh publik.
- Target pilot RPO 24 jam dan RTO 2 jam. Ini target, bukan SLA.
- Akses produksi least privilege. Dua anggota tim bisa melakukan pemulihan. Tidak ada password plaintext bersama.

## 11. Rencana tes dan keterlacakan

| Test ID | Kebutuhan | Skenario dan hasil yang diharapkan |
|---|---|---|
| T00 | F00, NFR-01 | A mengakses resource dan room socket milik B menghasilkan 403 atau 404. JWT palsu atau kedaluwarsa menghasilkan 401. User tidak bisa memberi role |
| T01 | F01 | Hanya artikel terbit muncul di daftar dan detail. Tolak publish tanpa sumber, peninjauan sendiri, dan panduan klinis tanpa tinjauan. Dua keputusan serentak menghasilkan satu transisi dan satu audit. Artikel diarsipkan hilang dari daftar/detail. Kalkulator 50 ribu kali 15 sama dengan 750 ribu, input salah ditolak |
| T02 | F02, F07, F14 | Tautan, kontak, dan post pending tersembunyi. Block saling menyaring. Role `ADMIN` tidak memberi akses ke keuangan privat pengguna lain. Suspend user berfungsi |
| T03 | F03 | Upsert paralel pada hari yang sama menghasilkan satu baris. Kasus NO, YES, SKIP, jeda hari, dan batas zona waktu. Milestone tidak ganda |
| T04 | F04 | 10 klaim paralel pada slot terakhir menghasilkan tepat satu sukses. Review usang 409. Bukti tidak valid tidak jadi paid. Sengketa mengunci status |
| T05 | F05 | Pembayaran utang atomik, hanya pokok yang mengurangi saldo. Impor ulang pembayaran yang sama hanya sekali. Nominal negatif dan defisit ditangani |
| T06 | F06 | Direktori bisa dibaca guest. Dua booking bersamaan hanya satu yang diterima. Hold kedaluwarsa atau pembatalan membebaskan slot yang valid. Booking baru ditolak saat verifikasi tidak aktif, bukti verifikasi hanya bisa dibaca verifikator yang ditugaskan |
| T07 | F07 | Thread circle hanya terlihat oleh user yang login, join idempotent, post circle tetap pending sampai disetujui, tidak ada DM atau pencarian akun lewat nomor telepon |
| T08 | F08 | Brute force token guest dibatasi. Target tidak bisa diklik dan tidak diambil. Bukti privat. Status eksternal tidak dikarang |
| T09 | F09 | Fixture skor yang disetujui, jaringan anonim tidak mengirim jawaban, fallback saat persetujuan tidak tersedia |
| T10 | F10 | Total cocok dengan sumber, tanpa data berarti tanpa inferensi, cache terpisah per user |
| T11 | F11 | Setiap pemicu, melewati langkah, dan API mati. Jeda publik. Rujukan krisis jelas |
| T12 | F12 | Kekambuhan tidak mencabut milestone atau upah. Kelayakan skill terverifikasi tidak bergantung streak |
| T13 | F13 | Pesan tersimpan sebelum event, riwayat saat reconnect, clientMessageId ganda, keanggotaan dicabut, status baca saja |
| T14 | NFR-02, NFR-06 | Signed URL kedaluwarsa, upload file tidak valid, tidak ada log sensitif, secret scan, tidak ada cache publik |
| T15 | NFR-04, NFR-05 | Uji beban dan keyboard mobile, tidak ada UI terpotong, tidak ada autoplay atau tekanan streak |
| T16 | NFR-07, NFR-08 | Latihan restore, rollback image sebelumnya, flag mematikan modul tidak aman yang bergantung pihak luar |

Jenis tes:

- Unit: StreakService, FinanceService, kelayakan, transisi status, aturan pemicu.
- Integrasi: PostgreSQL asli dengan constraint pada DB tes sementara, migrasi Prisma, auth mock atau fixture terverifikasi, socket tanpa otorisasi.
- E2E: guest ke Jeda, daftar ke check-in ke dashboard, klaim pekerjaan ke review ke pembayaran ke keuangan, review moderator ke feed, fallback rujukan.
- UAT oleh ketiga anggota memakai user sintetis dan akun role.

Laporkan lulus atau gagal beserta lingkungan tesnya, tanpa hasil karangan. Blocker keamanan atau kegagalan P0 harus diperbaiki sebelum rilis. Matikan fitur opsional bila perlu.

## 12. Tim, milestone, dan tanggung jawab

| Anggota | Tanggung jawab |
|---|---|
| Farros | Arsitektur domain, skema dan migrasi, kontrak, auth dan guard, pemulihan, Karya, keuangan, moderasi, tes backend, persetujuan keamanan rilis |
| Iqbal | Next.js dan komponen, implementasi UI, integrasi, tes frontend dan E2E. Membantu endpoint fitur berisiko rendah hanya atas kesepakatan |
| Satria | Riset UX, design system, wireframe, copy dan aksesibilitas, deployment, CI, GHCR, Caddy, domain, monitoring, backup, QA, dan demo |

Cara kerja:

- Bekerja paralel dari kontrak API tiruan.
- Sinkronisasi harian 10 menit.
- Pemilik dan dependensi di WBS adalah jadwal yang sah.
- Farros mereview keamanan dan migrasi. Satria memegang eksekusi deployment. Iqbal memvalidasi rilis web.
- Gerbang hardening P0 pada 15 Des, persetujuan rilis 16 Des, submission 18 Des, pemantauan sampai final 27 Jan.
- Semua 21 hari kalender dihitung.
- Milestone rinci, serah terima desain, dan upaya ada di bagian 16 dan WBS. Semuanya estimasi, bukan progres aktual.

## 13. Asumsi, keputusan, dan risiko

| Keputusan | Status dan pemilik |
|---|---|
| Nama dan domain Pulih | Nama kerja. Persetujuan tim dan pengecekan ketersediaan oleh Satria masih menunggu |
| Next.js, NestJS, Prisma, Supabase, Socket.IO, pnpm | Baseline yang disepakati dari diskusi. Pin versi persis setelah PoC |
| Pengembangan native, Docker untuk produksi | Baseline. WSL opsional, filesystem Windows native |
| Komunitas internal saja, tanpa DM | Baseline. Butuh kapasitas moderator |
| Progressive benefits dan level Karya | Baseline. Tidak ada uang tunai untuk abstinensi atau streak, upah berdasarkan kerja nyata |
| Instrumen dan template klinis | Menunggu reviewer dan izin penggunaan. Fallback tanpa skor |
| Booking profesional dan chat klinis | P1 bersyarat. Butuh penyedia dan kebijakan nyata |
| Tugas berdana | Menunggu mitra nyata, jika tidak ada maka demo atau pembelajaran yang eksplisit |
| VPS, domain, dan paket | Usulan DEPA 2 GB, Vercel dan Supabase gratis sesuai kelayakan, biaya tidak dijamin |
| Peluncuran untuk pengguna nyata | Tidak diizinkan oleh dokumen ini. Butuh tinjauan klinis, privasi, dan operasional terpisah |

## 14. Environment variable dan serah terima setup

| Variabel | Lingkup | Keterangan |
|---|---|---|
| NEXT_PUBLIC_API_URL | Web publik | Base API HTTPS. Dev: localhost:3001/api/v1 |
| NEXT_PUBLIC_SOCKET_URL | Web publik | Origin backend WSS atau HTTPS |
| NEXT_PUBLIC_SUPABASE_URL | Web publik | URL proyek |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Web publik | Hanya publishable atau anon key |
| SUPABASE_URL | API | URL proyek |
| SUPABASE_JWKS_URL, JWT_ISSUER, JWT_AUDIENCE | API | Konfigurasi signing proyek, tanpa nilai tebakan |
| SUPABASE_SERVICE_ROLE_KEY | Secret API bila perlu | Untuk operasi storage atau admin terbatas, tidak pernah ke client |
| DATABASE_URL | Secret API | Koneksi runtime pooled |
| DIRECT_URL | Secret migrasi | Koneksi direct atau session sesuai versi Prisma |
| APP_ENCRYPTION_KEY, KEY_VERSION | Secret API | Kunci aman yang dibuat sendiri, tidak pernah di repo |
| REPORT_HMAC_KEY | Secret API | Kunci terpisah untuk hash target |
| CORS_ORIGINS | API | Origin web yang diizinkan persis |
| NODE_ENV, PORT | API | production dan 3001 |
| DEMO_MODE | API | Penanda lingkungan kompetisi sintetis |
| API_IMAGE | VPS | Digest atau tag GHCR immutable `pulih-api` |
| WEB_IMAGE | VPS | Digest atau tag GHCR immutable `pulih-web` (D-027) |
| API_DOMAIN | Caddy | Domain backend terverifikasi (`api.<domain>`) |
| WEB_DOMAIN | Caddy | Domain frontend terverifikasi (`<domain>`, D-027) |

Baca SETUP.md untuk bootstrap, CI, dan runbook yang diusulkan. AGENTS.md mengatur perilaku implementasi. Semua ini hanya dokumentasi. Membuat dokumen ini tidak berarti repositori atau infrastruktur cloud sudah disiapkan.

## 15. Referensi

- PRD Pulih v1.2, ID F00 sampai F14 dan NFR-01 sampai NFR-10.
- Next.js App Router: https://nextjs.org/docs/app
- NestJS: https://docs.nestjs.com/modules, https://docs.nestjs.com/websockets/gateways, https://docs.nestjs.com/openapi/introduction
- Prisma transactions: https://www.prisma.io/docs/orm/prisma-client/queries/transactions
- Supabase dengan Prisma, Auth SSR, dan Storage: https://supabase.com/docs/guides/database/prisma, https://supabase.com/docs/guides/auth/server-side, https://supabase.com/docs/guides/storage
- Socket.IO delivery guarantees: https://socket.io/docs/v4/delivery-guarantees/
- OWASP WebSocket Security: https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html
- pnpm Workspaces: https://pnpm.io/workspaces
- Docker Compose: https://docs.docker.com/compose/ dan Caddy: https://caddyserver.com/docs/
- Vercel monorepos: https://vercel.com/docs/monorepos
- Sumber klinis dan hukum: PRD R1 sampai R13. Tidak ada klaim efektivitas medis atau sertifikasi kepatuhan.

## 16. Rekayasa UI dan serah terima desain

Bagian ini menerjemahkan PRD bagian 10 menjadi kontrak implementasi frontend. Arah visual dan token belum ditetapkan dan menjadi hasil riset Satria (WBS 1.2 dan 1.4). Satria memegang desain dan deployment, Iqbal mengimplementasikan UI dan integrasi, Farros memegang kontrak API, keamanan, dan persetujuan rilis. Halaman tidak dianggap selesai hanya karena tampilan happy path sudah ada.

### 16.1 Kontrak design system

Palet warna, font, skala ukuran teks, spasi, dan radius belum ditetapkan. Bagian ini hanya memuat aturan yang berlaku apa pun hasil risetnya.

- Tema terang diprioritaskan. Token semantik dipetakan ke tema Tailwind dan shadcn di CSS global.
- Developer tidak boleh menulis nilai warna langsung di halaman. Token final berasal dari Figma dan tidak diganti sepihak oleh developer.
- Setelah Satria menetapkan nilainya dan tim menyetujui, nilai itu dicatat di `docs/design/tokens.md` dan bagian ini dilengkapi.
- Font dimuat lewat `next/font` atau berkas lokal sesuai lisensi. Angka rupiah memakai tabular numerals.
- Grid 12, 8, dan 4 kolom. Frame desain 360, 390, 768, dan 1440 px.
- Komponen: Button, Link, Input, Textarea, RadioGroup, Checkbox, Select, Dialog dan AlertDialog, Tabs, Card, Badge, Skeleton, Alert, Pagination, DataTable, Chart, Sidebar, MobileNav, Toast, HelpCTA, EmptyState, ErrorState, StatusTimeline.
- Varian: default, hover, focus, active, disabled, loading, error. Label dan ikon melengkapi warna, bukan digantikan warna.
- Tidak ada autoplay atau confetti, infinite scroll, motif perjudian, notifikasi yang menekan, atau keadaan hukuman saat kekambuhan.
- CTA Jeda selalu tersedia di shell publik dan aplikasi, dengan fallback statis yang aman.
- Kontrak aset: `apps/web/public/brand/logo.svg`, `logo-mono.svg`, `logo-dark.svg`, `favicon.svg`, PNG ikon 32, 192, 512, OG 1200 x 630, dan ilustrasi di `apps/web/public/illustrations/`. Pakai SVG, WebP, atau PNG orisinal yang dioptimalkan, tanpa menyalin karya berhak cipta. `docs/design/ASSETS.md` mencatat sumber, lisensi, dan pemilik. `docs/design/tokens.md` mencatat nilai yang disetujui, perubahan, dan reviewer.
- Lucide sebagai baseline ikon, ukuran 16, 20, 24 px, dengan label aksesibel.

### 16.2 Matriks implementasi layar dan komponen

Setiap paket Figma ditautkan ke ID WBS atau FR, status review, dan fixture API atau skema response. Contoh keadaan disertakan di fixture story atau tes komponen. Mock fixture tidak boleh memuat data klinis atau keuangan kecuali sepenuhnya sintetis. Route group dan policy backend di bagian 3 dan 6 adalah acuan utama. Matriks ini menambahkan kriteria penerimaan desain.

| WBS desain | Deliverable frontend | Kontrak data dan keadaan |
|---|---|---|
| 1.3 dan 1.4 | Shell `(public)`, `(auth)`, `(user)`, `(partner)`, `(professional)`, `(admin)`, UI kit | Navigasi aksesibel, pergantian role bila berwenang, responsif, fokus, tanpa data user di cache publik |
| 2.11.1 dan 2.11.2 | Landing, daftar dan detail artikel, pencarian, kalkulator, bantuan, login, registrasi, reset, consent, profil | Baca publik, tanpa hasil, bantuan offline, validasi field, sesi kedaluwarsa, pengaturan milik user |
| 2.11.3 dan 2.11.4 | Wizard skrining dan alur pemicu serta tindakan Jeda | Keadaan anonim hanya lokal, versi instrumen yang disetujui atau tanpa skor, Jeda tanpa login dan fallback tidak bergantung API |
| 2.11.5 dan 2.11.6 | Nyala, kalender, dashboard pemulihan | Satu tanggal per user, beda antara tidak diketahui, tidak berjudi, dan berjudi yang dilaporkan, opt-out, tindakan berikutnya, chart dengan tabel atau label aksesibel |
| 3.5.1 dan 3.5.2 | Feed, thread, composer, moderasi, admin | Approved, pending, rejected, block dan lapor, aksi per role, alasan moderasi, kill switch |
| 3.5.3 sampai 3.5.5 | Daftar, detail, dan klaim Karya, workspace pekerja dan partner | 409 kuota, sandbox, transisi status eksplisit, submission privat, approved berbeda dari menunggu bayar dan paid terkonfirmasi, sengketa |
| 3.5.6 dan 3.5.7 | Ledger keuangan, utang, tujuan, impor pendapatan | IDR bilangan bulat, hanya pemilik, aktual berbeda dari estimasi, defisit, kosong, consent dan idempotensi impor |
| 5.13 (P1) | Level dan payday, chat privat, booking, circle, laporan | Feature flag, kelayakan berdasarkan skill, tanpa transfer, room dengan cakupan, slot terverifikasi, fallback rujukan, status resmi saja |

### 16.3 Alur Figma ke kode dan penerimaan

Satria menyiapkan halaman Figma: `00 Cover dan Changelog`, `01 Riset`, `02 Foundations`, `03 Components`, `04 Public dan Auth`, `05 Recovery`, `06 Community dan Admin`, `07 Karya`, `08 Keuangan`, `09 P1`, `10 QA dan Handoff`.

Nama frame mengikuti pola `F04 / Worker workspace / Mobile / Revision requested`. Anotasi mencakup field API, keadaan kosong, transisi CTA, spasi, tipografi, urutan keyboard, pesan galat, dan aset ekspor.

Pembagian review:

- Iqbal mengecek kelayakan komponen dan mengakui serah terima desain.
- Farros mengecek ketersediaan data, role, batasan klinis dan privasi, serta transisi status.
- Frontend memakai payload tiruan bertipe dari kontrak Swagger selama backend belum siap.
- Serah terima parsial diizinkan. Integrasi final butuh dependensi induk yang relevan sudah selesai.

Tenggat serah terima desain:

| Paket | Tenggat |
|---|---|
| Shell dan token | 1 sampai 2 Des |
| Publik dan auth | 2 Des |
| Skrining dan Jeda | 3 Des |
| Nyala dan dashboard | 4 Des |
| Sosial dan admin | 4 sampai 5 Des |
| Karya dan keuangan | 5 sampai 6 Des |
| Paket layar P1 | 10 sampai 12 Des, hanya jika kapasitas dan gerbang memungkinkan |

Penerimaan:

- QA membandingkan mobile 360, tablet 768, dan desktop 1440 dengan frame yang disetujui.
- Perbaiki cacat aksesibilitas, kepemilikan, atau keselamatan P0 dan P1 sebelum rilis.
- Periksa ulang URL aset yang ditandatangani dan privasi pada tangkapan layar.
- Tes unit dan komponen untuk format uang, label, dan galat form. Playwright untuk alur publik ke Jeda, check-in, Karya ke keuangan, moderasi, dan kegagalan permission.
- Tidak ada tangkapan layar mentah dari data sensitif.

### 16.4 Tautan benchmark visual

- Judi Pasti Rugi, https://judipastirugi.com/, untuk navigasi edukasi, bantuan, upskilling, dan pelaporan. Kontennya tidak disalin.
- Headspace, https://www.headspace.com/, untuk pengorganisasian konten wellbeing dan inspirasi nada.
- GOV.UK Question Pages, https://design-system.service.gov.uk/patterns/question-pages/, untuk pertanyaan fokus, label terlihat, dan petunjuk.
- shadcn/ui dashboard, https://ui.shadcn.com/examples/dashboard, untuk pola komponen, sidebar, tabel data, dan chart. Bukan templat seluruh situs.
- Linear UI redesign, https://linear.app/now/how-we-redesigned-the-linear-ui, untuk hierarki workspace dan tampilan status yang bersahaja.
- YNAB, https://www.ynab.com/guide/foundations-the-ynab-method, untuk perencanaan per kategori dan tujuan, bukan penautan rekening.

Tangkapan layar atau tautan referensi dianotasi di moodboard: pola yang diambil, elemen yang sengaja dihindari, serta lisensi dan sumber. Tidak ada merek pihak ketiga dan tidak ada penyalinan tata letak utuh. PRD bagian 10 memuat wireframe konseptual landing, dashboard, dan Karya beserta aset rinci.

### 16.5 Gerbang milestone dan kepemilikan

| Gate | Tanggal | Farros | Iqbal | Satria | Bukti |
|---|---|---|---|---|---|
| M1 Fondasi | 4 Des | Skema, auth, kontrak | Shell dan auth | Identitas, token, pustaka, staging dan CI | Health, auth, Figma yang disetujui, pipeline |
| M2 Pemulihan dan sosial | 9 Des | Pemulihan, edukasi, skrining, moderasi | Publik, pemulihan, sosial | Hi-fi, copy, fallback | Jeda guest, check-in dan dashboard, tes moderasi |
| M3 Ekonomi | 13 Des | Pekerjaan, pembayaran, keuangan, impor atomik | UI Karya dan keuangan | Hi-fi, QA, gerbang partner | Alur dua role di sandbox, tes keuangan |
| M4 Hardening | 15 Des | Keamanan, konkurensi, beban | E2E dan perbaikan | UAT, aksesibilitas, restore | Tes kritis hijau, gerbang P1 |
| M5 Rilis | 18 Des | Persetujuan migrasi, submit | Smoke produksi | Deploy, demo, runbook | URL publik, repo, video, tanda terima sebelum 23.59 WIB |
