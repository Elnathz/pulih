# Graph Report - lepas  (2026-12-10)

## Corpus Check
- 593 files · ~395,841 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: (none) 11, .example 5, .csv 2)

## Summary
- 5261 nodes · 15379 edges · 256 communities (192 shown, 64 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 432 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `09054a56`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- intervention.service.ts
- web/package.json
- 20261129110000_initial_foundation/migration.sql
- CI/CD release checklist and rollback
- API TypeScript Config
- Root Workspace Manifest
- API Scripts
- Competition Rulebooks
- Web TypeScript Config
- Public
- reporting.service.ts
- devDependencies
- devDependencies
- Design Brief and Invariants
- API Package Metadata
- Badge
- Decision log (docs/decisions.md)
- pnpm Build Allowlist
- api/package.json
- steps
- community.service.ts
- DevOps and Release
- Nest CLI Config
- Shared Contract Types
- Definition of Done and Handoff
- Design system rules (tone, WCAG AA, undecided palette and fonts)
- Prisma Configuration
- @nestjs/swagger
- ModuleShellPage
- D-013 private schema and development database integration tests
- users.controller.ts
- RecordConsentDto
- auth-runtime.ts
- Pulih Product Requirements Document v1.2
- jeda-save-panel.tsx
- Root README (Pulih)
- consent.controller.ts
- components.json
- dependencies
- Prisma client generator
- D-010 WBS checklist progress formula and manual parent status
- D-011 checklist formula moved to WBS column G
- D-012 CI checks first, deployment remains Satria responsibility
- WBS 1.7 pending environment validation and team review
- Prisma migrate deploy with reviewed migration and Supabase auth dependency
- Idempotent seed for five account roles
- karya-api.ts
- Profile auth_user_id references Supabase auth.users with restricted deletion
- Prisma migration deploy and idempotent role seed commands
- route.ts
- Rencana pekerjaan
- Roles
- moderation.service.ts
- WBS 1.8: Autentikasi, otorisasi, dan consent
- scripts
- finance-crypto.ts
- recovery/constants.ts
- WBS 1.7: Fondasi database
- Badge
- WBS 1.7 Implementation Plan
- query-keys.ts
- auth/schema.ts
- F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine
- D-014 separate pulih_runtime login and migration credentials
- WBS 1.7 private schema migration and runtime role in development
- Opt-in database integration tests with rollback in dev
- Private schema pulih_private and limited pulih_runtime database role
- app.setup.ts
- 2. Paket Fixture Data Sintetis Siap Pakai
- edukasi/page.tsx
- education.service.ts
- Nyala migration and smoke on Supabase dev; real JWT and web integration pending
- ApiBearerAuth
- dashboard.dto.ts
- api-staging
- uptime-monitor.yml
- ApiTags
- report-workspace.tsx
- Controller
- Get
- HttpCode
- Post
- with
- app-shell.tsx
- index.ts
- @nestjs/swagger
- reporting.controller.ts
- register-form.tsx
- CreateGamblingReportDto
- D-022 Opt-in concurrent consent tests with temporary committed synthetic fixtures
- D-015 One active consent per purpose and explicit atomic version replacement
- D-016 Bootstrap conflicting data returns 409; profile update excludes roles
- D-017 Consent purposes and server-configured current document versions
- D-018 Revoke consent by ID to prevent stale action revoking a new grant
- D-019 Active terms and privacy required with setup exceptions
- D-020 Client-generated consent ID reused for retries
- F06 real booking and credentials require verified provider and operational readiness
- Root README (Pulih)
- with
- build-and-smoke
- messaging.service.ts
- Handoff: Farros (Project Lead, Backend)
- karya.dto.ts
- karya.service.ts
- Button
- consultation.service.ts
- admin/constants.ts
- Roles
- caddy
- bootstrap-vps.sh
- Ketentuan Layanan Pulih
- api
- Kebijakan Privasi Pulih
- build-and-smoke
- .getClient
- finance-api.ts
- community-workspace.tsx
- steps
- Jeda public approved templates, non-clinical scope and crisis referral
- Panduan Docker, GHCR, dan Deploy VPS DEPA untuk API serta Web (WBS 1.11 dan WBS 1.12)
- reporting.dto.ts
- InterventionSession linked to profile, template and consent
- Docker build context excludes secrets and generated artifacts
- Compose image, domain and API environment template
- Vercel uploads exclude backend source and secrets
- screening-workspace.tsx
- AdminKaryaController
- lucide-react
- web
- env
- publish-ghcr
- services
- helpers.ts
- publish-ghcr
- on
- on
- Rencana Provisioning VPS DEPA, Firewall, DNS Cloudflare, dan Akses Tim (WBS 1.10)
- options
- Runbook Cutover Produksi, Operasional, Pemulihan Akses, dan Keberlanjutan Layanan (WBS 7.2 & WBS 7.7)
- steps
- 20261201013000_intervention_jeda/migration.sql
- depends_on
- environment
- index.ts
- Onboarding and Education Implementation Plan
- WBS 2.3 Nyala Backend Implementation Plan
- release-api.yml
- onboarding-flow.tsx
- WBS 2.1 migration and editorial behavior tested in disposable local PostgreSQL, not applied to Supabase
- D-021 Consent action idempotency key scoped per user for 24 hours
- D-023 F01 single admin editorial flow with independent and clinical review
- D-024 F06 public referrals P0 and proposed verified-provider pilot P1
- D-025 verified profile setup required and consent document discovery
- D-026: five approved non-clinical Jeda templates and consent-gated history
- WBS 1.8 frontend consent contract and 24-hour idempotency
- WBS 1.8 opt-in consent concurrency fixtures and remaining JWT validation
- F06 P0 referrals and P1 pilot design handoff
- WBS 2.5 Jeda implementation, Supabase dev migration and frontend handoff
- WBS 1.9 onboarding handoff for profile setup consent documents and email verification
- WBS 2.2 frontend education routes, local calculator and published content dependency
- CONSENT_CURRENT_VERSIONS config holds approved document versions and HTTPS URLs
- Consent versions catalog provides approved Terms and Privacy HTTPS documents before grant
- Jeda owned session creation requires active intervention consent and idempotency
- Verified email with absent profile returns 409 PROFILE_SETUP_REQUIRED
- shell-mocks.ts
- dashboard/constants.ts
- env
- moderation/constants.ts
- seed-dev-education.mjs
- KaryaController
- 20261203150000_karya_foundation/migration.sql
- 20261203090000_moderation_actions/migration.sql
- ConsultationController
- setSupabaseDouble
- ReportingService
- recovery.service.ts
- Alert
- FinanceController
- 20261203173000_karya_submissions_disputes/migration.sql
- finance.service.ts
- consultation.controller.ts
- finance-rules.ts
- FinanceService
- .transition
- deploy-staging
- deploy-staging
- ConsultationService
- 20261203163000_karya_assignments/migration.sql
- networks
- environment
- cn
- deploy-staging.sh
- test-deploy-staging.sh
- formatIdr
- @testing-library/react
- 3.3 Rincian lengkap dan rubrik penerimaan per contoh pekerjaan
- education.service.ts
- storage.service.ts
- WBS 6.2 — Laporan E2E Playwright P0
- Laporan Latihan Backup/Restore Terenkripsi, Rollback Digest, Monitoring Uptime, dan Audit Biaya (WBS 6.4)
- post-detail.spec.tsx
- @nestjs/swagger
- .save
- Laporan Design QA (WBS 4.11), UAT Lintas Peran, Triase Bug, dan Release Checklist (WBS 6.3)
- 20261209173000_d038_consultation_and_messaging/migration.sql
- load-test-p0.mjs
- partner-workspace.spec.tsx
- ref_vitest
- keuangan-workspace.spec.tsx
- 20261204033000_finance_ledger/migration.sql
- 20261204204500_finance_debts_goals/migration.sql
- DashboardService
- consent-panel.spec.tsx
- legal-routes.spec.tsx
- (public)/page.tsx
- Token Desain Pulih
- Checklist Kesiapan Produksi, Review Migrasi, dan Scope Freeze (WBS 7.1)
- [slug]/page.tsx
- profile-form.tsx
- backup-and-restore-drill.sh
- ProtectedTestController
- getSupabaseBrowserClient
- 20261203050000_community_foundation/migration.sql
- .list
- @nestjs/common
- main.ts
- test-backup-and-restore-drill.sh
- vps-health-check.sh
- Aset Visual Pulih
- partner-workspace.spec.tsx
- eslint.config.mjs
- reporting-api.spec.tsx
- navigation.ts
- 20261209090000_reporting_lapor_judol/migration.sql
- finance/schema.ts
- help-directory.tsx
- consultation-rules.ts
- WBS 7.3 — Laporan Smoke Produksi Frontend
- WBS 7.6 — Walkthrough README sebagai pembaca luar
- 20261209140000_d036_payday_and_progressive_benefits/migration.sql
- app/layout.tsx
- ListNotificationsQueryDto
- 20261130150000_education_editorial/migration.sql
- "pulih_private"."posts"
- 20261201001500_recovery_checkins/migration.sql
- article-panel.spec.tsx
- pulih_private.notifications
- Rancangan WBS 4.7 (4.7.1) — F05 Keuangan: Ledger Transaksi IDR, Ownership, dan Summary
- payday-panel.spec.tsx
- "pulih_private"."idempotency_keys"
- report-workspace.spec.tsx

## God Nodes (most connected - your core abstractions)
1. `Button` - 191 edges
2. `@nestjs/common` - 139 edges
3. `react` - 108 edges
4. `Badge()` - 102 edges
5. `Roles()` - 90 edges
6. `next` - 87 edges
7. `cn()` - 87 edges
8. `LoadingState()` - 78 edges
9. `PrismaService` - 74 edges
10. `lucide-react` - 71 edges

## Surprising Connections (you probably didn't know these)
- `Tahap A untuk WBS 2.8` --references--> `AppModule`  [INFERRED]
  docs/superpowers/specs/2026-12-01-wbs-2-7-screening-design.md → apps/api/src/app.module.ts
- `Tahap B setelah G02` --references--> `ConsentService`  [INFERRED]
  docs/superpowers/specs/2026-12-01-wbs-2-7-screening-design.md → apps/api/src/modules/consent/consent.service.ts
- `1. Tujuan dan Batas Invarian Produk` --references--> `FinanceModule`  [INFERRED]
  docs/superpowers/specs/2026-12-04-wbs-4-8-finance-debts-goals-design.md → apps/api/src/modules/finance/finance.module.ts
- `Tujuan dan batas` --references--> `DashboardService`  [INFERRED]
  docs/superpowers/specs/2026-12-02-wbs-2-9-dashboard-design.md → apps/api/src/modules/recovery/dashboard.service.ts
- `2. E2E Playwright suite penuh lawan produksi` --references--> `hasE2ECredentials()`  [INFERRED]
  docs/release/wbs-7-3-production-smoke.md → apps/web/e2e/helpers.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Verified onboarding and consent document discovery** — docs_decisions_d025_onboarding_contract, docs_tdd_verified_profile_setup, docs_tdd_consent_document_catalog, docs_setup_consent_catalog_configuration [EXTRACTED 1.00]
- **WBS 2.1 editorial review revision protection and immutable reasons** — docs_tdd_article_independent_review_gate, docs_tdd_clinical_review_hold_and_attestation, docs_tdd_editorial_mutation_revision_check, docs_tdd_editorial_reason_history, apps_api_prisma_schema_articledecisionreason [EXTRACTED 1.00]
- **WBS 2.3 check-in idempotency local dates and note encryption** — docs_tdd_nyala_timezone_summary, docs_tdd_nyala_idempotent_revision, docs_tdd_nyala_note_encryption_rotation, docs_tdd_nyala_streak_provisional [EXTRACTED 1.00]
- **Design to implementation to release handoff chain** — docs_ui_ux_brief_handoff_flow, docs_setup_design_handoff, docs_ui_ux_brief_design_qa, agents_review_matrix [INFERRED 0.85]
- **Web App competition requirements (rulebooks, submission, judging, restrictions)** — docs_rulebook_general_rulebook, docs_rulebook_webapp_rulebook, docs_rulebook_webapp_submission_requirements, docs_rulebook_webapp_judging_criteria, docs_rulebook_webapp_work_restrictions [INFERRED 0.85]

## Communities (256 total, 64 thin omitted)

### Community 0 - "intervention.service.ts"
Cohesion: 0.05
Nodes (39): InterventionController, subject(), CreateInterventionSessionDto, CrisisReferralDto, InterventionSessionDto, InterventionSessionEnvelopeDto, InterventionSessionsListEnvelopeDto, InterventionSessionsMetaDto (+31 more)

### Community 1 - "web/package.json"
Cohesion: 0.09
Nodes (28): devDependencies, jsdom@^31.0.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/node@^20, @types/react@^19 (+20 more)

### Community 2 - "20261129110000_initial_foundation/migration.sql"
Cohesion: 0.22
Nodes (13): audit_logs_actor_id_idx, audit_logs_entity_type_entity_id_occurred_at_idx, consents_user_id_purpose_granted_at_idx, profiles_auth_user_id_key, profiles_username_lower_key, "pulih_private"."audit_logs", "pulih_private"."consents", "pulih_private"."profiles" (+5 more)

### Community 3 - "CI/CD release checklist and rollback"
Cohesion: 0.09
Nodes (22): Backend standards (NestJS, Prisma, Supabase), Definition of Ready and Definition of Done, Milestones M1-M5 and release gates, Optional tools: rtk and graphify, Security and privacy rules, Per-task workflow (understand, check, propose, wait, implement, test, report), Plan, report, and cross-role request templates, Testing strategy and critical test cases (+14 more)

### Community 4 - "API TypeScript Config"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 5 - "Root Workspace Manifest"
Cohesion: 0.08
Nodes (24): name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs (+16 more)

### Community 6 - "API Scripts"
Cohesion: 0.09
Nodes (21): devEngines, packageManager, engines, node, name, packageManager, name, onFail (+13 more)

### Community 7 - "Competition Rulebooks"
Cohesion: 0.09
Nodes (23): scripts, build, contracts:check, contracts:generate, db:generate, db:migrate, db:seed, db:seed:dev-education (+15 more)

### Community 8 - "Web TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 9 - "Public"
Cohesion: 0.20
Nodes (4): HealthController, HealthModule, HealthService, HealthStatus

### Community 10 - "reporting.service.ts"
Cohesion: 0.11
Nodes (34): GamblingReportSummaryItemDto, ALLOWED_TRANSITIONS, assertNoRawHtml(), buildSafeSummary(), canTransitionReportStatus(), computeTargetHash(), decryptReportField(), defangPlainTextUrls() (+26 more)

### Community 11 - "devDependencies"
Cohesion: 0.07
Nodes (40): author, description, devDependencies, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1, oxlint@^1.58.0 (+32 more)

### Community 12 - "devDependencies"
Cohesion: 0.12
Nodes (21): NestJS agent skills (.claude/skills, .agents/skills), Blocker: branch protection denied on private free-plan repo, Three competitions: CTF, UI/UX Design, Web Application, Discrepancy table between General and WebApp rulebooks, Finalist rules (top 10, waiting list 11-13, re-registration), Registration process (website, Twibbon, Midtrans payment, verification), General Rulebook TECHCOMFEST 2027, Competition schedule (Oct 2026 to Jan 2027) (+13 more)

### Community 13 - "Design Brief and Invariants"
Cohesion: 0.13
Nodes (16): description, devDependencies, typescript@^6.0.2, vitest@^4.1.2, exports, files, typescript, vitest (+8 more)

### Community 14 - "API Package Metadata"
Cohesion: 0.12
Nodes (14): exclude, extends, compilerOptions, declaration, isolatedModules, module, moduleResolution, outDir (+6 more)

### Community 15 - "Badge"
Cohesion: 0.03
Nodes (172): metadata, PartnerPage(), instant, JobDetailPage(), JobDetailPageProps, metadata, AssignmentDetailPage(), AssignmentDetailPageProps (+164 more)

### Community 16 - "Decision log (docs/decisions.md)"
Cohesion: 0.09
Nodes (21): Decision log (docs/decisions.md), D-002 to D-005 (GitHub identities, oxlint any=warn, F06 alignment, T07 test), WBS 1.7 database foundation and WBS 1.8 JWT auth and consent, WBS 1.5 monorepo scaffold (PR #3 and CI, 1.5 completed), CI GitHub Actions (WBS 1.12) needed for Linux verification, D-027 moves web from Vercel to standalone VPS hosting, Design tokens and Figma deliverables await team approval, Domain and HTTPS/WSS checks pending (+13 more)

### Community 17 - "pnpm Build Allowlist"
Cohesion: 0.11
Nodes (18): dependencies, class-validator@^0.15.1, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/swagger@^12.1.3, @prisma/adapter-pg@^7.10.1, @prisma/client@^7.10.1 (+10 more)

### Community 18 - "api/package.json"
Cohesion: 0.10
Nodes (39): 90-second demo and submission plan, F01 P0 Pulih articles and attributed original external summaries, F01 P1 verified-user article submissions after moderation readiness, F01 independent reviewer and professional review for clinical guidance, F01 Kenali Judol (education and calculator), F02 Ruang Cerita (text-only community feed), F03 Nyala (check-in, streaks, milestones), F04 Karya (paid work from verified partners) (+31 more)

### Community 19 - "steps"
Cohesion: 0.06
Nodes (30): concurrency, cancel-in-progress, group, if, name, runs-on, steps, timeout-minutes (+22 more)

### Community 20 - "community.service.ts"
Cohesion: 0.05
Nodes (56): CommunityWriteDisabledException, TooManyRequestsException, actor, actorOf(), CommunityController, CommunityRequest, requireIdempotencyKey(), BlockItemDto (+48 more)

### Community 21 - "DevOps and Release"
Cohesion: 0.13
Nodes (17): applyRevision(), auditTransition(), category, categoryId(), contentTextFields, editable(), editorDetail, EditorialActor (+9 more)

### Community 22 - "Nest CLI Config"
Cohesion: 0.22
Nodes (8): allowBuilds, esbuild, prisma, @prisma/engines, @scarf/scarf, sharp, unrs-resolver, packages

### Community 23 - "Shared Contract Types"
Cohesion: 0.25
Nodes (7): env, node, ignorePatterns, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 24 - "Definition of Done and Handoff"
Cohesion: 0.27
Nodes (11): AuditLog model, CheckinTrigger enum for predefined triggers, Consent model, DailyCheckin model with unique user and local date, PostgreSQL datasource, GamblingStatus enum NO YES SKIP, Profile model, ProfileStatus enum (+3 more)

### Community 25 - "Design system rules (tone, WCAG AA, undecided palette and fonts)"
Cohesion: 0.16
Nodes (12): Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main), Commit rules (atomic, no AI attribution), TECHCOMFEST 2027 rules affecting work, Pull request rules and description contents, Daily development and local addresses, Git flow (work branch, PR to develop, merge commit), Competition rules affecting design (25% UI/UX, no templates), Component list, variants, and screen states (+4 more)

### Community 26 - "Prisma Configuration"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 27 - "@nestjs/swagger"
Cohesion: 0.07
Nodes (35): ALLOW_CONSENT_SETUP, ALLOW_UNINITIALIZED, AllowConsentSetup(), AllowUninitialized(), OPTIONAL_AUTH, Public(), PUBLIC_ROUTE, REPORT_PROFILE_SETUP_REQUIRED (+27 more)

### Community 28 - "ModuleShellPage"
Cohesion: 0.33
Nodes (6): ProfessionalPage(), KonsultasiPage(), NotifikasiPage(), RecoveryPlanPage(), ModuleShellPage(), ModuleShellPageProps

### Community 30 - "users.controller.ts"
Cohesion: 0.05
Nodes (21): UsernameTakenException, BootstrapProfileDto, metadata, pipe, valid, metadata, pipe, UpdateProfileDto (+13 more)

### Community 31 - "RecordConsentDto"
Cohesion: 0.15
Nodes (12): ArchiveArticleDto, ArticlePageQuery, ArticleRevisionDto, ArticleSlugDto, ArticleSourceDto, CreateArticleDto, EditorialArticleQuery, PublicArticleQuery (+4 more)

### Community 32 - "auth-runtime.ts"
Cohesion: 0.06
Nodes (24): jose@^6.2.18, ProfileSetupRequiredException, AuthConfig, readAuthConfig(), valid, AuthGuard, setup(), AuthRuntime (+16 more)

### Community 33 - "Pulih Product Requirements Document v1.2"
Cohesion: 0.12
Nodes (21): Pulih Product Requirements Document v1.2, Actors and persona Andi, Brand identity and asset specs, TECHCOMFEST 2027 competition fit and rules, Design direction (warm calm editorial), Design token rules (WCAG AA, light theme first), PRD references R1 to R15, Figma handoff packages and Design Ready/Done (+13 more)

### Community 34 - "jeda-save-panel.tsx"
Cohesion: 0.09
Nodes (45): JedaPage(), metadata, UrgeLevelPicker(), SessionStatus, buildStaticCrisisReferral(), computeHighDistress(), CreateInterventionSessionPayload, CrisisReferral (+37 more)

### Community 36 - "consent.controller.ts"
Cohesion: 0.08
Nodes (41): AduanKonten and CekRekening official channels, F00 Akun dan privasi (foundation), F08 Lapor Judol (gambling reporting), Non-functional requirements NFR-01 to NFR-10, Audit log and consent records, Authentication flow (Supabase JWT verified in NestJS), Professional booking service, Database schema and ERD (+33 more)

### Community 37 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.9, lucide-react@^1.83.0, next@16.4.6, @pulih/contracts@workspace:*, @radix-ui/react-dialog@^1.3.1 (+16 more)

### Community 47 - "karya-api.ts"
Cohesion: 0.10
Nodes (29): KaryaPage(), metadata, JOB_PAGE_SIZE, KaryaSkill, SELF_DECLARED_SKILL_LEVELS, UpsertUserSkillInput, USER_SKILL_SOURCE_LABELS, UserSkill (+21 more)

### Community 50 - "route.ts"
Cohesion: 0.12
Nodes (25): ALLOWED_OTP_TYPES, applyCookies(), CallbackClientFactory, CallbackPaths, CallbackSupabaseClient, createCallbackClient(), exchangeCodeForSession(), GET() (+17 more)

### Community 51 - "Rencana pekerjaan"
Cohesion: 0.18
Nodes (10): 1. Kontrak dan konfigurasi, 2. Verifikasi JWT dan identitas, 3. Profil, role, dan ownership, 4. Consent dan audit, 5. Verifikasi dan handoff, Batas global, Fokus review, Keputusan untuk ditinjau (+2 more)

### Community 54 - "Roles"
Cohesion: 0.17
Nodes (3): PublishArticleDto, editorialActor(), EditorialController

### Community 55 - "moderation.service.ts"
Cohesion: 0.05
Nodes (44): communityRequestHash(), actorOf(), ModerationController, requireIdempotencyKey(), CommunityWriteFlagDto, CommunityWriteFlagEnvelopeDto, CreateSanctionDto, DismissReportDto (+36 more)

### Community 56 - "WBS 1.8: Autentikasi, otorisasi, dan consent"
Cohesion: 0.25
Nodes (7): Identitas dan akses, Kontrak API, Pendekatan verifikasi, Riwayat consent, Tes dan performa, Tujuan dan batas, WBS 1.8: Autentikasi, otorisasi, dan consent

### Community 57 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, dev, lint, start, test, test:e2e, typecheck

### Community 58 - "finance-crypto.ts"
Cohesion: 0.14
Nodes (22): activeKey(), decryptDebtCreditorAlias(), decryptFinanceNote(), decryptPaydayNote(), decryptScoped(), encryptDebtCreditorAlias(), encryptPaydayNote(), encryptScoped() (+14 more)

### Community 59 - "recovery/constants.ts"
Cohesion: 0.10
Nodes (36): zod@^4.6.7, CheckinFormProps, describeSaveError(), CHECKIN_TRIGGER_OPTIONS, CheckinEntry, CheckinSaveResponse, CheckinTrigger, EarnedMilestone (+28 more)

### Community 60 - "WBS 1.7: Fondasi database"
Cohesion: 0.33
Nodes (5): Bukti penerimaan, Data dan keamanan, Pendekatan, Tujuan dan batas, WBS 1.7: Fondasi database

### Community 61 - "Badge"
Cohesion: 0.12
Nodes (48): CheckInPage(), metadata, DashboardPage(), metadata, CrisisReferralCard(), CrisisReferralCardProps, CrisisReferralInfo, UnavailableState() (+40 more)

### Community 62 - "WBS 1.7 Implementation Plan"
Cohesion: 0.40
Nodes (4): Batas, Kondisi yang harus diselesaikan, Langkah, WBS 1.7 Implementation Plan

### Community 63 - "query-keys.ts"
Cohesion: 0.21
Nodes (15): ArticleCategoriesEnvelopeDto, ArticleCategoryDto, ArticleDecisionReasonDto, ArticlePageMetaDto, ArticleSummaryDto, EditorialArticleDto, EditorialArticleEnvelopeDto, EditorialArticlesEnvelopeDto (+7 more)

### Community 64 - "auth/schema.ts"
Cohesion: 0.07
Nodes (37): ConsentDocument, consentErrorNode(), ConsentEntry, ConsentPanel(), grant(), revoke(), submit(), ConsentPanelProps (+29 more)

### Community 65 - "F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine"
Cohesion: 0.17
Nodes (12): F01 P1 community editorial submissions with owner privacy, F01 admin submit review publish and archive endpoints, F01 article categories articles and substantive editor tracking schema, F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine, F01 independent editorial approval and clinical-review gate, F01 public list and slug detail expose only published articles, F01 publish checks reviewed revision and records audit atomically, WBS 2.1 holds clinical guidance and requires reviewer no-clinical-guidance attestation (+4 more)

### Community 70 - "app.setup.ts"
Cohesion: 0.05
Nodes (67): AppModule, API_PREFIX, configureApp(), parseCorsOrigins(), validationFields, ApiExceptionFilter, messages, ValidationException (+59 more)

### Community 71 - "2. Paket Fixture Data Sintetis Siap Pakai"
Cohesion: 0.10
Nodes (19): 0. Aturan Emas Data Uji dan Batas Cakupan, 1. Persona dan Akun Uji Sintetis per Peran, 2.1 Edukasi dan Kalkulator Dampak (`F01`), 2.2 Jeda (`F11`) dan Skrining Anonim (`F09`), 2.3 Check-in Harian Nyala (`F03`) dan Dashboard (`F10`), 2.4 Ruang Cerita dan Moderasi (`F02`, `F14`), 2.5 Karya Sandbox (`F04`, Gate G03), 2.6 Keuangan, Utang, Tujuan Dana, dan Guard Impor Karya (`F05`) (+11 more)

### Community 72 - "edukasi/page.tsx"
Cohesion: 0.13
Nodes (22): categories, detail, renderEdukasi(), summary, AnonymousScreeningBanner(), buildHref(), EdukasiPage(), EdukasiPageProps (+14 more)

### Community 73 - "education.service.ts"
Cohesion: 0.07
Nodes (13): pg@^8.23.1, client, roles, ArticleSummaryRow, categoryFields, EducationService, publicSummary(), summaryFields (+5 more)

### Community 75 - "ApiBearerAuth"
Cohesion: 0.50
Nodes (4): Article model, ArticleCategory model, ArticleDecisionReason immutable-by-runtime model, ArticleEditor model

### Community 76 - "dashboard.dto.ts"
Cohesion: 0.06
Nodes (30): class-transformer@^0.5.1, DashboardController, DashboardActionCode, dashboardActionCodes, DashboardActionDto, DashboardActionSource, dashboardActionSources, DashboardConsultationDto (+22 more)

### Community 77 - "api-staging"
Cohesion: 0.06
Nodes (38): container_name, cpus, env_file, environment, expose, image, init, logging (+30 more)

### Community 78 - "uptime-monitor.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, PROD_MONITOR_ENABLED, STAGING_MONITOR_ENABLED, jobs, probe, name (+12 more)

### Community 80 - "report-workspace.tsx"
Cohesion: 0.06
Nodes (59): LaporPage(), metadata, ALLOWED_REPORT_TRANSITIONS, CreateGamblingReportRequest, CreateGamblingReportResult, DESCRIPTION_MAX_LENGTH, FORWARDING_CHANNELS, GamblingReportCategory (+51 more)

### Community 84 - "Post"
Cohesion: 0.67
Nodes (3): Nyala frontend revision and idempotent retry integration handoff, Nyala migration tested on temporary PostgreSQL; Supabase dev and web smoke pending, WBS 2.3 Nyala check-in calendar summary and milestones handoff

### Community 85 - "with"
Cohesion: 0.12
Nodes (16): with, build-args, cache-from, cache-to, context, file, images, labels (+8 more)

### Community 86 - "app-shell.tsx"
Cohesion: 0.10
Nodes (33): AdminLayout(), metadata, AuthLayout(), metadata, metadata, PartnerLayout(), metadata, ProfessionalLayout() (+25 more)

### Community 87 - "index.ts"
Cohesion: 0.14
Nodes (19): DashboardData, DashboardWindowDays, accessToken(), fetchDashboardSummary(), shouldRetryDashboardQuery(), useDashboardSummary(), ApiClientError, apiRequest() (+11 more)

### Community 88 - "@nestjs/swagger"
Cohesion: 0.05
Nodes (27): ConsentController, view(), asDocument(), assertCurrentConsentVersion(), asVersion(), listOptionalConsentVersions(), listRequiredConsentDocuments(), OptionalConsentPurpose (+19 more)

### Community 89 - "reporting.controller.ts"
Cohesion: 0.13
Nodes (11): OptionalAuth(), extractClientIp(), optionalActor(), ReportingController, ReportingRequest, requireActor(), requireIdempotencyKey(), CreateGamblingReportEnvelopeDto (+3 more)

### Community 90 - "register-form.tsx"
Cohesion: 0.18
Nodes (24): LupaPasswordPage(), metadata, GoogleMark(), describedBy(), AuthErrorNotice(), AUTH_UNAVAILABLE_MESSAGE, AuthErrorContext, authErrorMessage() (+16 more)

### Community 91 - "CreateGamblingReportDto"
Cohesion: 0.17
Nodes (7): CreateGamblingReportDto, ListReportsQueryDto, ModerationReportsQueryDto, ReportEvidenceInputDto, SignReportEvidenceUploadDto, TransitionGamblingReportDto, trim()

### Community 100 - "Root README (Pulih)"
Cohesion: 0.10
Nodes (34): AGENTS.md (Pulih coding agent instructions), Common pnpm commands and Vitest/ESM rule, Farros: Project Lead and Backend Engineer, Frontend standards (Next.js, accessibility, tokens, mock data), Identify who is working (git config, branch, ask once), Iqbal: Frontend Engineer, Module map F00-F14 to NestJS modules, routes, tables, Pulih product context (five pillars, Recovery-to-Opportunity) (+26 more)

### Community 101 - "with"
Cohesion: 0.13
Nodes (15): with, cache-from, cache-to, context, file, images, labels, load (+7 more)

### Community 102 - "build-and-smoke"
Cohesion: 0.17
Nodes (12): name, permissions, runs-on, timeout-minutes, concurrency, cancel-in-progress, group, jobs (+4 more)

### Community 103 - "messaging.service.ts"
Cohesion: 0.05
Nodes (40): actorOf(), MessagingController, MessagingRequest, CONVERSATION_KINDS, CONVERSATION_STATUSES, ConversationEnvelopeDto, ConversationItemDto, ConversationListEnvelopeDto (+32 more)

### Community 104 - "Handoff: Farros (Project Lead, Backend)"
Cohesion: 0.06
Nodes (25): DebtStatus, Handoff: Farros (Project Lead, Backend), Pendekatan, Rancangan WBS 2.7.1 Kenali Diri, Tahap A untuk WBS 2.8, Tahap B setelah G02, Tujuan dan batas, Verifikasi dan handoff (+17 more)

### Community 105 - "karya.dto.ts"
Cohesion: 0.07
Nodes (54): AdminDisputeItemDto, AdminDisputesQueryDto, AdminDisputeTarget, adminDisputeTargets, AdminJobDecision, AdminJobDecisionDto, adminJobDecisions, AdminJobsQueryDto (+46 more)

### Community 106 - "karya.service.ts"
Cohesion: 0.05
Nodes (56): SignedUploadDto, ALLOWED_PAYMENT_PROOF_EXTENSIONS, ALLOWED_PAYMENT_PROOF_MIMES, ALLOWED_SAFE_EXTENSIONS, ALLOWED_SUBMISSION_MIMES, assertDeliverableRequirements(), assertFundingPublishInvariant(), buildPrivateObjectKey() (+48 more)

### Community 107 - "Button"
Cohesion: 0.08
Nodes (84): Button, ButtonProps, buttonVariants, Dialog, DialogClose, DialogContent, DialogDescription, DialogOverlay (+76 more)

### Community 108 - "consultation.service.ts"
Cohesion: 0.12
Nodes (19): appointmentInclude, AppointmentRow, ConsultationActor, LockedSlotRow, SlotRow, NotificationRequest, NotificationEnvelopeDto, NotificationItemDto (+11 more)

### Community 109 - "admin/constants.ts"
Cohesion: 0.05
Nodes (105): accessToken(), adminErrorMessage(), ArticleTransition, ArticleWriteInput, fetchPage(), invalidateAdmin(), PageResult, shouldRetryQuery() (+97 more)

### Community 110 - "Roles"
Cohesion: 0.18
Nodes (6): ClosePartnerJobDto, KaryaJobEnvelopeDto, PartnerProfileEnvelopeDto, actorOf(), PartnerController, requireIdempotencyKey()

### Community 111 - "caddy"
Cohesion: 0.22
Nodes (9): cpus, image, mem_limit, networks, ports, restart, security_opt, volumes (+1 more)

### Community 112 - "bootstrap-vps.sh"
Cohesion: 0.18
Nodes (19): cleanup_backup(), configure_firewall(), harden_ssh(), install_base_and_docker(), main(), merge_authorized_keys_file(), merge_authorized_keys_streams(), reload_sshd() (+11 more)

### Community 113 - "Ketentuan Layanan Pulih"
Cohesion: 0.17
Nodes (11): 10. Kontak pengelola, 1. Ruang lingkup dan status demo kompetisi, 2. Batas layanan (bukan layanan medis atau hukum), 3. Kelayakan usia dan akun pengguna, 4. Prinsip pemulihan dan larangan mekanisme manipulatif, 5. Ketentuan Karya, 6. Ketentuan buku catatan keuangan, 7. Aturan komunitas (Ruang Cerita) dan moderasi (+3 more)

### Community 114 - "api"
Cohesion: 0.20
Nodes (10): cpus, env_file, expose, image, init, mem_limit, networks, restart (+2 more)

### Community 115 - "Kebijakan Privasi Pulih"
Cohesion: 0.20
Nodes (9): 1. Status data sensitif dan cakupan demo kompetisi, 2. Data yang dikumpulkan dan tujuannya, 3. Siapa yang dapat melihat data kamu, 4. Keamanan dan penyimpanan data, 5. Penyedia layanan pihak ketiga yang digunakan, 6. Hak pengguna dan kendali persetujuan, 7. Penyimpanan dan penghapusan, 8. Perubahan kebijakan dan kontak (+1 more)

### Community 116 - "build-and-smoke"
Cohesion: 0.22
Nodes (9): name, permissions, runs-on, timeout-minutes, build-and-smoke, permissions, contents, packages (+1 more)

### Community 117 - ".getClient"
Cohesion: 0.13
Nodes (17): SlotUnavailableException, KaryaAssignmentItemDto, KaryaJobItemDto, decodeKaryaCursor(), encodeKaryaCursor(), fundingLabelOf(), karyaRequestHash(), parseRewardIdr() (+9 more)

### Community 118 - "finance-api.ts"
Cohesion: 0.05
Nodes (84): DEBT_STATUS_LABELS, DebtPayment, DebtProjection, FINANCE_TABS, FinanceCategory, FinanceCategorySummary, FinanceTab, FinancialGoal (+76 more)

### Community 119 - "community-workspace.tsx"
Cohesion: 0.06
Nodes (77): instant, metadata, PostDetailPage(), PostDetailPageProps, CeritaPage(), metadata, BlockListPanelProps, CommentActions() (+69 more)

### Community 120 - "steps"
Cohesion: 0.24
Nodes (10): steps, IMAGE_DIGEST, IMAGE_TAGS, steps, env, id, if, name (+2 more)

### Community 122 - "Panduan Docker, GHCR, dan Deploy VPS DEPA untuk API serta Web (WBS 1.11 dan WBS 1.12)"
Cohesion: 0.18
Nodes (10): 1. Catatan review CI existing (`.github/workflows/ci.yml`, D-012), 2. Alur build image Linux dan GHCR (`release-api.yml`), 3.1 Persiapan pertama kali di `/opt/pulih`, 3.2 Menjalankan rilis dan verifikasi, 3.3 Rollback cepat, 3. Langkah deploy dan rollback di VPS DEPA, 4.1 Lingkungan Staging Terpisah (`develop`) & Auto-Deploy (WBS 1.12), 4. Pipeline build & GHCR untuk `@pulih/web` (`release-web.yml`, D-027) (+2 more)

### Community 123 - "reporting.dto.ts"
Cohesion: 0.12
Nodes (18): CreateGamblingReportResultDto, GamblingReportDetailDto, GamblingReportSummaryListEnvelopeDto, ModerationGamblingReportItemDto, ModerationGamblingReportListEnvelopeDto, OfficialChannelCode, officialChannelCodes, OfficialReportChannelDto (+10 more)

### Community 128 - "screening-workspace.tsx"
Cohesion: 0.17
Nodes (17): metadata, SkriningPage(), CurrentScreeningInstrument, DEFAULT_SCREENING_REFERRAL, EMPHASIZED_SCREENING_REFERRAL, REFLECTION_QUESTIONS, ReflectionOption, ReflectionQuestion (+9 more)

### Community 129 - "AdminKaryaController"
Cohesion: 0.13
Nodes (8): actorOf(), AdminKaryaController, requireIdempotencyKey(), AdminDisputeEnvelopeDto, AdminDisputeListEnvelopeDto, AdminPartnerDecisionDto, KaryaJobListEnvelopeDto, PartnerListEnvelopeDto

### Community 130 - "lucide-react"
Cohesion: 0.09
Nodes (41): AdminPage(), ModerationPage(), ArticleNotFound(), KeuanganPage(), LaporanSayaPage(), metadata, EmptyState(), EmptyStateProps (+33 more)

### Community 131 - "web"
Cohesion: 0.22
Nodes (9): web, cpus, expose, image, init, mem_limit, networks, restart (+1 more)

### Community 132 - "env"
Cohesion: 0.22
Nodes (9): API_URL, IMAGE_DIGEST, IMAGE_TAGS, TARGET_ENV, VAR_API_URL, VAR_SOCKET_URL, VAR_SUPABASE_KEY, VAR_SUPABASE_URL (+1 more)

### Community 133 - "publish-ghcr"
Cohesion: 0.18
Nodes (11): publish-ghcr, image_ref, packages, environment, if, name, needs, outputs (+3 more)

### Community 134 - "services"
Cohesion: 0.40
Nodes (4): services, volumes, caddy_config, caddy_data

### Community 135 - "helpers.ts"
Cohesion: 0.20
Nodes (10): PROTECTED_ROUTES, E2E_EMAIL, E2E_PASSWORD, expectNoHorizontalOverflow(), hasE2ECredentials(), login(), PUBLIC_ROUTES, VIEWPORTS (+2 more)

### Community 136 - "publish-ghcr"
Cohesion: 0.25
Nodes (8): publish-ghcr, image_ref, if, name, needs, outputs, runs-on, timeout-minutes

### Community 137 - "on"
Cohesion: 0.25
Nodes (8): on, pull_request, push, workflow_dispatch, branches, paths, branches, paths

### Community 138 - "on"
Cohesion: 0.25
Nodes (8): on, pull_request, push, workflow_dispatch, branches, paths, branches, paths

### Community 139 - "Rencana Provisioning VPS DEPA, Firewall, DNS Cloudflare, dan Akses Tim (WBS 1.10)"
Cohesion: 0.25
Nodes (7): 1. Spesifikasi target VPS DEPA, 2. Kebijakan SSH dan dua maintainer berwenang, 3. Matriks port dan firewall (UFW), 4. Rencana Domain dan Cloudflare DNS, 5. Pemisahan environment dan kredensial, 6. Checklist bukti penyelesaian WBS 1.10, Rencana Provisioning VPS DEPA, Firewall, DNS Cloudflare, dan Akses Tim (WBS 1.10)

### Community 140 - "options"
Cohesion: 0.38
Nodes (7): logging, logging, driver, options, max-file, max-size, logging

### Community 141 - "Runbook Cutover Produksi, Operasional, Pemulihan Akses, dan Keberlanjutan Layanan (WBS 7.2 & WBS 7.7)"
Cohesion: 0.12
Nodes (16): 1. Prasyarat Wajib Sebelum Cutover Produksi (`WBS 7.2`), 2.1 Verifikasi DNS Cloudflare & Email Brevo (Pra-Cutover), 2.2 Verifikasi GitHub Actions Environment `production`, 2.3 Rilis `develop` -> `main` & Catat Digest Immutable, 2.4 Konfigurasi `/opt/pulih/api.env` & `/opt/pulih/.env` di VPS DEPA, 2. Langkah Eksekusi Cutover Produksi (`WBS 7.2`), 3.1 Rollback Cepat Container Web / API (Target <= 2 menit, teruji 8-9 detik di WBS 6.4), 3.2 Backup Terenkripsi & Restore Database Produksi (Teruji 26 detik vs RTO 2 jam di WBS 6.4) (+8 more)

### Community 142 - "steps"
Cohesion: 0.38
Nodes (7): steps, steps, id, if, name, run, uses

### Community 143 - "20261201013000_intervention_jeda/migration.sql"
Cohesion: 0.53
Nodes (5): intervention_sessions_user_id_created_at_id_idx, intervention_templates_one_approved_per_trigger_key, intervention_templates_trigger_code_version_key, "pulih_private"."intervention_sessions", "pulih_private"."intervention_templates"

### Community 144 - "depends_on"
Cohesion: 0.40
Nodes (5): condition, depends_on, api, web, condition

### Community 145 - "environment"
Cohesion: 0.50
Nodes (5): environment, HOSTNAME, NODE_ENV, PORT, environment

### Community 146 - "index.ts"
Cohesion: 0.11
Nodes (22): AuthenticatedProfileRow, ConsentEnvelopeDto, ConsentListEnvelopeDto, ConsentResponseDto, CONSENT_PURPOSES, ConsentMutationInput, metadataUsername(), PENDING (+14 more)

### Community 147 - "Onboarding and Education Implementation Plan"
Cohesion: 0.50
Nodes (3): 1. WBS 1.9 onboarding API, 2. WBS 2.1 editorial API, Onboarding and Education Implementation Plan

### Community 149 - "release-api.yml"
Cohesion: 0.33
Nodes (5): concurrency, cancel-in-progress, group, jobs, name

### Community 151 - "onboarding-flow.tsx"
Cohesion: 0.14
Nodes (27): metadata, OnboardingPage(), Checkbox, CheckboxProps, ApiErrorNotice(), ApiErrorNoticeProps, AuthApiErrorCode, AuthApiErrorContext (+19 more)

### Community 169 - "shell-mocks.ts"
Cohesion: 0.40
Nodes (4): DemoDashboardPreview, MOCK_DASHBOARD_PREVIEW, STATIC_JEDA_STEPS, StaticJedaStep

### Community 170 - "dashboard/constants.ts"
Cohesion: 0.13
Nodes (14): ACTION_SOURCE_LABELS, DashboardAction, DashboardActionCode, DashboardActionSource, DashboardConsultation, DashboardFinance, DashboardJeda, DashboardKarya (+6 more)

### Community 171 - "env"
Cohesion: 0.05
Nodes (37): cancel-in-progress, group, concurrency, environment, name, runs-on, steps, timeout-minutes (+29 more)

### Community 172 - "moderation/constants.ts"
Cohesion: 0.05
Nodes (76): AuditPanel(), AuditPanelProps, DecisionDialogProps, DismissDialogProps, AUDIT_ACTION_LABELS, AUDIT_ENTITY_TYPES, AUDIT_PAGE_SIZE, auditActionLabel() (+68 more)

### Community 173 - "seed-dev-education.mjs"
Cohesion: 0.17
Nodes (10): prisma@7.10.1, adminAccounts, client, emailDomain, ensureAdminAuthUsers(), findAuthUsersByEmail(), roles, seedArticles (+2 more)

### Community 174 - "KaryaController"
Cohesion: 0.15
Nodes (6): Roles(), ExampleController, actorOf(), KaryaController, requireIdempotencyKey(), KaryaAssignmentEnvelopeDto

### Community 175 - "20261203150000_karya_foundation/migration.sql"
Cohesion: 0.43
Nodes (7): jobs_partner_id_created_at_id_idx, jobs_status_deadline_at_id_idx, partners_status_created_at_id_idx, "pulih_private"."job_skill_requirements", "pulih_private"."jobs", "pulih_private"."partners", "pulih_private"."skills"

### Community 176 - "20261203090000_moderation_actions/migration.sql"
Cohesion: 0.70
Nodes (4): moderation_actions_moderator_id_created_at_idx, moderation_actions_report_id_idx, moderation_actions_target_type_target_id_created_at_idx, "pulih_private"."moderation_actions"

### Community 177 - "ConsultationController"
Cohesion: 0.22
Nodes (4): actorOf(), ConsultationController, requireIdempotencyKey(), AppointmentEnvelopeDto

### Community 178 - "setSupabaseDouble"
Cohesion: 0.14
Nodes (10): OAuthArgs, apiError(), DOCS, jsonResponse(), PROFILE, CATALOG, pathnameDouble, routerDouble (+2 more)

### Community 179 - "ReportingService"
Cohesion: 0.12
Nodes (10): extensionMatchesMime(), isObjectNotFoundError(), ReportSignedDownloadDto, decodeCursor(), encodeCursor(), isModeratorOrAdmin(), ReportingService, 1. Tujuan dan batas cakupan (+2 more)

### Community 180 - "recovery.service.ts"
Cohesion: 0.07
Nodes (26): calendarRange(), checkEditWindow(), civilDate(), datePattern, CheckinEntryDto, CheckinListEnvelopeDto, CheckinRangeDto, CheckinSaveDto (+18 more)

### Community 181 - "Alert"
Cohesion: 0.09
Nodes (39): nextConfig, AturUlangPasswordPage(), metadata, KonfirmasiEmailPage(), metadata, LoginPage(), metadata, metadata (+31 more)

### Community 182 - "FinanceController"
Cohesion: 0.22
Nodes (4): actorOf(), FinanceController, requireIdempotencyKey(), PaydayOverviewEnvelopeDto

### Community 183 - "20261203173000_karya_submissions_disputes/migration.sql"
Cohesion: 0.27
Nodes (11): job_disputes_assignment_id_created_at_idx, job_disputes_open_assignment_uidx, job_disputes_status_created_at_id_idx, job_payments_receiver_id_status_created_at_idx, job_reviews_reviewer_id_created_at_idx, job_submission_files_submission_id_id_idx, "pulih_private"."job_disputes", "pulih_private"."job_payments" (+3 more)

### Community 184 - "finance.service.ts"
Cohesion: 0.07
Nodes (64): FinanceRequest, CreateDebtDto, CreateFinancialGoalDto, CreateTransactionDto, DebtEnvelopeDto, DebtListEnvelopeDto, DebtPaymentActionEnvelopeDto, DebtPaymentActionResultDto (+56 more)

### Community 185 - "consultation.controller.ts"
Cohesion: 0.17
Nodes (11): ConsultationRequest, AppointmentListEnvelopeDto, AppointmentProfessionalSummaryDto, AvailabilitySlotEnvelopeDto, AvailabilitySlotListEnvelopeDto, CancelAppointmentDto, CreateAppointmentDto, CreateAvailabilitySlotDto (+3 more)

### Community 186 - "finance-rules.ts"
Cohesion: 0.10
Nodes (20): buildDefaultKaryaImportNote(), computeDebtProjection(), computeFinanceSummary(), computeGoalProgress(), DEBT_DEFICIT_SUPPORT_REFERRAL, DebtProjectionComputed, DebtProjectionInput, DecodedFinanceCursor (+12 more)

### Community 187 - "FinanceService"
Cohesion: 0.16
Nodes (12): encryptFinanceNote(), financeRequestHash(), DebtItemDto, FinancialGoalItemDto, PaydayOverviewDto, assertOccurredOnAllowed(), parsePositiveIdr(), sanitizeFinanceText() (+4 more)

### Community 188 - ".transition"
Cohesion: 0.12
Nodes (4): ModerationReportingController, requireIdempotencyKey(), requireModerator(), GamblingReportDetailEnvelopeDto

### Community 189 - "deploy-staging"
Cohesion: 0.22
Nodes (9): if, name, needs, secrets, uses, with, deploy-staging, image_ref (+1 more)

### Community 190 - "deploy-staging"
Cohesion: 0.22
Nodes (9): if, name, needs, secrets, uses, with, deploy-staging, image_ref (+1 more)

### Community 191 - "ConsultationService"
Cohesion: 0.25
Nodes (9): AppointmentItemDto, AvailabilitySlotItemDto, consultationRequestHash(), resolveSlotReleaseStatus(), sanitizeConsultationText(), ConsultationService, toAppointmentDto(), toSlotDto() (+1 more)

### Community 192 - "20261203163000_karya_assignments/migration.sql"
Cohesion: 0.53
Nodes (5): job_assignments_job_id_status_assigned_at_id_idx, job_assignments_worker_id_status_assigned_at_id_idx, job_status_events_assignment_id_created_at_id_idx, "pulih_private"."job_assignments", "pulih_private"."job_status_events"

### Community 193 - "networks"
Cohesion: 0.33
Nodes (6): networks, pulih_edge, pulih_internal, driver, name, driver

### Community 194 - "environment"
Cohesion: 0.40
Nodes (5): environment, API_DOMAIN, STAGING_API_DOMAIN, STAGING_WEB_DOMAIN, WEB_DOMAIN

### Community 195 - "cn"
Cohesion: 0.15
Nodes (14): BOUNDARIES, FiturPage(), metadata, NYALA_DAYS, NyalaWeekPreview(), PREVIEW_ROWS, SECONDARY_FEATURES, LEVELS (+6 more)

### Community 196 - "deploy-staging.sh"
Cohesion: 0.70
Nodes (4): rollback(), deploy-staging.sh script, update_env_image(), wait_healthy()

### Community 197 - "test-deploy-staging.sh"
Cohesion: 0.70
Nodes (4): assert_eq(), make_mock_docker(), setup_env(), test-deploy-staging.sh script

### Community 198 - "formatIdr"
Cohesion: 0.16
Nodes (11): CalculatorErrorField, CalculatorInput, CalculatorResult, MAX_FREQUENCY, MONTHS_PER_YEAR, GOAL_LABELS, LandingPillarsExplorer(), PillarCard (+3 more)

### Community 199 - "@testing-library/react"
Cohesion: 0.12
Nodes (12): API_MONEY_TEMPLATE, PENDING_POST, ACTIVE_SANCTION, SUMMARY, REPORT, isProtectedPath(), PROTECTED_PREFIXES, config (+4 more)

### Community 200 - "3.3 Rincian lengkap dan rubrik penerimaan per contoh pekerjaan"
Cohesion: 0.08
Nodes (24): 1.1 Kondisi aktual tim per 5 Desember 2026, 1.2 Keputusan operasional rilis lomba, 1.3 Checklist aktivasi mitra nyata (pasca-lomba atau bila mitra nyata tersedia), 1. Keputusan Gate G03 (Mitra Nyata vs Mode Sandbox), 2.1 Pekerjaan yang diizinkan, 2.2 Pekerjaan yang wajib ditolak, 2. Standar Kurasi Mitra dan Larangan Pekerjaan Karya, 3.1 Profil mitra sintetis acuan (+16 more)

### Community 201 - "education.service.ts"
Cohesion: 0.17
Nodes (3): articlePage(), articlePageBoundary(), EducationController

### Community 202 - "storage.service.ts"
Cohesion: 0.07
Nodes (20): ConsentService, active, expected, grantedAt, revokedAt, setup(), ObjectValidationOptions, readStorageConfig() (+12 more)

### Community 203 - "WBS 6.2 — Laporan E2E Playwright P0"
Cohesion: 0.18
Nodes (10): Berkas, Catatan, Jalankan ulang 7 Desember 2026 (consent privacy `2026-12-07-v2`), Lingkungan, Perbaikan selector saat run bersesi, Perintah dan hasil nyata, Privasi, WBS 6.2 — Laporan E2E Playwright P0 (+2 more)

### Community 204 - "Laporan Latihan Backup/Restore Terenkripsi, Rollback Digest, Monitoring Uptime, dan Audit Biaya (WBS 6.4)"
Cohesion: 0.18
Nodes (10): 1. Latihan Rollback & Roll-Forward Image GHCR Immutable di VPS DEPA, 2.1 Hasil Aktual Latihan Restore, 2.2 Temuan Nyata yang Diperbaiki Saat Latihan, 2. Latihan Backup Terenkripsi & Restore ke Database Uji Terisolasi, 3.1 Audit Kesehatan VPS DEPA (`infra/scripts/vps-health-check.sh`), 3.2 Konfigurasi Monitoring Uptime Eksternal Gratis, 3. Kondisi Resource VPS DEPA & Monitoring Uptime Eksternal, 4. Audit Biaya, Kuota, dan Keberlanjutan Layanan Sampai Final (27 Januari 2027) (+2 more)

### Community 205 - "post-detail.spec.tsx"
Cohesion: 0.17
Nodes (5): OPEN_STATUS, stubAuthenticatedUser(), CommunityStatus, OPEN_STATUS, stubAuthenticatedUser()

### Community 206 - "@nestjs/swagger"
Cohesion: 0.20
Nodes (4): SignedDownloadEnvelopeDto, SignedUploadEnvelopeDto, actorOf(), UploadsController

### Community 208 - "Laporan Design QA (WBS 4.11), UAT Lintas Peran, Triase Bug, dan Release Checklist (WBS 6.3)"
Cohesion: 0.20
Nodes (9): 1. Lingkungan & Akun Uji Sintetis, 2.1 Audit Responsif `360px` / `768px` / `1440px` — **51 / 51 Lulus (`0px` Overflow)**, 2.2 Audit Aksesibilitas & Desain Non-Pemicu (`Checklist 4.11.2`), 2. Design QA per Halaman & Audit Aksesibilitas (WBS `4.11` / `UAT-S02`), 3. Hasil Nyata UAT Lintas Peran (WBS `6.3`, `T00`..`T16`), 4. Rekap Sesi 5 Penguji Target (`Tester-01` sampai `Tester-05`), 5. Daftar Cacat & Triase Bug, 6. Verifikasi Gate Opsional & Release Checklist M4/M5 (+1 more)

### Community 209 - "20261209173000_d038_consultation_and_messaging/migration.sql"
Cohesion: 0.19
Nodes (16): appointments_active_slot_uidx, appointments_professional_id_created_at_id_idx, appointments_user_id_created_at_id_idx, availability_slots_professional_id_starts_at_id_idx, conversation_members_user_id_joined_at_idx, conversations_appointment_id_uidx, conversations_assignment_id_uidx, conversations_kind_updated_at_id_idx (+8 more)

### Community 210 - "load-test-p0.mjs"
Cohesion: 0.20
Nodes (8): authedReadEndpoints, baseUrl, durationSec, percentile(), publicEndpoints, results, runScenario(), vus

### Community 211 - "partner-workspace.spec.tsx"
Cohesion: 0.33
Nodes (4): errorResponse(), jsonResponse(), SKILLS, stubAuthenticatedUser()

### Community 212 - "ref_vitest"
Cohesion: 0.10
Nodes (11): APPEND_ONLY_NO_UPDATE_TABLES, EXPECTED_DELETE_ALLOWED_TABLES, IMMUTABLE_HISTORY_NO_DELETE_TABLES, renderDialog(), searchParams, searchParams, client, getSession (+3 more)

### Community 213 - "keuangan-workspace.spec.tsx"
Cohesion: 0.18
Nodes (9): Debt, FinanceSummary, FinanceTransaction, KaryaImportItem, baseFetch(), DEFICIT_SUMMARY, jsonResponse(), SANDBOX_IMPORT (+1 more)

### Community 214 - "20261204033000_finance_ledger/migration.sql"
Cohesion: 0.36
Nodes (9): "pulih_private"."transaction_categories", "pulih_private"."transactions", transaction_categories_system_code_uidx, transaction_categories_user_code_uidx, transaction_categories_user_id_direction_active_idx, transactions_active_source_uidx, transactions_replacement_of_uidx, transactions_user_id_occurred_on_created_at_id_idx (+1 more)

### Community 215 - "20261204204500_finance_debts_goals/migration.sql"
Cohesion: 0.31
Nodes (9): debt_payments_debt_id_paid_on_created_at_id_idx, debts_user_id_status_due_on_id_idx, financial_goals_user_id_status_created_at_id_idx, goal_allocations_goal_id_allocated_on_created_at_id_idx, goal_allocations_user_id_goal_id_voided_at_idx, "pulih_private"."debt_payments", "pulih_private"."debts", "pulih_private"."financial_goals" (+1 more)

### Community 216 - "DashboardService"
Cohesion: 0.25
Nodes (7): Handoff ke Iqbal (WBS 2.10), Kontrak API, Rancangan WBS 2.9.1 Dashboard Pemulihan (F10), Rencana verifikasi, Request, Response `200` (`{ data: DashboardDto }`), Tujuan dan batas

### Community 217 - "consent-panel.spec.tsx"
Cohesion: 0.48
Nodes (6): ACTIVE_RECORD, apiError(), jsonResponse(), startRevoke(), stubFetch(), switchFor()

### Community 218 - "legal-routes.spec.tsx"
Cohesion: 0.27
Nodes (10): KetentuanPage(), metadata, metadata, PrivasiPage(), LegalDocumentView(), LegalDocumentViewProps, LegalDocumentContent, LegalSection (+2 more)

### Community 219 - "(public)/page.tsx"
Cohesion: 0.21
Nodes (14): ETHICS_PILLARS, HERO_LINKS, HomePage(), LatestEducationSection(), RECOVERY_STAGES, SectionLabel(), ARTICLE_COVERS, ArticleCard() (+6 more)

### Community 220 - "Token Desain Pulih"
Cohesion: 0.29
Nodes (6): Catatan, Gerak, Radius dan spasi, Tipografi, Token Desain Pulih, Warna

### Community 221 - "Checklist Kesiapan Produksi, Review Migrasi, dan Scope Freeze (WBS 7.1)"
Cohesion: 0.29
Nodes (6): 1. Keputusan Region dan Status Database Produksi (`pulih-production`), 2. Inventaris 15 Migrasi Prisma yang Diaudit (Urutan Wajib), 3. Remediations Supabase Security Advisor (Wajib Sebelum Go-Live), 4. Scope Freeze, Feature Flags, dan Gate Keputusan (Submission 18 Des 2026), 5. Checklist Approval Rilis (`develop` -> `main`) dan Rollback, Checklist Kesiapan Produksi, Review Migrasi, dan Scope Freeze (WBS 7.1)

### Community 222 - "[slug]/page.tsx"
Cohesion: 0.26
Nodes (10): ArticlePage(), ArticlePageProps, generateMetadata(), instant, ArticleBody(), ArticleBodyProps, SourcesList(), SourcesListProps (+2 more)

### Community 223 - "profile-form.tsx"
Cohesion: 0.18
Nodes (13): metadata, PengaturanPage(), applyFieldErrors(), ALLOWED, Form, FIELDS, getAccessToken(), ProfileForm() (+5 more)

### Community 224 - "backup-and-restore-drill.sh"
Cohesion: 0.60
Nodes (3): normalize_pg_url(), backup-and-restore-drill.sh script, usage()

### Community 226 - "getSupabaseBrowserClient"
Cohesion: 0.31
Nodes (8): OnboardingSignOutButton(), handleSignOut(), SessionControls(), signOut(), SessionControlsProps, clearPrivateQueryCache(), QueryScope, @tanstack/react-query

### Community 227 - "20261203050000_community_foundation/migration.sql"
Cohesion: 0.19
Nodes (15): bookmarks_user_id_created_at_idx, comments_author_id_created_at_idx, comments_post_id_status_created_at_id_idx, content_reports_open_comment_uidx, content_reports_open_post_uidx, "pulih_private"."bookmarks", "pulih_private"."comments", "pulih_private"."content_reports" (+7 more)

### Community 229 - "@nestjs/common"
Cohesion: 0.09
Nodes (18): AuthModule, CommunityModule, ConsentModule, ConsultationModule, EducationModule, FinanceModule, InterventionModule, KaryaModule (+10 more)

### Community 230 - "main.ts"
Cohesion: 0.39
Nodes (6): API_DOCS_PATH, createApiDocument(), setupApiDocs(), shouldServeApiDocs(), bootstrap(), @nestjs/core

### Community 233 - "Aset Visual Pulih"
Cohesion: 0.25
Nodes (7): Aset Visual Pulih, Catatan, Ikon, Ilustrasi, Merek, Merek pihak ketiga, Tipografi

### Community 234 - "partner-workspace.spec.tsx"
Cohesion: 0.10
Nodes (19): BASE_DASHBOARD, stubAuthenticatedUser(), errorResponse(), jsonResponse(), stubAuthenticatedUser(), stubAuthenticatedUser(), stubAuthenticatedUser(), SKILLS (+11 more)

### Community 235 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 236 - "reporting-api.spec.tsx"
Cohesion: 0.14
Nodes (7): USER, ACTIVE_SUMMARY, EMPTY_SUMMARY, stubAuthenticatedUser(), CREATE_INPUT, REPORT, queryKeys

### Community 237 - "navigation.ts"
Cohesion: 0.19
Nodes (10): AppShellProps, ICON_MAP, CROSS_WORKSPACE_HREFS, getMobilePrimaryNav(), getNavItemsForRole(), NavIconKey, NavItem, PUBLIC_NAV_ITEMS (+2 more)

### Community 238 - "20261209090000_reporting_lapor_judol/migration.sql"
Cohesion: 0.31
Nodes (10): gambling_reports_guest_idempotency_key_uidx, gambling_reports_guest_token_hash_uidx, gambling_reports_reporter_id_created_at_id_idx, gambling_reports_status_created_at_id_idx, gambling_reports_target_hash_idx, "pulih_private"."gambling_reports", "pulih_private"."report_evidences", "pulih_private"."report_status_histories" (+2 more)

### Community 239 - "finance/schema.ts"
Cohesion: 0.18
Nodes (13): isValidIsoDate(), debtFormSchema(), DebtFormValues, debtPaymentFormSchema(), DebtPaymentFormValues, goalAllocationFormSchema(), GoalAllocationFormValues, GoalFormValues (+5 more)

### Community 240 - "help-directory.tsx"
Cohesion: 0.20
Nodes (11): BantuanPage(), metadata, CHANNEL_ACTIONS, HelpDirectory(), hostOf(), OFFICIAL_HELP_CHANNELS, OfficialHelpChannel, PRACTICAL_FIRST_STEPS (+3 more)

### Community 241 - "consultation-rules.ts"
Cohesion: 0.36
Nodes (9): activeKey(), CONSULTATION_NON_CLINICAL_NOTICE, CONSULTATION_SANDBOX_NOTICE, decryptAppointmentNote(), encryptAppointmentNote(), noteAad(), seal(), unseal() (+1 more)

### Community 242 - "WBS 7.3 — Laporan Smoke Produksi Frontend"
Cohesion: 0.12
Nodes (15): 1. Lingkungan, 2. E2E Playwright suite penuh lawan produksi, 3. Matriks rute tamu (GET anonim, redirect manual), 4. Pemeriksaan shell publik dengan peramban sungguhan, 5. Tangkapan layar data nyata-aplikasi (tanpa data pribadi), 6. Temuan, 7. Yang belum tercakup, 8. Kesimpulan (+7 more)

### Community 243 - "WBS 7.6 — Walkthrough README sebagai pembaca luar"
Cohesion: 0.22
Nodes (8): 1. Perintah `pnpm test:e2e` hanya menjalankan tes API, bukan tes web, 2. Modul F00 masih memakai kata "nama samaran", 3. Placeholder video demo masih kosong, Kesimpulan, Klaim yang terbukti benar, Temuan, WBS 7.6 — Walkthrough README sebagai pembaca luar, Yang tidak bisa diverifikasi dari README saja

### Community 244 - "20261209140000_d036_payday_and_progressive_benefits/migration.sql"
Cohesion: 0.36
Nodes (7): payday_check_completions_user_id_cycle_month_idx, payday_plan_items_plan_id_active_sort_order_id_idx, "pulih_private"."payday_check_completions", "pulih_private"."payday_plan_items", "pulih_private"."payday_plans", "pulih_private"."user_skills", user_skills_skill_id_level_idx

### Community 245 - "app/layout.tsx"
Cohesion: 0.36
Nodes (5): metadata, plusJakartaSans, RootLayout(), makeQueryClient(), QueryProvider()

### Community 247 - "20261130150000_education_editorial/migration.sql"
Cohesion: 0.36
Nodes (9): article_categories_slug_key, articles_category_id_status_published_at_id_idx, articles_slug_key, articles_status_created_at_id_idx, articles_status_published_at_id_idx, "pulih_private"."article_categories", "pulih_private"."article_decision_reasons", "pulih_private"."article_editors" (+1 more)

### Community 248 - ""pulih_private"."posts""
Cohesion: 0.31
Nodes (8): posts_author_id_created_at_id_idx, posts_status_created_at_id_idx, "pulih_private"."posts", circle_members_user_id_joined_at_idx, circles_active_slug_idx, posts_circle_id_status_created_at_id_idx, "pulih_private"."circle_members", "pulih_private"."circles"

### Community 249 - "20261201001500_recovery_checkins/migration.sql"
Cohesion: 0.47
Nodes (5): daily_checkins_user_id_local_date_key, milestones_code_key, "pulih_private"."daily_checkins", "pulih_private"."milestones", "pulih_private"."user_milestones"

### Community 250 - "article-panel.spec.tsx"
Cohesion: 0.33
Nodes (4): CATEGORY, DETAIL, SUMMARY, EditorialArticle

### Community 251 - "pulih_private.notifications"
Cohesion: 0.60
Nodes (3): notifications_recipient_created_idx, notifications_recipient_unread_idx, pulih_private.notifications

### Community 252 - "Rancangan WBS 4.7 (4.7.1) — F05 Keuangan: Ledger Transaksi IDR, Ownership, dan Summary"
Cohesion: 0.40
Nodes (4): TransactionSourceType, 2. Skema Database (`20261204033000_finance_ledger`), 4. Strategi Pengujian, Rancangan WBS 4.7 (4.7.1) — F05 Keuangan: Ledger Transaksi IDR, Ownership, dan Summary

## Knowledge Gaps
- **118 isolated node(s):** `RFC-3339`, `RFC-3339`, `Jeda public approved templates, non-clinical scope and crisis referral`, `Jeda public static fallback when API unavailable`, `InterventionSession linked to profile, template and consent` (+113 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1740 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **64 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `intervention.service.ts`, `Public`, `reporting.service.ts`, `devDependencies`, `pnpm Build Allowlist`, `community.service.ts`, `DevOps and Release`, `@nestjs/swagger`, `users.controller.ts`, `auth-runtime.ts`, `recovery.service.ts`, `moderation.service.ts`, `finance.service.ts`, `consultation.controller.ts`, `finance-rules.ts`, `finance-crypto.ts`, `app.setup.ts`, `education.service.ts`, `storage.service.ts`, `dashboard.dto.ts`, `@nestjs/swagger`, `reporting.controller.ts`, `main.ts`, `messaging.service.ts`, `karya.service.ts`, `consultation.service.ts`, `consultation-rules.ts`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **What connects `RFC-3339`, `RFC-3339`, `Jeda public approved templates, non-clinical scope and crisis referral` to the rest of the system?**
  _118 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `intervention.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05432098765432099 - nodes in this community are weakly interconnected._
- **Why does `Roles()` connect `KaryaController` to `intervention.service.ts`, `AdminKaryaController`, `community.service.ts`, `@nestjs/swagger`, `users.controller.ts`, `ConsultationController`, `Roles`, `moderation.service.ts`, `FinanceController`, `consultation.controller.ts`, `finance.service.ts`, `.transition`, `app.setup.ts`, `dashboard.dto.ts`, `@nestjs/swagger`, `.save`, `@nestjs/swagger`, `reporting.controller.ts`, `ProtectedTestController`, `.list`, `messaging.service.ts`, `consultation.service.ts`, `Roles`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09425287356321839 - nodes in this community are weakly interconnected._
- **Why does `Handoff: Farros (Project Lead, Backend)` connect `Handoff: Farros (Project Lead, Backend)` to `Root README (Pulih)`, `devDependencies`, `Decision log (docs/decisions.md)`, `ReportingService`, `DashboardService`, `Rancangan WBS 4.7 (4.7.1) — F05 Keuangan: Ledger Transaksi IDR, Ownership, dan Summary`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Should `CI/CD release checklist and rollback` be split into smaller, more focused modules?**
  _Cohesion score 0.08666666666666667 - nodes in this community are weakly interconnected._