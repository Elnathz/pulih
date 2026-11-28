# LEPAS | Technical Design Document

**Tim:** Tiga Mahasiswa Melawan Bandar  
**Versi:** 1.1 | Draft revisi desain dan milestone, 28 November 2026  
**Acuan:** PRD v1.1; WBS TECHCOMFEST 2027; keputusan tim terkait stack dan deployment  
**Pemilik teknis:** Farros (Project Lead & Backend Engineer)  
**Review:** Iqbal (Frontend Engineer), Satria (UI/UX Designer & DevOps)

## 1. Pendahuluan

Dokumen ini menerjemahkan PRD menjadi desain implementasi. ID F00–F14 dan FR pada PRD merupakan sumber keterlacakan requirement. Desain mengikuti pola dua referensi TDD yang diberikan (CryptoForge v1.3 dan Private E-Commerce Phase 1): arsitektur, peran, database, desain modul, kontrak API, status, integrasi, failure handling, deployment, pengujian dan keputusan terbuka. Tidak menggunakan kode, data, kontrak atau konfigurasi bisnis proyek referensi.

### 1.1 Baseline scope

P0: auth/consent, edukasi, skrining anonim/personal bersyarat, Jeda, check-in/streak, dashboard, Karya pilot (tanpa wallet), transaksi/utang/tujuan, direktori bantuan, feed text-only dan moderasi. P1: booking terverifikasi, chat terkait assignment/appointment, circle berbasis thread, laporan judol, payday, progressive benefits dan kuis. P2: sponsor, mentoring, layanan klinis dan ekspansi. Tidak ada WhatsApp group, DM bebas, AI psikolog, integrasi pembayaran, scraper, blocker perangkat atau hadiah acak. Fitur P1 dikendalikan flag dan P0 harus lulus terlebih dahulu.

### 1.2 Istilah

| Istilah | Arti |
|---|---|
| Assignment | Satu pekerjaan Karya yang diambil satu pekerja |
| Abstinence | Status tidak berjudi yang dilaporkan sendiri, bukan hasil verifikasi klinis |
| Idempotensi | Retry request tidak membuat efek bisnis tambahan |
| RBAC | Izin berdasarkan role, ditambah ownership/resource policy |
| RLS | Row Level Security PostgreSQL; batas akses baris, bukan pengganti policy backend |
| Outbox | Event/notifikasi yang dicatat bersama transaksi lalu diterbitkan setelah commit |
| Sandbox | Lingkungan demo dengan data fiktif dan tanpa pembayaran nyata |
| Feature flag | Sakelar server yang menentukan fitur tersedia/ditutup |

## 2. Arsitektur sistem

### 2.1 Tech stack dan keputusan

| Layer | Teknologi | Alasan |
|---|---|---|
| Runtime | Node.js LTS yang kompatibel, pnpm versi dipin | Samakan lokal, CI dan server; versi persis setelah PoC |
| Frontend | Next.js App Router + React + TypeScript | Dashboard dan shared UI interaktif; public pages SSR/static |
| UI | Tailwind CSS, shadcn/ui, Lucide, Recharts | Design system konsisten, data viz |
| Forms/state | React Hook Form + Zod; TanStack Query untuk server state | Validasi UX dan cache privat; Zustand hanya jika terbukti perlu |
| Backend | NestJS modular monolith, REST `/api/v1` | Domain services, guard, DTO, transaksi, OpenAPI |
| Data | Supabase PostgreSQL + Prisma | Database managed, migration dan transaksi eksplisit |
| Auth | Supabase Auth email/password | JWT diverifikasi NestJS, role dari DB |
| Storage | Supabase Storage private buckets | Signed URL dan pembatasan akses |
| Realtime | Socket.IO Gateway di NestJS | Room per conversation; HTTP source of truth |
| Testing | Jest/Supertest, Vitest, Playwright, k6/Artillery | Unit, integration, E2E, load |
| Repo | GitHub monorepo, pnpm workspaces | Satu source of truth; tidak perlu Nx/Turborepo |
| Delivery | Vercel (web), DEPA VPS (api), GHCR, GitHub Actions, Caddy, Cloudflare DNS | Native-first dev, Docker production |

Tidak memakai Supabase Realtime sekaligus Socket.IO untuk chat. Supabase Auth/Storage tetap dipakai; DB business tables hanya melalui NestJS. Tidak ada Redis/BullMQ pada MVP; tambahkan jika pengukuran membuktikan kebutuhan. Vercel plan harus sesuai ketentuan kolaborasi dan nonkomersial; konfigurasi final diverifikasi sebelum demo.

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

Browser tidak mengakses business tables langsung. Supabase Auth memberikan access token; NestJS memverifikasi token dan mengambil role/active state dari database. Upload/download private melalui backend-issued signed URL setelah authorization; bukan public bucket. Next.js server component boleh fetch API dengan kredensial user, tanpa cache publik. Halaman publik tidak membutuhkan token. WSS koneksi langsung ke backend; jangan proxy socket melalui serverless web route.

### 2.3 Prinsip desain

- Backend sebagai source of truth untuk uang, status, eligibility, permission dan agregat. Client hanya UX validation; jangan menerima owner/role/price dari client sebagai otoritatif.
- Controller → DTO/Guard → Service/Policy → Prisma repository/transaction. Dependensi domain satu arah; cross-module melalui service contracts dan event pascacommit. Avoid circular imports.
- Data privat default deny, least privilege, explicit response DTO. Audit metadata tanpa payload sensitif. Tidak ada query lintas user untuk admin kecuali fungsi operasional yang benar-benar diperlukan.
- Semua waktu absolut `timestamptz` UTC; tanggal check-in adalah `date` lokal. Uang IDR `bigint`/decimal exact; JSON string untuk nilai besar. No float. Store currency IDR.
- Retry idempotent, state machine eksplisit, server-side locking/unique constraints. No broadcast sebelum commit.
- Schema migration versioned; forward-compatible dan rollback aplikasi tidak otomatis rollback DB.

### 2.4 Struktur monorepo

```text
lepas/
  apps/
    web/src/app/(public|auth|user|partner|professional|admin)/
    web/src/features/{recovery,karya,finance,community,consultation,...}/
    web/src/{components,lib,hooks}/
    api/src/modules/{auth,users,education,screening,recovery,intervention,
      karya,finance,community,moderation,consultation,messaging,reporting,
      notifications,audit,health}/
    api/src/common/{guards,policies,filters,pipes,interceptors}/
    api/prisma/{schema.prisma,migrations,seed.ts}
  packages/contracts/     # DTO types/generated OpenAPI client; no server secrets
  infra/caddy/Caddyfile
  .github/workflows/{ci,release-api}.yml
  docs/{PRD,TDD,SETUP}.md
  AGENTS.md
  compose.prod.yml
  compose.dev.yml         # optional integration test, not daily workflow
  pnpm-workspace.yaml
  pnpm-lock.yaml
  package.json
```

### 2.5 Lingkungan

| Env | Web / API | Data & auth | Purpose |
|---|---|---|---|
| Local | Native Windows or WSL Linux FS, ports 3000/3001 | Supabase development | Hot reload, synthetic seeds |
| CI | Linux runner, ephemeral test PostgreSQL | Test fixture JWT/mock Auth; integration env isolated | lint, test, build |
| Staging | Vercel preview + separate backend or local demo tunnel only if approved | Dev Supabase, synthetic | UAT, demo dry-run |
| Competition production | Vercel + DEPA Docker | Separate Supabase competition project | Public demo, synthetic/consented test accounts only |

Do not run seed/migrate reset on production. No public demo real health data. Backend bind `0.0.0.0:3001` inside container; only Caddy publicly exposes 80/443. Frontend native `pnpm dev`; Docker not required during daily dev. Pin Node and pnpm; Linux CI catches path/case problems.

## 3. Peran, permission dan autentikasi

### 3.1 Role matrix

| Resource/action | Guest | User | Partner | Professional | Moderator | Admin |
|---|---|---|---|---|---|---|
| Public education/Jeda/anonymous screen | R | R | R | R | R | R |
| Own screening/check-in/finance | No | Own CRUD | No | No* | No | No |
| Community posts | No write | Own write/read approved | User role only | User role only | Review | Manage policy |
| Karya listings | Public limited | R/claim | Own job CRUD | No | Report queue only | Verify jobs |
| Submission/payment | No | Own submit/confirm/dispute | Own job review/pay proof | No | No | Dispute metadata/assigned reviewer |
| Appointment | No | Own request/read | No | Own slots/appointments | No | Verification/metadata |
| Job conversation | No | Member | Member | No | Reported excerpt only | Case-specific only |
| Consultation coordination | No | Member | No | Member | No | No blanket access |
| Gambling report | Submit limited | Own | No | No | Review | Manage official status |
| Admin config/role/audit | No | No | No | No | Scoped | Authorized |

* Professional may view a specific user-provided summary only through explicit appointment-scoped consent, not unrestricted records. Operational roles may also have a separate USER role. Role grants are audited, server-controlled and revoked immediately; a suspended account loses write access. For public feed users log in; guest sees educational content only. Never rely solely on frontend guards or Supabase JWT user_metadata roles.

### 3.2 Auth sequence

1. Supabase Auth login/register and email verification. Next.js handles session through official SSR cookie integration; token forwarded as Bearer to NestJS over HTTPS. Browser token exposed only to intended client; avoid storing raw token in localStorage manually. Web uses auth client session and refresh with official SDK; logout disconnects socket and clears query cache.
2. NestJS JWT guard validates signature via Supabase JWKS (or validated Auth SDK fallback for project signing configuration), issuer, expiry, audience, subject; resolves `profiles.auth_user_id`. Do not trust unverified decode. No service role key in browser.
3. Bootstrap profile idempotently using authenticated subject; require email verification for write operations, adult consent and active status. Role guard + resource policy at every endpoint and websocket join/send.
4. Exact CORS allowlist for frontend origins, no wildcard credentials; dev localhost explicit. If using cookies for mutation API instead of Bearer, require CSRF protection and SameSite settings. Do not mix both silently.
5. Private API `Cache-Control: no-store`; Next.js server fetch `cache: no-store`, query cache cleared on logout. Errors generic, no user existence leak on auth recovery.

### 3.3 Audit and consent

Audit role grant, moderation, job approval, assignment state, payment confirmation, official reporting and consent change. Fields: actor, action, entity type/id, old/new status (non-sensitive metadata), timestamp, requestId. Do not log JWT, journal, message text, answers, debt or evidence URL. Consent per purpose/version: terms, privacy, optional screening save, optional intervention history, partner summary, notifications. Withdrawal stops future access/sharing; deletion workflow must assess required legitimate retention. No arbitrary access to private data by operator.

## 4. Database schema (logical implementation baseline)

### 4.1 Conventions and ERD

Every business table uses UUID primary key `id` unless composite PK explicitly specified, timestamps `created_at`/`updated_at` as appropriate; FK indexed when queried. `auth.users` managed by Supabase, link via unique `profiles.auth_user_id`. Nullable field marked `?`; otherwise NOT NULL unless stated. Status values enforced by PostgreSQL enum or CHECK; migration source in Prisma + raw SQL where needed. Use `onDelete: Restrict` for financial/operational evidence; privacy deletion is explicit workflow, not broad cascade. Child disposable content may cascade after authorization and retention review. Money fields nonnegative `bigint` IDR, serialize as string. UUID `idempotency_key` per actor/action for mutating critical operations; transaction key uniqueness.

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

### 4.2 Account and system

| Table | Columns (besides id/timestamps) | Constraints / indexes |
|---|---|---|
| profiles | auth_user_id uuid; username varchar(32); timezone varchar(64); adult_confirmed_at timestamp?; status enum ACTIVE/SUSPENDED/DELETION_PENDING; locale varchar(8) | UQ auth_user_id; UQ lower(username); no public email |
| roles | code varchar(32); label varchar(80) | UQ code |
| user_roles | user_id uuid FK profiles; role_id uuid FK roles; granted_by uuid? | PK user_id+role_id |
| consents | user_id FK; purpose varchar; version varchar; granted_at timestamp; revoked_at timestamp? | index user_id,purpose,granted_at |
| audit_logs | actor_id FK?; action varchar; entity_type varchar; entity_id uuid?; request_id uuid; metadata jsonb; occurred_at timestamp | append-only app role; index entity/type/time |
| feature_flags | key varchar; enabled bool; environment varchar; config jsonb | UQ key+environment; audit updates |
| idempotency_keys | user_id FK; operation varchar; key uuid; request_hash varchar; resource_id uuid?; result_status int; expires_at timestamp | UQ user+operation+key; do not store sensitive response |
| notifications | recipient_id FK; type varchar; entity_id uuid?; read_at timestamp?; created_at | index recipient_id,created_at; neutral text |
| outbox_events | event_type varchar; entity_id uuid; recipient_id uuid?; payload jsonb minimal; published_at timestamp?; attempts int; next_attempt_at timestamp | index published_at,next_attempt_at; no confidential body |

### 4.3 Education, screening and recovery

| Table | Columns | Constraints / indexes |
|---|---|---|
| article_categories | slug varchar; name varchar | UQ slug |
| articles | category_id FK; slug varchar; title varchar; body text; source_urls jsonb; author_id FK; reviewer_id FK?; reviewed_at timestamp?; status enum; published_at timestamp? | UQ slug; idx status,published_at; sanitized markdown |
| article_bookmarks | user_id FK; article_id FK | PK user_id+article_id |
| screening_instruments | code varchar; version varchar; locale varchar; schema jsonb; scoring_config jsonb; approved_at timestamp?; source_url text; status enum | UQ code,version,locale; immutable once published |
| screening_attempts | user_id FK; instrument_id FK; score_ciphertext text?; interpretation_code text?; completed_at timestamp; consent_id FK | only opt-in personal; idx user_id,completed_at; guest no row |
| recovery_profiles | user_id FK; reasons_ciphertext text?; triggers jsonb; preferred_actions jsonb; started_on date?; hide_streak bool | UQ user_id; private |
| recovery_plans | user_id FK; version int; plan_json jsonb (encrypt sensitive); status ACTIVE/ARCHIVED; accepted_at timestamp | UQ user_id,version; partial UQ active plan |
| daily_checkins | user_id FK; local_date date; timezone_at_entry varchar; gambling_status enum NO/YES/SKIP; urge_level smallint?; triggers jsonb?; note_ciphertext text?; revision int | UQ user_id,local_date; check urge 0–10; idx user_id,local_date desc |
| milestones | code varchar; threshold int; basis enum CHECKIN_COUNT; label varchar; enabled bool | UQ code; positive threshold |
| user_milestones | user_id FK; milestone_id FK; unlocked_at timestamp | PK user_id,milestone_id; never revoke due to lapse |
| intervention_templates | trigger_code varchar; version int; steps_json jsonb; reviewed_at timestamp?; source_url text; status enum | UQ trigger_code,version; approved only |
| intervention_sessions | user_id FK; template_id FK; trigger_code varchar; before_level smallint?; after_level smallint?; chosen_actions jsonb; consent_id FK; completed_at timestamp? | optional, owner-only; 0–10 checks |

Raw screening answers not stored in MVP. Anonymous score computed locally using approved immutable public instrument config, no request on answer/submit. Personal endpoint accepts approved version and answers transiently, computes score server-side, persists only approved minimal result; no raw answers in logs. If not approved, no clinical score generated. Recovery profile trigger labels are sensitive even without free text; encrypt/minimize and authorize.

### 4.4 Community and moderation

| Table | Columns | Constraints / indexes |
|---|---|---|
| circles | slug varchar; title varchar; description text; active bool | UQ slug; P1 |
| circle_members | circle_id FK; user_id FK; joined_at timestamp | PK circle_id,user_id |
| posts | author_id FK; circle_id FK?; category enum; body text; status enum PENDING/APPROVED/REJECTED/REMOVED; edited_at timestamp? | idx status,created_at,id; length <=1000 |
| comments | post_id FK; author_id FK; parent_id FK?; body text; status enum; edited_at timestamp? | idx post_id,status,created_at; length <=500; one reply level MVP |
| reactions | user_id FK; post_id FK; kind enum SUPPORT | PK user_id,post_id |
| bookmarks | user_id FK; post_id FK | PK user_id,post_id |
| user_blocks | blocker_id FK; blocked_id FK; created_at | PK pair; CHECK different IDs |
| content_reports | reporter_id FK; post_id FK?; comment_id FK?; message_id FK?; reason_code; note_ciphertext?; status enum | exactly one target; idx status,created_at |
| moderation_actions | moderator_id FK; report_id FK?; target_type; target_id uuid; decision enum; reason_code; created_at | idx target_type,target_id; audit |
| sanctions | user_id FK; action enum WARN/SUSPEND; reason_code; starts_at; ends_at?; revoked_at? | idx user_id,ends_at |

Text-only feed; all new post/comment pending manual approval for competition. No clickable external links, images, public phone or user search by phone. Pseudonym is not a guarantee of anonymity; moderation notices and support channels explain limits.

### 4.5 Karya

| Table | Columns | Constraints / indexes |
|---|---|---|
| partners | owner_id FK profiles; display_name; status PENDING/VERIFIED/SUSPENDED; verified_by FK?; verified_at? | index owner_id,status |
| skills | code varchar; name varchar | UQ code |
| user_skills | user_id FK; skill_id FK; level smallint; verified_at?; verifier_id FK? | PK user_id,skill_id; level 1–4 |
| jobs | partner_id FK; title; description; instructions; deliverable_type; acceptance_criteria; reward_idr bigint; quota int; claimed_count int default 0; deadline_at timestamp; revision_limit int; funding_status enum; status DRAFT/REVIEW/OPEN/CLOSED/CANCELLED; demo_only bool | check reward>=0, quota>0, 0<=claimed<=quota; idx status,deadline_at |
| job_skill_requirements | job_id FK; skill_id FK; min_level int | PK job_id,skill_id |
| job_assignments | job_id FK; worker_id FK; status enum; reward_snapshot bigint; deadline_snapshot timestamp; criteria_snapshot text; revision_limit_snapshot int; revisions_used int; assigned_at timestamp; expires_at timestamp? | UQ job_id,worker_id; idx worker_id,status; no re-claim MVP |
| job_submissions | assignment_id FK; version int; text_body text?; submitted_at timestamp | UQ assignment_id,version; append-only |
| job_submission_files | submission_id FK; object_key text; mime varchar; size_bytes bigint | UQ object_key; private |
| job_reviews | submission_id FK; reviewer_id FK; decision APPROVE/REVISE/REJECT; reason text?; created_at | UQ submission_id; reason required if revise/reject |
| job_payments | assignment_id FK; amount_idr bigint; status AWAITING/PROOF_SUBMITTED/CONFIRMED/DISPUTED; proof_object_key text?; paid_claimed_at?; confirmed_at?; payer_id FK?; receiver_id FK | UQ assignment_id; amount snapshot check in service |
| job_disputes | assignment_id FK; opened_by FK; reason text; status OPEN/RESOLVED; resolution text?; resolved_by FK? | partial UQ assignment_id WHERE status='OPEN' |
| job_status_events | assignment_id FK; actor_id FK?; from_status; to_status; reason_code; created_at | append-only; idx assignment_id,created_at |

Job claim counts lifetime allocated seats (cancelled/expired do not automatically release quota in MVP); re-opening slots requires moderator-approved new job or explicit audited future policy, prevents double claims. Availability derived from status and deadline as well as `claimed_count`. Funding is partner/admin confirmation, not escrow or guarantee. Separate SANDBOX funding and payments from live; never show synthetic balances as real.

### 4.6 Finance

| Table | Columns | Constraints / indexes |
|---|---|---|
| transaction_categories | user_id FK?; code; label; direction INCOME/EXPENSE | UQ system code or user/code; seeded categories |
| transactions | user_id FK; category_id FK; direction; amount_idr bigint; occurred_on date; note_ciphertext text?; source_type MANUAL/KARYA/DEBT; source_id uuid?; voided_at timestamp?; replacement_of uuid? | amount>0; partial UQ user_id,source_type,source_id when nonnull; idx user_id,occurred_on |
| debts | user_id FK; creditor_alias_ciphertext; initial_amount_idr bigint; outstanding_idr bigint; interest_bps int?; fees_idr bigint?; due_on date?; status ACTIVE/PAID | checks amounts >=0; no real credential/account number |
| debt_payments | debt_id FK; transaction_id FK; principal_idr bigint; interest_idr bigint; fee_idr bigint; paid_on date | UQ transaction_id; amounts >=0; debt payment/txn atomic |
| financial_goals | user_id FK; name varchar; target_idr bigint; status ACTIVE/ARCHIVED | target>0 |
| goal_allocations | goal_id FK; user_id FK; amount_idr bigint; allocated_on date; voided_at? | amount>0; idx goal_id,date; not bank balance |
| payday_plans | user_id FK; period date; income_idr bigint; status DRAFT/ACTIVE/COMPLETE | UQ user_id,period; P1 |
| payday_items | plan_id FK; category varchar; amount_idr bigint; confirmed_at? | amount>=0; P1 |

No double subtract: debt payment creates exactly one EXPENSE transaction; outstanding only reduced by principal, not interest/fee. Corrections through transactional reversal and recalculation; confirmed Karya import is optional and unique. No financial account balance claims based on missing data. Goal allocation distinct from transaction unless explicitly linked, not automatically counted as expense.

### 4.7 Professional support and messaging (P1)

| Table | Columns | Constraints / indexes |
|---|---|---|
| professionals | user_id FK; display_name; category enum; credential_status; specialties jsonb; active bool; verified_at? | UQ user_id; verification private |
| professional_verifications | professional_id FK; document_key text; reviewer_id FK?; status; checked_at? | private; no public credential scans |
| availability_slots | professional_id FK; starts_at timestamp; ends_at timestamp; status OPEN/HELD/BOOKED/CLOSED | check starts<ends; index professional,start; exclusion overlapping slots if feasible |
| appointments | slot_id FK; user_id FK; status REQUESTED/CONFIRMED/COMPLETED/REJECTED/CANCELLED/NO_SHOW; requested_at; expires_at?; session_link_ciphertext?; supersedes_id FK? | partial UQ slot_id WHERE status IN ('REQUESTED','CONFIRMED'); idx user_id,status |
| appointment_consents | appointment_id FK; user_id FK; purpose; granted_at; revoked_at? | index appointment_id; explicit optional sharing |
| conversations | kind JOB/CONSULTATION/SUPPORT; assignment_id FK?; appointment_id FK?; status OPEN/READ_ONLY/CLOSED | unique assignment/appointment when nonnull; kind-specific CHECK |
| conversation_members | conversation_id FK; user_id FK; joined_at; revoked_at?; last_read_message_id FK? | PK conversation_id,user_id |
| messages | conversation_id FK; sender_id FK; client_message_id uuid; body_ciphertext text; created_at; removed_at? | UQ conversation_id,sender_id,client_message_id; idx conversation_id,created_at,id |
| support_tickets | user_id FK; conversation_id FK; status OPEN/CLOSED; assigned_moderator_id FK? | UQ conversation_id; scoped member only |

Consultation feature flag default off for live text-based clinical care. P1 only appointment coordination unless approved by professional and privacy/retention gate. For P1 demo, seed synthetic appointment; clearly label unavailable actual bookings. Use role/policy, not general moderator access. No public attachment or message file MVP. Session link verified and only participants can access.

### 4.8 Reporting

| Table | Columns | Constraints / indexes |
|---|---|---|
| gambling_reports | reporter_id FK?; guest_token_hash varchar?; category; platform; target_ciphertext text; target_hash varchar; description_ciphertext text?; observed_at timestamp; status enum; official_reference_ciphertext? | guest/user exactly one; idx target_hash,status; token high entropy |
| report_evidences | report_id FK; object_key text; mime; size_bytes; uploaded_at | UQ object_key; private |
| report_status_histories | report_id FK; actor_id FK?; from_status; to_status; reason_code; created_at | idx report_id,created_at; append-only |

Target normalization: trim, lowercase hostname, strip fragment and obvious tracking parameters only when safe; HMAC normalized target to avoid exposing raw URL or guessable hash. No crawling, DNS fetch, URL previews or public list. Exact duplicate flags moderator review, no cross-reporter data exposure.

### 4.9 Physical constraints, indexes, migrations

Use partial unique indexes and CHECK constraints via explicit SQL migration (Prisma schema alone may not represent all). Add `pgcrypto` only if approved/needed; use application key management rather than relying on plaintext DB. Relevant indexes: feed `(status,created_at DESC,id DESC)`, checkins `(user_id,local_date)`, jobs `(status,deadline_at)`, assignments `(worker_id,status)`, appointments `(slot_id,status)`, messages `(conversation_id,created_at,id)`, notifications `(recipient_id,created_at)`, reports `(status,created_at)`. Use `EXPLAIN ANALYZE` on synthetic load to confirm. Migrations run through direct/session-pool connection appropriate for Prisma; runtime uses pooled connection with small pool, verify IPv4/IPv6 connectivity from VPS. Schema reset allowed only dedicated local/test DB. Back up before production migration; use expand/contract, no destructive migration without review.

All business tables in private schema or revoke access from anon/authenticated through exposed Supabase Data API; enforce RLS/default deny on exposed schemas. Prisma's privileged DB role may bypass RLS, so resource policies remain mandatory; use least-privileged runtime DB credentials and separate migration credentials. Storage bucket access policy restricts objects, backend service key never browser.

## 5. Domain services and state machines

### 5.1 Recovery & screening (F03/F09/F10/F11/F12)

RecoveryService derives daily summary using ordered dates. Today missing is provisional: count streak ending yesterday; if yesterday missing, count 0. A row status SKIP still counts as check-in but breaks confirmed no streak. Backdate corrections allowed up to 7 days and recompute aggregates, never manufacture streak. Milestone count = distinct local_date with accepted check-in; unlock threshold with `INSERT ... ON CONFLICT DO NOTHING`, never use clinical status to unlock money. Timezone change applies to future check-ins only; stored local_date immutable unless explicit reviewed correction. Timezone abuse not tied to monetary reward.

```text
checkIn(user, localDate, dto):
  verify owner, localDate in [today-7,today], validate dto
  transaction: upsert unique(user,date), increment revision
               count distinct dates, insert new milestone grants once
  return summary computed from persisted rows
```

ScreeningService loads approved instrument version; validates answer set, recomputes score for personal opt-in and stores minimal encrypted result. Anonymous web uses public immutable config and no network on completion. No invented score cutoffs. JedaService maps user-chosen trigger to approved template; user may skip intensity; severe distress shows referral regardless of login. DashboardService reads independent sources with bounded queries and deterministic action rules; include `reason_code`, `source` and `updated_at`. Missing data is unknown; no clinical risk model. Progressive benefits are cumulative learning opportunities, not cash. Karya competency verified separately.

### 5.2 Karya claim, submission and payment (F04)

Job state: DRAFT → REVIEW → OPEN → CLOSED; REVIEW may return DRAFT; cancellation before active work requires audit; active assignments cannot be silently cancelled. Assignment transitions below are exhaustive for MVP.

| From | To | Actor and condition |
|---|---|---|
| none | ASSIGNED | Worker, verified job OPEN, funding confirmed, deadline future, eligibility and quota pass |
| ASSIGNED | IN_PROGRESS | Worker begins; optional same action as claim |
| ASSIGNED/IN_PROGRESS/REVISION_REQUESTED | SUBMITTED | Worker submits latest version before deadline; files validated |
| SUBMITTED | UNDER_REVIEW | Partner opens review; idempotent |
| SUBMITTED/UNDER_REVIEW | REVISION_REQUESTED | Partner reason and revisions_used < limit, deadline feasible |
| SUBMITTED/UNDER_REVIEW | APPROVED | Partner accepts latest submission |
| APPROVED | AWAITING_PAYMENT | System creates unique payment row same transaction |
| AWAITING_PAYMENT | PROOF_SUBMITTED | Partner proof and exact amount recorded |
| PROOF_SUBMITTED | PAID | Worker confirms receipt; payment CONFIRMED atomically |
| SUBMITTED/UNDER_REVIEW/PROOF_SUBMITTED/AWAITING_PAYMENT | DISPUTED | Participant opens case with reason; freeze destructive actions |
| DISPUTED | prior valid state / PAID / CANCELLED | Assigned admin resolves with reason and evidence; no automatic paid |
| ASSIGNED/IN_PROGRESS | EXPIRED/CANCELLED | Deadline or agreed cancellation; submitted work not auto-expired |

Claim transaction (Prisma interactive tx + parameterized SQL or conditional update):

```sql
UPDATE jobs SET claimed_count = claimed_count + 1
WHERE id = $1 AND status = 'OPEN' AND funding_status = 'CONFIRMED'
  AND deadline_at > now() AND claimed_count < quota
RETURNING id, reward_idr, deadline_at, acceptance_criteria, revision_limit;
```

In same transaction validate partner/job demo context, eligibility from trusted DB; create assignment unique `(job_id,worker_id)` with snapshots. If no returned row, 409 SLOT_UNAVAILABLE. If unique conflict, rollback increment; existing request with same key returns prior resource. No client-provided price. Lock assignment row or use conditional status update with expected version for review/payment; return 409 on stale state. Proof upload uses private signed URL and metadata validation; a screenshot alone does not confirm transfer. Worker can dispute. Karya income import creates one transaction only if payment confirmed and worker consent; idempotent unique source ID. Paid assignment persists regardless of relapse. No automatic bank integration.

### 5.3 Finance calculations (F05)

`balance = SUM(INCOME active) - SUM(EXPENSE active)` for selected period, not bank balance. Sum BigInt/decimal. `available = income - essentials - reserve - mandatory obligations`; if ≤0 show deficit and support referral. `months = ceil(principal / monthlyAllocation)` only for known zero-interest/fee scenario; use explicit label otherwise. For debt payment, lock debt row, validate principal≤outstanding, insert transaction and debt payment, reduce principal, mark paid when zero. Reversal recomputes under lock; no direct edits to linked payment amounts. Goal progress = sum active allocations / target; may exceed target in amount, display cap only visual. Payday total allocations cannot exceed declared income when activating plan; deficit shown in draft.

### 5.4 Community and moderation (F02/F07/F14)

Content status PENDING → APPROVED/REJECTED → REMOVED (or edit → PENDING). Normalize Unicode NFKC, strip zero-width, detect URL/contact patterns, cap length, sanitize text and block external links by default. Treat regex as heuristic; no automatic diagnosis or permanent ban from keyword. Manual moderation for new posts and comments; feed query approved + not blocked either direction. Block/mute checked on reads and interactions. Reports stored separately, moderator must have queue permission. No link previews or content images. Suspended accounts cannot write; preserve read access to own recovery and help. Abuse reports from job chat show minimal reported context only to assigned reviewer; no general clinical chat review. Kill switch disables posting if no moderator coverage.

### 5.5 Booking and communication (F06/F13)

Slot creation checks future start/end, no overlaps (DB exclusion constraint on professional/time if possible, otherwise transaction/advisory lock). Booking locks slot, validates OPEN and deadline, creates REQUESTED and sets HELD; unique partial index protects against races. Confirm → BOOKED, reject/cancel/request expiry → OPEN if future, else CLOSED. Reschedule atomic: reserve new slot, cancel old appointment, create successor with `supersedes_id`; rollback all if new unavailable. Ended appointments completed/no-show explicitly, no fake availability. User must see provider terms and scope, no payment MVP.

Conversation created after assignment or confirmed booking, members inserted in same transaction. Context must be valid and writable. Job chat closes after PAID/CANCELLED unless dispute. Consultation coordination closes at session completion or cancellation; follow-up via new appointment, not perpetual chat. User-to-user DM disabled. Support ticket member assignment explicit.

Messaging flow: REST `POST /conversations/:id/messages` with `clientMessageId`, verify membership and write status, validate text, persist encrypted message and outbox event in tx; after commit emit `message:new` minimal ID/sequence to private room (or full authorized DTO only if approved). Client loads message via authorized REST, dedups by id, fetches history cursor on reconnect. No global broadcast. Socket handshake verifies JWT, origin; room join checks DB membership and context; token expiry disconnect/re-auth; revoke kicks room membership. Apply per-user and per-conversation limits (initial 20 messages/min, tune); do not log payload. Do not rely on socket-only for durability.

### 5.6 Reporting and education (F01/F08)

Reports: SUBMITTED → UNDER_REVIEW → READY_TO_REPORT → FORWARDED → EXTERNAL_UPDATE; REJECTED/NEEDS_INFO allowed from review. FORWARDED requires actual confirmation/reference or documented self-report distinctly labeled. No claim blocked unless external evidence. Guest receives opaque tracking token once, hash stored, brute force rate-limited; do not reveal other reports. Export summary text contains target only as nonclickable text for official submission; never open or scan target. Education publish requires reviewer and source; draft never public. Approved public content may be cached with short TTL and invalidation.

## 6. API contract

### 6.1 Conventions

Base `/api/v1`; JSON UTF-8; JWT Bearer for private endpoints; guest limited. IDs UUID, dates `YYYY-MM-DD`, instants RFC3339 UTC, currency string IDR. Cursor pagination `?limit=20&cursor=...` capped 50, stable `(createdAt,id)` ordering. Success `{data:...,meta:{nextCursor?}}`; error `{error:{code,message,requestId,fields?}}`. 400 validation, 401 unauthenticated, 403 forbidden, 404 nonexistent/inaccessible resource to reduce enumeration, 409 conflict, 422 domain validation, 429 throttled, 503 temporarily unavailable. Idempotency-Key UUID for critical mutations; same key+different request hash returns 409. Never include sensitive fields in error or log. OpenAPI generated from Nest DTO; shared types generated into `packages/contracts` (no secrets). Version breaking changes explicitly reviewed.

### 6.2 Endpoint catalog

| Method / path (relative to /api/v1) | Actor | Request → response / rule |
|---|---|---|
| GET /health | Public | liveness only, no secrets |
| GET /ready | Restricted ops | DB health, status 200/503 |
| POST /me/bootstrap | Auth | username, adultConsent, timezone → profile; idempotent |
| GET /me | Auth | own profile + roles/flags |
| PATCH /me | User | allowlisted fields only |
| POST /me/consents | User | purpose/version/granted → record |
| POST /me/export | User | own export request, recent reauth |
| POST /me/deletion | User | request deletion, recent reauth |
| GET /education/articles | Guest | category/search/cursor → published list |
| GET /education/articles/:slug | Guest | approved detail |
| POST/PATCH /admin/articles | Admin | draft/edit; separate publish action |
| POST /admin/articles/:id/publish | Admin | review/source gate |
| GET /screening/instruments/current | Guest | approved version only; no response logging |
| POST /screening/attempts | User | version, answers transient, saveConsent → result |
| GET /screening/attempts | User | own minimal results |
| GET/PATCH /recovery/profile | User | preferences and triggers |
| GET /recovery/plan | User | current version |
| POST /recovery/plans | User | confirm new version |
| PUT /recovery/checkins/:localDate | User | status, urge?, triggers?, revision → summary |
| GET /recovery/checkins | User | from,to → calendar |
| GET /recovery/summary | User | counts, streak, milestones |
| GET /interventions/templates | Guest | approved templates; static fallback |
| POST /interventions/sessions | User | trigger/template/feedback/consent → optional record |
| GET /dashboard | User | aggregate metrics and actions |
| GET /community/posts | User | cursor/circle → approved visible feed |
| POST /community/posts | User | body, category → pending |
| PATCH/DELETE /community/posts/:id | Owner | edit review / remove |
| POST /community/posts/:id/comments | User | body,parentId? → pending |
| PUT/DELETE /community/posts/:id/support | User | idempotent support toggle |
| PUT/DELETE /community/posts/:id/bookmark | User | own bookmark |
| PUT/DELETE /community/blocks/:userId | User | block/unblock |
| POST /community/reports | User | target type/id, reason → queue |
| GET /community/circles | User | active circles, P1 |
| POST /community/circles/:id/join | User | join idempotent, P1 |
| GET /moderation/queue | Moderator | scope/status/cursor |
| POST /moderation/cases/:id/decision | Moderator | decision, reason → audit |
| GET /karya/jobs | User | available listings, no sensitive profile |
| GET /karya/jobs/:id | User | terms, requirements, funding label |
| POST /partner/jobs | Partner | create draft |
| PATCH /partner/jobs/:id | Owner partner | draft fields only; no changed active snapshot |
| POST /partner/jobs/:id/submit-review | Partner | validated terms |
| POST /admin/jobs/:id/decision | Admin | verify funding/approve/reject |
| POST /karya/jobs/:id/claim | User | idempotency key → assignment snapshot |
| GET /karya/assignments | User/partner | own scoped assignments |
| GET /karya/assignments/:id | Participant | workspace |
| POST /karya/assignments/:id/start | Worker | state transition |
| POST /karya/assignments/:id/submissions | Worker | text, fileKeys → version |
| POST /karya/submissions/:id/review | Partner | decision, reason → state |
| POST /karya/assignments/:id/payment-proof | Partner | file key, amount → pending confirmation |
| POST /karya/assignments/:id/confirm-payment | Worker | receipt confirmed → PAID |
| POST /karya/assignments/:id/disputes | Participant | reason → disputed |
| POST /admin/disputes/:id/resolve | Assigned admin | reason/decision audited |
| GET /finance/transactions | User | date/category/cursor |
| POST /finance/transactions | User | direction, amountIdr, occurredOn |
| POST /finance/transactions/:id/void | Owner | reason; linked sources restrictions |
| POST /finance/import-karya/:paymentId | Worker | optional consent, idempotent source |
| GET /finance/summary | User | period totals |
| GET/POST /finance/debts | User | own list/create |
| POST /finance/debts/:id/payments | Owner | principal/interest/fee/date |
| GET /finance/debts/:id/projection | Owner | scenario values; no false interest assumptions |
| GET/POST /finance/goals | User | own list/create |
| POST /finance/goals/:id/allocations | Owner | actual amount/date |
| GET/POST /finance/payday-plans | User | P1 plan |
| PATCH /finance/payday-items/:id | Owner | confirm item, P1 |
| GET /support/directory | Guest | verified referral list |
| GET /professionals | User | verified active, P1 |
| GET /professionals/:id/slots | User | open future slots |
| POST /professional/slots | Professional | start/end, overlap check |
| POST /appointments | User | slotId, idempotency key |
| GET /appointments | Participant | own bookings |
| POST /appointments/:id/confirm | Professional | REQUESTED only |
| POST /appointments/:id/cancel | Participant | cancellation rule |
| POST /appointments/:id/reschedule | Participant | newSlotId; atomic |
| POST /appointments/:id/complete | Professional | after session |
| GET /conversations | Participant | own accessible rooms |
| GET /conversations/:id/messages | Member | cursor history |
| POST /conversations/:id/messages | Member | clientMessageId, text |
| POST /conversations/:id/read | Member | lastReadMessageId |
| POST /uploads/sign | Auth | purpose, mime, bytes, entity → signed key |
| POST /reports | Guest/User | category, target, evidence key? → receipt |
| GET /reports/:id | Owner or guest token | scoped status |
| POST /moderation/reports/:id/transition | Moderator | reason, external proof if applicable |
| GET /notifications | Auth | own list |
| POST /notifications/:id/read | Owner | idempotent |
| GET /admin/flags | Admin | list |
| PATCH /admin/flags/:key | Admin | audit + gate |

Implement endpoint variants individually for GET/POST/PATCH in OpenAPI. Guest report upload P1 may omit attachments initially to avoid anonymous storage abuse; if enabled use short-lived scoped upload ticket and CAPTCHA/rate limits. No authentication implemented by trusting request-supplied user IDs. Authentication endpoints handled by Supabase SDK rather than duplicate password backend.

### 6.3 Representative payloads

```json
// PUT /recovery/checkins/2026-12-03
{"gamblingStatus":"NO","urgeLevel":3,"triggers":["STRESS"],"revision":0}
// 200
{"data":{"localDate":"2026-12-03","revision":1,"checkinStreak":1,"confirmedNoStreak":1,"milestones":["FIRST_CHECKIN"]}}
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
{"data":{"id":"<uuid>","conversationId":"<uuid>","createdAt":"2026-12-05T10:00:00Z"}}
```

Socket events: `conversation:join` {conversationId} → ack success/error; `message:new` {conversationId,messageId}; `message:read` {conversationId,lastReadMessageId}; `notification:new` {notificationId}; optional typing not MVP. Event payload contains no health/finance content. Reconnect history via REST. Rate limit join/send, verify membership on every action. Socket reconnect cannot override permission revocation.

## 7. Frontend implementation

Next.js route groups `(public)`, `(auth)`, `(user)`, `(partner)`, `(professional)`, `(admin)`; layouts share navigation, permissions reflected in UX but API decides. Public pages static/SSR; personal data dynamic/no-store, no public prerender with secrets. TanStack Query keys include user/session scope and resource; invalidate after mutation and socket event; clear on logout. RHF/Zod for user input with backend DTO errors mapped to fields. Use accessible keyboard navigation, labels, focus, 360px responsive, loading/skeleton, empty/error/disabled states. No infinite scroll or notification pressure. Jeda accessible from public header and dashboard; provide vetted static fallback independent of API availability.

| Page group | Owner data and edge state |
|---|---|
| /, /edukasi, /skrining, /jeda, /bantuan | Public content; anonymized local-only answers; fallback if approval unavailable |
| /dashboard, /check-in, /recovery | Own summary, missing dates, opt-out streak, no clinical score |
| /cerita, /circles | Approved text, pending indicator own post, report/block, feature off |
| /karya, /karya/saya, /partner | Listing, workspace, quota 409, revision, proof/confirmation, sandbox label |
| /keuangan | Own ledger/debts/goals; negative budget state, estimates separate |
| /konsultasi, /professional | Referral default, verified slots when enabled, booking conflict |
| /lapor, /laporan-saya | Private evidence, nonclickable target, external status caveat |
| /moderation, /admin | Queue, verification, reason, audit, flags |

## 8. Security, privacy and clinical boundaries

Health and personal financial data are specific personal data under UU PDP [PRD R12]. Scope for competition is synthetic demo; real launch requires legal/privacy and professional review, consent, operational response and safeguarding. TLS HTTPS/WSS, secrets in environment, private file buckets with signed URLs ≤5 minutes (proposal), MIME sniffing/size check, strip EXIF where appropriate, scan/quarantine if available. Reject executable, SVG/HTML and arbitrary URL fetching. Initial allowlist PDF/JPEG/PNG/TXT/CSV for job files, max 10 MB (video via approved safe external workflow or P2; no public links); evidence image 5 MB. Do not accept executable/spreadsheet macro; inspect CSV formula injection in exports. Store object keys, never public signed link in logs. Delete expired orphan uploads.

App-level envelope encryption for notes, personal financial identifiers, screening scores, consultation/message body, evidence target text; key from secret storage, versioned key IDs, authenticated encryption with rotation plan. Numeric balances/check-in statuses needed for computation protected by database encryption in transit/at rest where provider supports, least privilege, RLS/private schema and owner policy. Do not claim E2EE; server can decrypt authorized fields. No private data in client analytics, telemetry, URL query params or crash logs. Admin access limited to role/metadata; support escalations explicit and audited. Cloudflare DNS/TLS; avoid caching authenticated API. CSP, HSTS after HTTPS validation, secure headers, CSRF where cookie auth, request validation, rate limiting, sanitized content. Review dependencies and lockfile. Never access real gambling sites to test.

### 8.1 Retention proposal (requires approval before real launch)

| Data | Proposed handling |
|---|---|
| Anonymous screening/Jeda | Memory in browser only, no server record |
| Personal recovery/finance | Until deletion request or retention policy; export own data; purge after verified request within 30 days target, subject to legitimate obligations |
| Karya proof/dispute | Keep minimal evidence while dispute/payment obligations exist; review at 90 days after closure |
| Job coordination messages | Proposed 90 days after closure unless active dispute |
| Consultation coordination | Separate policy agreed professional; clinical content disabled until approved |
| Reports/evidence | Proposed 90 days after closure, except legitimate external process |
| Moderation/audit | 180 days metadata proposed, no health/finance text |
| Backup | Encrypted offsite, proposed 7 daily copies, restrict access; deletion reflected after expiry |

These are engineering defaults for synthetic pilot, not statutory retention determinations. Deletion job revokes sessions, removes private data/objects under policy, anonymizes retained transaction metadata where lawful, records status without preserving sensitive content.

## 9. Integrations, scheduler, performance

| External | Use | Failure handling |
|---|---|---|
| Supabase Auth | Auth/JWT | Refresh once, expired→login, public Jeda unaffected |
| Supabase PostgreSQL | Prisma transactions | 503 + request ID; retry only safe/idempotent ops |
| Supabase Storage | private files | upload retry, signed key expiry, orphan cleanup |
| Vercel | Web | build/preview checks; fallback maintenance page |
| DEPA/Caddy | API, WSS | restart container, restore previous GHCR digest |
| Official referrals | External links | periodically verify; no invented availability |
| AduanKonten/CekRekening | external reporting | manual user/admin handoff, no API assumption |

Single Nest instance MVP, scheduler `@nestjs/schedule` or explicit cron. Jobs: expire pending booking holds (every minute, proposed 15-minute hold; confirmation policy may need longer), mark expired unsubmitted assignments hourly, outbox retry minute, orphan file cleanup daily, notifications opt-in daily, backup daily, link verification manually weekly. Idempotent update with WHERE status/time; no duplicate notification (event key); single-instance only or advisory lock if multi-replica. Do not delete submitted work automatically. Do not promise 24/7 professional response.

Cache only public articles/templates; private responses no-store. Cursor pagination, bounded projection DTO, avoid N+1, indexed filters, pooled Prisma connections. Target initial load: 20 VUs realistic mixed workflow (public, check-in, jobs list, 10 concurrent chat sockets), p95 reads <500ms, mutations <1s, error <1%; actual benchmark report conditions and bottlenecks, not promise. DEPA 2 shared vCPU, 2 GB RAM, 40 GB, estimated Rp74k/month based on user screenshot; Next.js and DB off VPS. Build image in CI; no local DB/Redis on VPS. Observe RSS/CPU/disk, upgrade if sustained memory pressure. Network latency to Supabase region must be measured. Use resource limits conservatively after profiling; restart policy and log rotation.

## 10. Deployment, monitoring, recovery

Satria PIC: Ubuntu LTS on DEPA, SSH keys, non-root deploy user, restrict SSH, firewall 80/443, no public 3001, Docker/Compose, Caddy reverse proxy, Cloudflare DNS. Farros reviews auth/DB migrations and secrets; Iqbal frontend env and Vercel preview. Custom domain unresolved; choose `<domain>` and `api.<domain>`, verify ownership, DNS records provided by Vercel and VPS IPv4. HTTPS and WSS mandatory. Do not expose Swagger in production except restricted access; public health no sensitive info. Vercel Hobby suitability and Supabase free quotas/pause require verification before submission and until final. Keep budget and backup contact.

Release flow: PR → CI lint/typecheck/test/build → merge develop staging → UAT → tag/merge main after Farros approval → GHCR image immutable commit SHA → migration using separate credentials in controlled step (backup first) → pull image + compose up → smoke check health/auth/check-in/chat (synthetic) → Vercel frontend release compatible with API → record release digest and evidence. Do not auto-run destructive migrations at container start. Rollback previous image digest; DB rollback only if safe, otherwise forward fix. Frontend can roll back Vercel deployment. Document test of rollback before final.

Monitoring: external HTTPS health check, logs JSON redacted with requestId, alert on repeated 5xx, failed migrations, uptime, disk >80%, sustained RAM >80%, backup failures, DB connectivity, moderation backlog. Thresholds initial and adjustable. DB backup encrypted via provider-supported dump/export, offsite with restricted access; test restore to separate synthetic DB. Storage backup for relevant artifacts; no publicly downloadable backup. RPO 24h/RTO 2h pilot targets, not SLA. Production access least privilege, two team members can recover, no shared plaintext passwords.

## 11. Test plan and traceability

| Test ID | Requirement | Scenario / expected |
|---|---|---|
| T00 | F00/NFR01 | A attempts B resource and socket room → 403/404; JWT forged/expired →401; user cannot grant role |
| T01 | F01 | draft hidden, calculator 50k×15 =750k, malformed input denied |
| T02 | F02/F07/F14 | link/contact/pending post hidden, block mutual filter, moderator no access to private finance, user suspension |
| T03 | F03 | concurrent upserts same day one row; NO,YES,SKIP,gap and timezone boundary; milestone no duplicate |
| T04 | F04 | 10 concurrent claims last slot exactly one success; stale review 409; invalid proof not paid; dispute locks state |
| T05 | F05 | debt payment atomic, principal only reduces balance; retry import same payment once; invalid negative and deficit |
| T06 | F06 | two simultaneous bookings one accepted; expired hold/cancel frees valid slot; professional access limited |
| T08 | F08 | guest token brute force limited; target not clickable or fetched; evidence private; external status not fabricated |
| T09 | F09 | approved scoring fixture, anonymous network zero answer submission, unavailable approval fallback |
| T10 | F10 | totals match sources; no data no inference; cache user separation |
| T11 | F11 | each trigger, skip and API outage; Jeda public; clear crisis referral |
| T12 | F12 | relapse does not revoke milestone/upah; skill verified eligibility independent of streak |
| T13 | F13 | persist before event, reconnect history, duplicate clientMessageId, revoked membership, read-only state |
| T14 | NFR02/06 | signed URL expiry, upload invalid file, no sensitive log, secret scan, no public caching |
| T15 | NFR04/05 | load test and mobile keyboard, no clipped UI, no autoplay/streak pressure |
| T16 | NFR07/08 | restore drill, previous image rollback, flags disable unsafe external-dependent modules |

Unit: StreakService, FinanceService, eligibility, status transitions, trigger rules. Integration: PostgreSQL real constraints with ephemeral test DB, Prisma migrations, auth mocked/verified fixtures, socket unauthorized. E2E: guest→Jeda, signup→check-in→dashboard, job claim→review→payment→finance, moderator review→feed, referral fallback. UAT by all three using synthetic users and role accounts. Report pass/fail and test environment, no fabricated results. Blocker security or P0 failure must be fixed before release; disable optional features if necessary.

## 12. Team delivery, milestones and responsibilities

Farros: domain architecture, schema and migrations, contracts, auth/guards, recovery, Karya, finance, moderation, backend tests and release security approval. Iqbal: Next.js and components, UI implementation, integration and frontend/E2E; support low-risk feature endpoints only by agreement. Satria: UX research/design system/wireframes, copy and accessibility, deployment/CI/GHCR/Caddy/domain, monitoring/backup/QA and demo. Work in parallel from mock API contracts; daily 10-min sync; WBS owners and dependencies are canonical schedule. Farros reviews security and migrations, Satria owns deployment execution, Iqbal validates web release. P0 hardening gate 15 Dec, release approval 16 Dec, submission 18 Dec; monitor until final 27 Jan. All 21 calendar days included. Detailed milestones, design handoff and effort in §16 and WBS; estimates, not actual progress.

## 13. Assumptions, decisions and risks

| Decision | State / owner |
|---|---|
| LEPAS name/domain | Working title, team approval + Satria availability check pending |
| Next.js/NestJS/Prisma/Supabase/Socket.IO/pnpm | Baseline agreed from conversation; pin exact versions after PoC |
| Native development, Docker production | Baseline; WSL optional, Windows filesystem native |
| Community internal only, no DM | Baseline; moderator capacity required |
| Progressive benefits & Karya level | Baseline; no cash for abstinence or streak, wages based on real work |
| Clinical instruments/templates | Pending reviewer and usage permissions; fallback no score |
| Professional booking/clinical chat | Conditional P1; actual provider and policy required |
| Funded tasks | Pending real partner, otherwise explicit demo/learning |
| VPS/domain/plan | Proposed DEPA 2GB, Vercel/Supabase free subject to eligibility, charges not guaranteed |
| Real-user launch | Not authorized by this document; separate clinical, privacy and operational review |

## 14. Environment variables and setup handoff

| Variable | Scope | Description |
|---|---|---|
| NEXT_PUBLIC_API_URL | Web public | HTTPS base API; dev localhost:3001/api/v1 |
| NEXT_PUBLIC_SOCKET_URL | Web public | WSS/HTTPS backend origin |
| NEXT_PUBLIC_SUPABASE_URL | Web public | Project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Web public | Publishable/anon key only |
| SUPABASE_URL | API | project URL |
| SUPABASE_JWKS_URL / JWT_ISSUER / JWT_AUDIENCE | API | project signing config; no guessed values |
| SUPABASE_SERVICE_ROLE_KEY | API secret if needed | scoped storage/admin operations, never client |
| DATABASE_URL | API secret | pooled runtime connection |
| DIRECT_URL | Migration secret | direct/session connection appropriate to Prisma version |
| APP_ENCRYPTION_KEY / KEY_VERSION | API secret | generated secure key, never repo |
| REPORT_HMAC_KEY | API secret | separate key for target hashes |
| CORS_ORIGINS | API | exact allowed web origins |
| NODE_ENV / PORT | API | production / 3001 |
| DEMO_MODE | API | synthetic competition environment marker |
| API_IMAGE | VPS | immutable GHCR image digest/tag |
| API_DOMAIN | Caddy | chosen verified backend domain |

Read SETUP.md for proposed bootstrap, CI and runbook. AGENTS.md governs implementation behavior. These are documentation only; no repository or cloud infrastructure has been provisioned by creating this document.

## 15. References

- PRD LEPAS v1.1, IDs F00–F14 and NFR01–10.
- TDD CryptoForge v1.3 (structure reference): https://docs.google.com/document/d/1ifM7uROeRY3seVIdiaSeTL8Y9XZ8KaMW0oYNmPTGj-8/edit
- Private Ecommerce Phase 1 (structure reference): https://docs.google.com/document/d/1WZGyiZCzKQUtCmFwGpsJhWQd6iFilDOo/edit
- Next.js App Router: https://nextjs.org/docs/app
- NestJS modules, gateways and OpenAPI: https://docs.nestjs.com/modules ; https://docs.nestjs.com/websockets/gateways ; https://docs.nestjs.com/openapi/introduction
- Prisma transactions: https://www.prisma.io/docs/orm/prisma-client/queries/transactions
- Supabase + Prisma, Auth SSR, Storage: https://supabase.com/docs/guides/database/prisma ; https://supabase.com/docs/guides/auth/server-side ; https://supabase.com/docs/guides/storage
- Socket.IO delivery guarantees: https://socket.io/docs/v4/delivery-guarantees/
- OWASP WebSocket Security: https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html
- pnpm Workspaces: https://pnpm.io/workspaces
- Docker Compose: https://docs.docker.com/compose/ ; Caddy: https://caddyserver.com/docs/
- Vercel monorepos: https://vercel.com/docs/monorepos
- Clinical and legal sources: PRD R1–R13. No medical efficacy or compliance certification implied.

## 16. UI engineering, design handoff dan milestone (v1.1)

Bagian ini menerjemahkan PRD §10 menjadi kontrak implementasi frontend. Arah visual dan token masih usulan, disetujui melalui review tim sebelum dikunci. Satria memiliki ownership desain dan deployment, Iqbal implementasi UI/UX dan integrasi, Farros API contracts/security/release approval. Tidak ada halaman yang boleh dianggap selesai hanya karena tampilan happy-path sudah ada.

### 16.1 Design system contract

- Theme: Grounded Wellbeing, light-first. Semantic token baseline: `--primary: #24564B`, `--foreground: #17352F`, `--background: #F7F6F0`, `--card: #FFFFFF`, `--muted-foreground: #52665E`, `--border: #D6E0D9`, `--accent: #A56528`, `--success: #166534`, `--warning: #925A17`, `--destructive: #B42318`, `--info: #1D4ED8`. `--primary-foreground: #FFFFFF`; per-state contrast test. Jangan hardcode hex per halaman; mapping ke Tailwind/shadcn theme tokens di global CSS. Token final dari Figma, bukan diganti sepihak oleh developer.
- Plus Jakarta Sans heading dan Inter body, fallback system sans; local font / next/font sesuai lisensi. H1 40–48 desktop, 32 mobile; H2 32, H3 24, title 20, body 16, label 14, caption 12; line height 1.4–1.5. Tabular numerals untuk IDR. Spacing base 4; 8/12/16/24/32/48/64. Radius 8/12/16. Grid 12/8/4 kolom; desktop max 1200px; frame 360/390/768/1440px.
- Components: Button, Link, Input, Textarea, RadioGroup, Checkbox, Select, Dialog/AlertDialog, Tabs, Card, Badge, Skeleton, Alert, Pagination, DataTable, Chart, Sidebar, MobileNav, Toast, HelpCTA, EmptyState, ErrorState, StatusTimeline. Variants default/hover/focus/active/disabled/loading/error; labels and icons supplement color. No autoplay/confetti, infinite-scroll, gambling motifs, pressure notification or punitive relapse states. Jeda CTA always available in public/app shell with static safe fallback.
- Asset contract: `apps/web/public/brand/logo.svg`, `logo-mono.svg`, `logo-dark.svg`, `favicon.svg`, icon PNG sizes 32/192/512, OG 1200×630; illustrations in `apps/web/public/illustrations/`. Use optimized original SVG/WebP/PNG, no copyrighted copying. `docs/design/ASSETS.md` lists source/license/owner; `docs/design/tokens.md` tracks approved values, change and reviewer. Lucide baseline, 16/20/24px; icons with accessible labels.

### 16.2 Screen and component implementation matrix

Each Figma package is linked to WBS/FR ID, review state, API fixture or response schema. Include state examples in story fixtures or component test. No clinical or financial data in mock fixtures unless fully synthetic. The route group and backend policies in §3/§6 are canonical; this matrix adds design acceptance criteria.

| Design WBS | Frontend deliverable | Data / state contract |
|---|---|---|
| 1.3–1.4 | Shells `(public)`, `(auth)`, `(user)`, `(partner)`, `(professional)`, `(admin)`; UI kit | Accessible nav, role switch if authorized; responsive, focus, no user data in public cache |
| 2.11.1–2 | Landing, article list/detail/search, calculator/help, login/register/reset/consent/profile | Public read, no-result, offline help, field validation, expired session, user-owned settings |
| 2.11.3–4 | Screening wizard and Jeda trigger/action | Anonymous local state only, approved instrument version or no-score; Jeda no login and no dependency on API for fallback |
| 2.11.5–6 | Nyala, calendar, recovery dashboard | One date/user, unknown vs abstinent vs reported gambling, opt-out, next action, chart accessible table/labels |
| 3.5.1–2 | Feed/thread/composer, moderation/admin | Approved/pending/rejected, block/report, role-gated actions, moderation reason, kill switch |
| 3.5.3–5 | Karya list/detail/claim, worker/partner workspace | 409 quota, sandbox, explicit state transitions, private submission; approved vs awaiting vs confirmed paid, dispute |
| 3.5.6–7 | Finance ledger, debt, goals, income import | Integer IDR; owner-only, actual vs estimate, deficit, empty, consent/idempotency on import |
| 5.13 (P1) | Level/payday, private chat, booking, circles, reports | Feature flags, eligibility by skill, no transfer, scoped rooms, verified slots, fallback referral, official status only |

### 16.3 Figma-to-code workflow and acceptance

Satria prepares `00 Cover & changelog`, `01 Research`, `02 Foundations`, `03 Components`, `04 Public & Auth`, `05 Recovery`, `06 Community & Admin`, `07 Karya`, `08 Finance`, `09 P1`, `10 QA & Handoff`. Frame name `F04 / Worker workspace / Mobile / Revision requested`; annotate API fields, empty states, CTA transitions, spacing, typography, keyboard order, error messages and exported assets. Iqbal reviews component feasibility and acknowledges design handoff; Farros checks data availability, roles, clinical/privacy restrictions and state transitions. Use typed mock payloads from Swagger contract for frontend while backend is under development. Partial design handoff is permitted; final integration requires appropriate parent dependencies to be completed.

Handoff deadlines: shell/tokens 1–2 Dec; public/auth 2 Dec; screening/Jeda 3 Dec; Nyala/dashboard 4 Dec; social/admin 4–5 Dec; Karya/finance 5–6 Dec; P1 screen pack 10–12 Dec only if capacity/gates permit. QA compares mobile 360, tablet 768, desktop 1440 to approved frame. Fix P0/P1 accessibility, ownership or safety defects before release. Recheck signed asset URLs and privacy in screenshots. Unit/component tests for money formatting, labels, form errors; Playwright for public→Jeda, check-in, Karya→finance, moderation and permission failure. No raw screen capture of sensitive data.

### 16.4 Visual benchmark links

- Judi Pasti Rugi — https://judipastirugi.com/ — education/help/upskilling and reporting navigation; content is not copied.
- Headspace — https://www.headspace.com/ — wellbeing content organization and tone inspiration.
- GOV.UK Question Pages — https://design-system.service.gov.uk/patterns/question-pages/ — focused question, visible label, hints.
- shadcn/ui dashboard — https://ui.shadcn.com/examples/dashboard — component patterns, sidebar/data table and charts, not a whole-site template.
- Linear UI redesign — https://linear.app/now/how-we-redesigned-the-linear-ui — workspace hierarchy and restrained status UI.
- YNAB — https://www.ynab.com/guide/foundations-the-ynab-method — planning by category and goal, not financial account linking.

Reference screenshots/links should be annotated in moodboard with pattern adopted, elements deliberately avoided and license/source. No third-party branding or copying of complete layouts. PRD §10 contains conceptual landing/dashboard/Karya wireframes and detailed assets.

### 16.5 Milestone gates and ownership

| Gate | Date | Farros | Iqbal | Satria | Evidence |
|---|---|---|---|---|---|
| M1 Foundation | 4 Dec | Schema/auth/contracts | Shell/auth | Identity, tokens, library, staging/CI | Health, auth, approved Figma, pipeline |
| M2 Recovery/social | 9 Dec | Recovery/education/screening/moderation | Public/Recovery/social | Hi-fi & copy/fallback | Guest Jeda, check-in/dashboard, moderation test |
| M3 Economy | 13 Dec | Atomic job/pay/finance/import | Karya & finance UI | Hi-fi and QA, partner gate | Sandbox two-role flow, finance tests |
| M4 Hardening | 15 Dec | Security, concurrency, load | E2E, fixes | UAT, accessibility, restore | Critical tests green; P1 gates |
| M5 Release | 18 Dec | Migration approval/submit | Prod smoke | Deploy, demo, runbook | Public URL, repo, video, receipt before 23.59 WIB |

WBS is the schedule source of truth: 67 parent tasks and 104 detail deliverables (32 Farros, 27 Iqbal, 45 Satria); 327 P0 hours and 61 optional P1 hours. Satria has 125 P0 + 12 P1 hours, Farros 109 + 28, Iqbal 93 + 21. These are estimates, not measured capacity. All calendar dates inclusive; no holiday exclusion. Detail checklist status does not double-count time; update the WBS parent after all required deliverables and review pass. P1 cut if P0 stability, time, partner/professional or moderation gates not met. CI/release cannot infer approval from a progress percentage alone.
