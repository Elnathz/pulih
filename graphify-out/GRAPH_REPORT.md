# Graph Report - lepas  (2026-12-04)

## Corpus Check
- 378 files · ~195,645 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 19 file(s) not represented in the graph (top: (none) 11, .example 5, .toml 1)

## Summary
- 3165 nodes · 7912 edges · 214 communities (137 shown, 77 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 244 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3df7269e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- PRD and TDD Product Design
- web/package.json
- 20261129110000_initial_foundation/migration.sql
- Product invariants (non-negotiable)
- API TypeScript Config
- Root Workspace Manifest
- API Scripts
- Competition Rulebooks
- Web TypeScript Config
- health.controller.ts
- Decision log (docs/decisions.md)
- devDependencies
- devDependencies
- Design Brief and Invariants
- API Package Metadata
- recovery.service.ts
- Setup and Bootstrap Guide
- pnpm Build Allowlist
- api/package.json
- steps
- community.service.ts
- DevOps and Release
- Nest CLI Config
- Shared Contract Types
- Definition of Done and Handoff
- Per-task workflow (understand, check, propose, wait, implement, test, report)
- Prisma Configuration
- @nestjs/swagger
- ModuleShellPage
- D-013 private schema and development database integration tests
- .bootstrap
- RecordConsentDto
- auth-runtime.ts
- Pulih Product Requirements Document v1.2
- constants.ts
- generate-contracts.mjs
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
- app/layout.tsx
- Profile auth_user_id references Supabase auth.users with restricted deletion
- Prisma migration deploy and idempotent role seed commands
- ref_vitest
- Rencana pekerjaan
- Roles
- moderation.service.ts
- WBS 1.8: Autentikasi, otorisasi, dan consent
- scripts
- education.service.ts
- eslint.config.mjs
- WBS 1.7: Fondasi database
- dashboard-workspace.tsx
- WBS 1.7 Implementation Plan
- query-keys.ts
- onboarding-flow.tsx
- F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine
- D-014 separate pulih_runtime login and migration credentials
- WBS 1.7 private schema migration and runtime role in development
- Opt-in database integration tests with rollback in dev
- Private schema pulih_private and limited pulih_runtime database role
- app.setup.ts
- profile-form.tsx
- edukasi/page.tsx
- consent.service.ts
- Nyala migration and smoke on Supabase dev; real JWT and web integration pending
- ApiBearerAuth
- dashboard.dto.ts
- api-staging
- getSupabaseBrowserClient
- ApiTags
- checkin-form.tsx
- Controller
- Get
- HttpCode
- Post
- with
- DashboardController
- index.ts
- @nestjs/swagger
- auth-routes.spec.tsx
- auth/schema.ts
- cn
- D-022 Opt-in concurrent consent tests with temporary committed synthetic fixtures
- D-015 One active consent per purpose and explicit atomic version replacement
- D-016 Bootstrap conflicting data returns 409; profile update excludes roles
- D-017 Consent purposes and server-configured current document versions
- D-018 Revoke consent by ID to prevent stale action revoking a new grant
- D-019 Active terms and privacy required with setup exceptions
- D-020 Client-generated consent ID reused for retries
- F06 real booking and credentials require verified provider and operational readiness
- settings-tabs.tsx
- with
- build-and-smoke
- .save
- @nestjs/common
- karya.dto.ts
- karya.service.ts
- dialog.tsx
- recovery.dto.ts
- PutCheckinDto
- Roles
- caddy
- bootstrap-vps.sh
- Ketentuan Layanan Pulih
- api
- Kebijakan Privasi Pulih
- build-and-smoke
- .getClient
- CreatePartnerJobDto
- main.ts
- steps
- Jeda public approved templates, non-clinical scope and crisis referral
- Panduan Docker, GHCR, dan Deploy VPS DEPA untuk API serta Web (WBS 1.11 dan WBS 1.12)
- seed-dev-education.mjs
- InterventionSession linked to profile, template and consent
- Docker build context excludes secrets and generated artifacts
- Compose image, domain and API environment template
- Vercel uploads exclude backend source and secrets
- screening-workspace.tsx
- AdminKaryaController
- profile-form.tsx
- web
- env
- publish-ghcr
- services
- DashboardService
- publish-ghcr
- on
- on
- Rencana Provisioning VPS DEPA, Firewall, DNS Cloudflare, dan Akses Tim (WBS 1.10)
- options
- Rancangan WBS 2.7.1 Kenali Diri
- steps
- 20261201013000_intervention_jeda/migration.sql
- depends_on
- environment
- F01 Kenali Judol (education and calculator)
- Onboarding and Education Implementation Plan
- WBS 2.3 Nyala Backend Implementation Plan
- release-api.yml
- Rancangan WBS 3.1.1 Ruang Cerita (F02) dan Kill Switch Moderasi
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
- api/package.json
- applyFieldErrors
- KaryaController
- 20261203150000_karya_foundation/migration.sql
- 20261203090000_moderation_actions/migration.sql
- vitest.config.mts
- ProtectedTestController
- users.service.ts
- Rancangan WBS 4.1 Karya Foundation — Partner Verification, Funding Review, Job Draft & Publish (F04)
- format.ts
- BootstrapProfileDto
- 20261203173000_karya_submissions_disputes/migration.sql
- UpdateProfileDto
- legal-routes.spec.tsx
- consent-panel.tsx
- ExampleController
- recovery-note.ts
- deploy-staging
- deploy-staging
- users.controller.ts
- 20261203163000_karya_assignments/migration.sql
- networks
- environment
- Rancangan WBS 4.3 (F04 Karya: Submission Versi, Review, Revisi Terbatas, dan Dispute)
- deploy-staging.sh
- test-deploy-staging.sh
- @nestjs/schematics@^12.0.0
- vitest@^4.1.2

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 90 edges
2. `Button` - 76 edges
3. `cn()` - 67 edges
4. `next` - 58 edges
5. `react` - 55 edges
6. `Roles()` - 51 edges
7. `Badge()` - 48 edges
8. `PrismaService` - 47 edges
9. `KaryaService` - 43 edges
10. `Card()` - 36 edges

## Surprising Connections (you probably didn't know these)
- `Tahap B setelah G02` --references--> `ConsentService`  [INFERRED]
  docs/superpowers/specs/2026-12-01-wbs-2-7-screening-design.md → apps/api/src/modules/consent/consent.service.ts
- `Tahap A untuk WBS 2.8` --references--> `AppModule`  [INFERRED]
  docs/superpowers/specs/2026-12-01-wbs-2-7-screening-design.md → apps/api/src/app.module.ts
- `Cakupan WBS 4.2 (Deliverable 4.2.1)` --references--> `KaryaController`  [INFERRED]
  docs/superpowers/specs/2026-12-03-wbs-4-2-karya-claim-design.md → apps/api/src/modules/karya/karya.controller.ts
- `Cakupan` --references--> `PostItemDto`  [INFERRED]
  docs/superpowers/specs/2026-12-03-wbs-3-2-moderation-design.md → apps/api/src/modules/community/community.dto.ts
- `Arsitektur dan keamanan` --references--> `PrismaService`  [INFERRED]
  docs/superpowers/specs/2026-12-02-wbs-2-9-dashboard-design.md → apps/api/src/modules/database/prisma.service.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Verified onboarding and consent document discovery** — docs_decisions_d025_onboarding_contract, docs_tdd_verified_profile_setup, docs_tdd_consent_document_catalog, docs_setup_consent_catalog_configuration [EXTRACTED 1.00]
- **WBS 2.1 editorial review revision protection and immutable reasons** — docs_tdd_article_independent_review_gate, docs_tdd_clinical_review_hold_and_attestation, docs_tdd_editorial_mutation_revision_check, docs_tdd_editorial_reason_history, apps_api_prisma_schema_articledecisionreason [EXTRACTED 1.00]
- **WBS 2.3 check-in idempotency local dates and note encryption** — docs_tdd_nyala_timezone_summary, docs_tdd_nyala_idempotent_revision, docs_tdd_nyala_note_encryption_rotation, docs_tdd_nyala_streak_provisional [EXTRACTED 1.00]
- **Design to implementation to release handoff chain** — docs_ui_ux_brief_handoff_flow, docs_setup_design_handoff, docs_ui_ux_brief_design_qa, agents_review_matrix [INFERRED 0.85]
- **Web App competition requirements (rulebooks, submission, judging, restrictions)** — docs_rulebook_general_rulebook, docs_rulebook_webapp_rulebook, docs_rulebook_webapp_submission_requirements, docs_rulebook_webapp_judging_criteria, docs_rulebook_webapp_work_restrictions [INFERRED 0.85]

## Communities (214 total, 77 thin omitted)

### Community 0 - "PRD and TDD Product Design"
Cohesion: 0.06
Nodes (34): InterventionController, InterventionRequest, subject(), CreateInterventionSessionDto, InterventionSessionDto, InterventionSessionEnvelopeDto, InterventionSessionsListEnvelopeDto, InterventionSessionsMetaDto (+26 more)

### Community 1 - "web/package.json"
Cohesion: 0.11
Nodes (24): devDependencies, jsdom@^31.0.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/node@^20, @types/react@^19 (+16 more)

### Community 2 - "20261129110000_initial_foundation/migration.sql"
Cohesion: 0.06
Nodes (47): audit_logs_actor_id_idx, audit_logs_entity_type_entity_id_occurred_at_idx, consents_user_id_purpose_granted_at_idx, profiles_auth_user_id_key, profiles_username_lower_key, "pulih_private"."audit_logs", "pulih_private"."consents", "pulih_private"."profiles" (+39 more)

### Community 3 - "Product invariants (non-negotiable)"
Cohesion: 0.07
Nodes (29): Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main), Common pnpm commands and Vitest/ESM rule, Commit rules (atomic, no AI attribution), TECHCOMFEST 2027 rules affecting work, Definition of Ready and Definition of Done, Frontend standards (Next.js, accessibility, tokens, mock data), Module map F00-F14 to NestJS modules, routes, tables, Pull request rules and description contents (+21 more)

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

### Community 9 - "health.controller.ts"
Cohesion: 0.20
Nodes (4): HealthController, HealthModule, HealthService, HealthStatus

### Community 10 - "Decision log (docs/decisions.md)"
Cohesion: 0.09
Nodes (32): AGENTS.md (Pulih coding agent instructions), Farros: Project Lead and Backend Engineer, Identify who is working (git config, branch, ask once), Iqbal: Frontend Engineer, Review matrix (who reviews which change type), Satria: UI/UX Designer and DevOps, @pulih/web (Next.js frontend), Web scaffold status (WBS 1.6 pending) (+24 more)

### Community 11 - "devDependencies"
Cohesion: 0.10
Nodes (21): devDependencies, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/testing@^12.0.1, oxlint@^1.58.0, oxlint-tsgolint@^7.0.2001, prettier@^3.4.2, prisma@7.10.1 (+13 more)

### Community 12 - "devDependencies"
Cohesion: 0.18
Nodes (17): Three competitions: CTF, UI/UX Design, Web Application, Discrepancy table between General and WebApp rulebooks, Finalist rules (top 10, waiting list 11-13, re-registration), Registration process (website, Twibbon, Midtrans payment, verification), General Rulebook TECHCOMFEST 2027, Competition schedule (Oct 2026 to Jan 2027), SDG 3, 8, 16 alignment, Team eligibility (max 3 members, same institution, one competition) (+9 more)

### Community 13 - "Design Brief and Invariants"
Cohesion: 0.13
Nodes (16): description, devDependencies, typescript@^6.0.2, vitest@^4.1.2, exports, files, typescript, vitest (+8 more)

### Community 14 - "API Package Metadata"
Cohesion: 0.12
Nodes (14): exclude, extends, compilerOptions, declaration, isolatedModules, module, moduleResolution, outDir (+6 more)

### Community 15 - "recovery.service.ts"
Cohesion: 0.25
Nodes (11): calendarRange(), checkEditWindow(), civilDate(), dateLabel(), localToday(), readSummary(), RecoveryActor, RecoveryService (+3 more)

### Community 16 - "Setup and Bootstrap Guide"
Cohesion: 0.12
Nodes (16): NestJS agent skills (.claude/skills, .agents/skills), app.setup.ts shared prefix and CORS setup, @pulih/api (NestJS backend), Blocker: branch protection denied on private free-plan repo, WBS 1.7 database foundation and WBS 1.8 JWT auth and consent, AI usage policy (allowed with accountability for data security and code), Work restrictions (no templates, no website builders, no SARA/porn/promotion), API health endpoint and Swagger docs (+8 more)

### Community 17 - "pnpm Build Allowlist"
Cohesion: 0.12
Nodes (17): dependencies, class-validator@^0.15.1, @nestjs/common@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/swagger@^12.1.3, @prisma/adapter-pg@^7.10.1, @prisma/client@^7.10.1, @pulih/contracts@workspace:* (+9 more)

### Community 18 - "api/package.json"
Cohesion: 0.11
Nodes (36): 90-second demo and submission plan, F02 Ruang Cerita (text-only community feed), F03 Nyala (check-in, streaks, milestones), F04 Karya (paid work from verified partners), F05 Pemulihan keuangan, F06 Bantuan dan konsultasi, F06 P1 proposed pilot offers optional introductory and paid sessions, F06 professional registration practice scope and clinic affiliation verification (+28 more)

### Community 19 - "steps"
Cohesion: 0.06
Nodes (30): concurrency, cancel-in-progress, group, if, name, runs-on, steps, timeout-minutes (+22 more)

### Community 20 - "community.service.ts"
Cohesion: 0.05
Nodes (51): CommunityWriteDisabledException, TooManyRequestsException, actorOf(), CommunityController, CommunityRequest, requireIdempotencyKey(), BlockItemDto, BlockListEnvelopeDto (+43 more)

### Community 21 - "DevOps and Release"
Cohesion: 0.15
Nodes (15): applyRevision(), auditTransition(), category, categoryId(), contentTextFields, editable(), editorDetail, EditorialRow (+7 more)

### Community 22 - "Nest CLI Config"
Cohesion: 0.22
Nodes (8): allowBuilds, esbuild, prisma, @prisma/engines, @scarf/scarf, sharp, unrs-resolver, packages

### Community 23 - "Shared Contract Types"
Cohesion: 0.25
Nodes (7): env, node, ignorePatterns, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 24 - "Definition of Done and Handoff"
Cohesion: 0.27
Nodes (11): AuditLog model, CheckinTrigger enum for predefined triggers, Consent model, DailyCheckin model with unique user and local date, PostgreSQL datasource, GamblingStatus enum NO YES SKIP, Profile model, ProfileStatus enum (+3 more)

### Community 25 - "Per-task workflow (understand, check, propose, wait, implement, test, report)"
Cohesion: 0.11
Nodes (17): Backend standards (NestJS, Prisma, Supabase), Milestones M1-M5 and release gates, Optional tools: rtk and graphify, Security and privacy rules, Per-task workflow (understand, check, propose, wait, implement, test, report), Plan, report, and cross-role request templates, Testing strategy and critical test cases, User roles (Guest, User, Partner, Professional, Moderator, Admin) (+9 more)

### Community 26 - "Prisma Configuration"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 27 - "@nestjs/swagger"
Cohesion: 0.09
Nodes (17): @nestjs/core@^12.0.1, ALLOW_CONSENT_SETUP, ALLOW_UNINITIALIZED, Public(), PUBLIC_ROUTE, REPORT_PROFILE_SETUP_REQUIRED, REQUIRED_ROLES, AuthGuard (+9 more)

### Community 28 - "ModuleShellPage"
Cohesion: 0.15
Nodes (13): AdminPage(), ModerationPage(), PartnerPage(), ProfessionalPage(), CeritaPage(), KaryaPage(), KaryaSayaPage(), KeuanganPage() (+5 more)

### Community 31 - "RecordConsentDto"
Cohesion: 0.13
Nodes (14): ArchiveArticleDto, ArticlePageQuery, ArticleRevisionDto, ArticleSlugDto, ArticleSourceDto, CreateArticleDto, EditorialArticleQuery, PublicArticleQuery (+6 more)

### Community 32 - "auth-runtime.ts"
Cohesion: 0.09
Nodes (10): jose@^6.2.18, ProfileSetupRequiredException, AuthConfig, readAuthConfig(), valid, AuthRuntime, EmailVerifier, JwtVerificationConfig (+2 more)

### Community 33 - "Pulih Product Requirements Document v1.2"
Cohesion: 0.10
Nodes (25): Pulih Product Requirements Document v1.2, Actors and persona Andi, AduanKonten and CekRekening official channels, Brand identity and asset specs, TECHCOMFEST 2027 competition fit and rules, Design direction (warm calm editorial), Design token rules (WCAG AA, light theme first), PRD references R1 to R15 (+17 more)

### Community 34 - "constants.ts"
Cohesion: 0.09
Nodes (43): JedaPage(), metadata, SessionStatus, buildStaticCrisisReferral(), computeHighDistress(), CreateInterventionSessionPayload, CrisisReferral, DEFAULT_HIGH_DISTRESS_THRESHOLD (+35 more)

### Community 36 - "consent.controller.ts"
Cohesion: 0.09
Nodes (36): F00 Akun dan privasi (foundation), Non-functional requirements NFR-01 to NFR-10, Audit log and consent records, Authentication flow (Supabase JWT verified in NestJS), Professional booking service, Database schema and ERD, Deployment infrastructure: DEPA hosts web and API behind Caddy, GHCR images (D-027), Application-level envelope encryption (+28 more)

### Community 37 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 38 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.9, lucide-react@^1.83.0, next@16.4.6, @pulih/contracts@workspace:*, @radix-ui/react-slot@^1.5.0 (+16 more)

### Community 47 - "app/layout.tsx"
Cohesion: 0.43
Nodes (4): metadata, RootLayout(), makeQueryClient(), QueryProvider()

### Community 50 - "ref_vitest"
Cohesion: 0.05
Nodes (51): ALLOWED_OTP_TYPES, CallbackClientFactory, CallbackSupabaseClient, exchangeCodeForSession(), GET(), handleAuthCallback(), isEmailOtpType(), PublicLayout() (+43 more)

### Community 51 - "Rencana pekerjaan"
Cohesion: 0.18
Nodes (10): 1. Kontrak dan konfigurasi, 2. Verifikasi JWT dan identitas, 3. Profil, role, dan ownership, 4. Consent dan audit, 5. Verifikasi dan handoff, Batas global, Fokus review, Keputusan untuk ditinjau (+2 more)

### Community 54 - "Roles"
Cohesion: 0.17
Nodes (3): PublishArticleDto, editorialActor(), EditorialController

### Community 55 - "moderation.service.ts"
Cohesion: 0.05
Nodes (44): communityRequestHash(), actorOf(), ModerationController, ModerationRequest, requireIdempotencyKey(), CommunityWriteFlagDto, CommunityWriteFlagEnvelopeDto, CreateSanctionDto (+36 more)

### Community 56 - "WBS 1.8: Autentikasi, otorisasi, dan consent"
Cohesion: 0.25
Nodes (7): Identitas dan akses, Kontrak API, Pendekatan verifikasi, Riwayat consent, Tes dan performa, Tujuan dan batas, WBS 1.8: Autentikasi, otorisasi, dan consent

### Community 57 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 58 - "education.service.ts"
Cohesion: 0.14
Nodes (5): articlePage(), articlePageBoundary(), EducationController, EducationService, publicSummary()

### Community 59 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 60 - "WBS 1.7: Fondasi database"
Cohesion: 0.33
Nodes (5): Bukti penerimaan, Data dan keamanan, Pendekatan, Tujuan dan batas, WBS 1.7: Fondasi database

### Community 61 - "dashboard-workspace.tsx"
Cohesion: 0.15
Nodes (44): BantuanPage(), metadata, HomePage(), LandingGeometricIllustration(), LatestEducationSection(), RECOVERY_STEPS, DashboardPage(), metadata (+36 more)

### Community 62 - "WBS 1.7 Implementation Plan"
Cohesion: 0.40
Nodes (4): Batas, Kondisi yang harus diselesaikan, Langkah, WBS 1.7 Implementation Plan

### Community 63 - "query-keys.ts"
Cohesion: 0.23
Nodes (15): ArticleCategoriesEnvelopeDto, ArticleCategoryDto, ArticleDecisionReasonDto, ArticlePageMetaDto, ArticleSummaryDto, EditorialArticleDto, EditorialArticleEnvelopeDto, EditorialArticlesEnvelopeDto (+7 more)

### Community 64 - "onboarding-flow.tsx"
Cohesion: 0.11
Nodes (33): metadata, UserLayout(), ApiErrorNotice(), ApiErrorNoticeProps, AuthApiErrorCode, AuthApiErrorContext, MESSAGES, isProfileSetupRequiredError() (+25 more)

### Community 65 - "F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine"
Cohesion: 0.17
Nodes (12): F01 P1 community editorial submissions with owner privacy, F01 admin submit review publish and archive endpoints, F01 article categories articles and substantive editor tracking schema, F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine, F01 independent editorial approval and clinical-review gate, F01 public list and slug detail expose only published articles, F01 publish checks reviewed revision and records audit atomically, WBS 2.1 holds clinical guidance and requires reviewer no-clinical-guidance attestation (+4 more)

### Community 70 - "app.setup.ts"
Cohesion: 0.08
Nodes (38): AppModule, API_PREFIX, configureApp(), parseCorsOrigins(), validationFields, ApiExceptionFilter, ValidationException, AuthService (+30 more)

### Community 71 - "profile-form.tsx"
Cohesion: 0.22
Nodes (22): FieldMessage(), FieldMessageProps, describedBy(), FormField(), FormFieldProps, Input, InputProps, AuthErrorNotice() (+14 more)

### Community 72 - "edukasi/page.tsx"
Cohesion: 0.09
Nodes (34): categories, detail, renderEdukasi(), summary, buildHref(), EdukasiPage(), EdukasiPageProps, instant (+26 more)

### Community 73 - "consent.service.ts"
Cohesion: 0.07
Nodes (19): messages, setup(), ConsentService, active, expected, grantedAt, revokedAt, setup() (+11 more)

### Community 75 - "ApiBearerAuth"
Cohesion: 0.50
Nodes (4): Article model, ArticleCategory model, ArticleDecisionReason immutable-by-runtime model, ArticleEditor model

### Community 76 - "dashboard.dto.ts"
Cohesion: 0.12
Nodes (25): CrisisReferralDto, DashboardActionCode, dashboardActionCodes, DashboardActionDto, DashboardActionSource, dashboardActionSources, DashboardConsultationDto, DashboardDto (+17 more)

### Community 77 - "api-staging"
Cohesion: 0.06
Nodes (38): container_name, cpus, env_file, environment, expose, image, init, logging (+30 more)

### Community 78 - "getSupabaseBrowserClient"
Cohesion: 0.18
Nodes (16): OnboardingSignOutButton(), handleSignOut(), SessionControls(), signOut(), SessionControlsProps, accessToken(), fetchDashboardSummary(), shouldRetryDashboardQuery() (+8 more)

### Community 80 - "checkin-form.tsx"
Cohesion: 0.10
Nodes (42): CheckInPage(), metadata, CheckinFormProps, describeSaveError(), CHECKIN_TRIGGER_OPTIONS, CheckinEntry, CheckinSaveResponse, CheckinTrigger (+34 more)

### Community 84 - "Post"
Cohesion: 0.67
Nodes (3): Nyala frontend revision and idempotent retry integration handoff, Nyala migration tested on temporary PostgreSQL; Supabase dev and web smoke pending, WBS 2.3 Nyala check-in calendar summary and milestones handoff

### Community 85 - "with"
Cohesion: 0.12
Nodes (16): with, build-args, cache-from, cache-to, context, file, images, labels (+8 more)

### Community 87 - "index.ts"
Cohesion: 0.14
Nodes (19): ApiClientError, apiRequest(), ApiRequestOptions, getApiHealth(), isApiErrorBody(), LOGIN_PATH, redirectIfUnauthorized(), SESSION_EXPIRED_QUERY (+11 more)

### Community 88 - "@nestjs/swagger"
Cohesion: 0.05
Nodes (34): ConsentController, view(), asDocument(), assertCurrentConsentVersion(), asVersion(), listOptionalConsentVersions(), listRequiredConsentDocuments(), OptionalConsentPurpose (+26 more)

### Community 89 - "auth-routes.spec.tsx"
Cohesion: 0.17
Nodes (11): metadata, LoginPage(), metadata, LupaPasswordPage(), metadata, metadata, OnboardingPage(), metadata (+3 more)

### Community 90 - "auth/schema.ts"
Cohesion: 0.10
Nodes (25): adultConsent, bootstrapProfileSchema, CONSENT_PURPOSES, email, LoginInput, loginSchema, NewPasswordInput, newPasswordSchema (+17 more)

### Community 91 - "cn"
Cohesion: 0.12
Nodes (29): AdminLayout(), metadata, metadata, PartnerLayout(), metadata, ProfessionalLayout(), AppShell(), AppShellProps (+21 more)

### Community 100 - "settings-tabs.tsx"
Cohesion: 0.10
Nodes (36): nextConfig, AturUlangPasswordPage(), metadata, AuthLayout(), metadata, VerifikasiEmailPage(), ArticleNotFound(), EmptyState() (+28 more)

### Community 101 - "with"
Cohesion: 0.13
Nodes (15): with, cache-from, cache-to, context, file, images, labels, load (+7 more)

### Community 102 - "build-and-smoke"
Cohesion: 0.17
Nodes (12): name, permissions, runs-on, timeout-minutes, concurrency, cancel-in-progress, group, jobs (+4 more)

### Community 104 - "@nestjs/common"
Cohesion: 0.14
Nodes (11): AuthModule, CommunityModule, ConsentModule, EducationModule, InterventionModule, KaryaModule, ModerationModule, DashboardRequest (+3 more)

### Community 105 - "karya.dto.ts"
Cohesion: 0.09
Nodes (25): AdminDisputeItemDto, AdminDisputeTarget, adminDisputeTargets, AdminJobDecision, adminJobDecisions, AdminPartnerDecisionDto, AssignmentRoleView, assignmentRoleViews (+17 more)

### Community 106 - "karya.service.ts"
Cohesion: 0.09
Nodes (31): ALLOWED_SUBMISSION_MIMES, assertDeliverableRequirements(), assertFundingPublishInvariant(), KARYA_NON_ESCROW_NOTICE, KARYA_SANDBOX_NOTICE, KaryaCursor, MAX_SUBMISSION_FILE_BYTES, parseRewardIdr() (+23 more)

### Community 107 - "dialog.tsx"
Cohesion: 0.23
Nodes (13): @radix-ui/react-dialog@^1.3.1, Dialog, DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle (+5 more)

### Community 108 - "recovery.dto.ts"
Cohesion: 0.23
Nodes (12): class-transformer@^0.5.1, RecoveryRequest, datePattern, CheckinEntryDto, CheckinListEnvelopeDto, CheckinRangeDto, CheckinSaveDto, CheckinSaveEnvelopeDto (+4 more)

### Community 110 - "Roles"
Cohesion: 0.14
Nodes (13): Roles(), RequestIdentity, KaryaRequest, KaryaRequest, KaryaJobEnvelopeDto, KaryaJobListEnvelopeDto, PartnerProfileEnvelopeDto, KaryaActor (+5 more)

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
Cohesion: 0.15
Nodes (15): SlotUnavailableException, KaryaAssignmentItemDto, KaryaJobItemDto, decodeKaryaCursor(), encodeKaryaCursor(), fundingLabelOf(), karyaRequestHash(), KaryaService (+7 more)

### Community 118 - "CreatePartnerJobDto"
Cohesion: 0.18
Nodes (16): AdminDisputesQueryDto, AdminJobDecisionDto, AdminJobsQueryDto, AdminPartnersQueryDto, ApplyPartnerProfileDto, CreatePartnerJobDto, CreateSubmissionDto, KaryaAssignmentsQueryDto (+8 more)

### Community 119 - "main.ts"
Cohesion: 0.46
Nodes (5): API_DOCS_PATH, createApiDocument(), setupApiDocs(), shouldServeApiDocs(), bootstrap()

### Community 120 - "steps"
Cohesion: 0.24
Nodes (10): steps, IMAGE_DIGEST, IMAGE_TAGS, steps, env, id, if, name (+2 more)

### Community 122 - "Panduan Docker, GHCR, dan Deploy VPS DEPA untuk API serta Web (WBS 1.11 dan WBS 1.12)"
Cohesion: 0.18
Nodes (10): 1. Catatan review CI existing (`.github/workflows/ci.yml`, D-012), 2. Alur build image Linux dan GHCR (`release-api.yml`), 3.1 Persiapan pertama kali di `/opt/pulih`, 3.2 Menjalankan rilis dan verifikasi, 3.3 Rollback cepat, 3. Langkah deploy dan rollback di VPS DEPA, 4.1 Lingkungan Staging Terpisah (`develop`) & Auto-Deploy (WBS 1.12), 4. Pipeline build & GHCR untuk `@pulih/web` (`release-web.yml`, D-027) (+2 more)

### Community 123 - "seed-dev-education.mjs"
Cohesion: 0.13
Nodes (12): pg@^8.23.1, client, adminAccounts, client, emailDomain, ensureAdminAuthUsers(), findAuthUsersByEmail(), roles (+4 more)

### Community 128 - "screening-workspace.tsx"
Cohesion: 0.18
Nodes (15): metadata, SkriningPage(), CurrentScreeningInstrument, DEFAULT_SCREENING_REFERRAL, EMPHASIZED_SCREENING_REFERRAL, REFLECTION_QUESTIONS, ReflectionOption, ReflectionQuestion (+7 more)

### Community 129 - "AdminKaryaController"
Cohesion: 0.15
Nodes (6): actorOf(), AdminKaryaController, requireIdempotencyKey(), AdminDisputeEnvelopeDto, AdminDisputeListEnvelopeDto, PartnerListEnvelopeDto

### Community 130 - "profile-form.tsx"
Cohesion: 0.14
Nodes (21): metadata, PengaturanPage(), LoadingState(), LoadingStateProps, Select, SelectProps, Skeleton(), getTabPanelProps() (+13 more)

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

### Community 135 - "DashboardService"
Cohesion: 0.12
Nodes (9): DashboardController, DashboardService, Handoff ke Iqbal (WBS 2.10), Kontrak API, Rancangan WBS 2.9.1 Dashboard Pemulihan (F10), Rencana verifikasi, Request, Response `200` (`{ data: DashboardDto }`) (+1 more)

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

### Community 141 - "Rancangan WBS 2.7.1 Kenali Diri"
Cohesion: 0.29
Nodes (6): Pendekatan, Rancangan WBS 2.7.1 Kenali Diri, Tahap A untuk WBS 2.8, Tahap B setelah G02, Tujuan dan batas, Verifikasi dan handoff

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

### Community 146 - "F01 Kenali Judol (education and calculator)"
Cohesion: 0.50
Nodes (4): F01 P0 Pulih articles and attributed original external summaries, F01 P1 verified-user article submissions after moderation readiness, F01 independent reviewer and professional review for clinical guidance, F01 Kenali Judol (education and calculator)

### Community 147 - "Onboarding and Education Implementation Plan"
Cohesion: 0.50
Nodes (3): 1. WBS 1.9 onboarding API, 2. WBS 2.1 editorial API, Onboarding and Education Implementation Plan

### Community 149 - "release-api.yml"
Cohesion: 0.33
Nodes (5): concurrency, cancel-in-progress, group, jobs, name

### Community 151 - "Rancangan WBS 3.1.1 Ruang Cerita (F02) dan Kill Switch Moderasi"
Cohesion: 0.22
Nodes (7): Aturan filter teks dan pre-moderasi, Cakupan PR 1 (WBS 3.1) dan pemisahan PR 2 (WBS 3.2), Cara kerja Kill Switch (`community_write_enabled`), Privasi, keamanan, dan batas laju, Rancangan WBS 3.1.1 Ruang Cerita (F02) dan Kill Switch Moderasi, Cakupan, Rancangan WBS 3.2 Moderation Center (F14)

### Community 169 - "shell-mocks.ts"
Cohesion: 0.40
Nodes (4): DemoDashboardPreview, MOCK_DASHBOARD_PREVIEW, STATIC_JEDA_STEPS, StaticJedaStep

### Community 170 - "dashboard/constants.ts"
Cohesion: 0.09
Nodes (20): ACTION_SOURCE_LABELS, DashboardAction, DashboardActionCode, DashboardActionSource, DashboardConsultation, DashboardData, DashboardFinance, DashboardJeda (+12 more)

### Community 171 - "env"
Cohesion: 0.05
Nodes (37): cancel-in-progress, group, concurrency, environment, name, runs-on, steps, timeout-minutes (+29 more)

### Community 172 - "api/package.json"
Cohesion: 0.11
Nodes (17): author, description, source-map-support@^0.5.21, @types/node@^24.0.0, @types/supertest@^7.0.0, vite@^8.0.0, @vitest/coverage-v8@^4.1.2, @types/node (+9 more)

### Community 173 - "applyFieldErrors"
Cohesion: 0.29
Nodes (5): applyFieldErrors(), ALLOWED, Form, bootstrap(), retryBootstrap()

### Community 174 - "KaryaController"
Cohesion: 0.19
Nodes (6): actorOf(), KaryaController, requireIdempotencyKey(), KaryaAssignmentEnvelopeDto, KaryaAssignmentListEnvelopeDto, SkillListEnvelopeDto

### Community 175 - "20261203150000_karya_foundation/migration.sql"
Cohesion: 0.43
Nodes (7): jobs_partner_id_created_at_id_idx, jobs_status_deadline_at_id_idx, partners_status_created_at_id_idx, "pulih_private"."job_skill_requirements", "pulih_private"."jobs", "pulih_private"."partners", "pulih_private"."skills"

### Community 176 - "20261203090000_moderation_actions/migration.sql"
Cohesion: 0.70
Nodes (4): moderation_actions_moderator_id_created_at_idx, moderation_actions_report_id_idx, moderation_actions_target_type_target_id_created_at_idx, "pulih_private"."moderation_actions"

### Community 177 - "vitest.config.mts"
Cohesion: 0.40
Nodes (4): vite-tsconfig-paths@^6.1.1, @vitejs/plugin-react@^6.3.0, vite-tsconfig-paths, @vitejs/plugin-react

### Community 179 - "users.service.ts"
Cohesion: 0.17
Nodes (12): ProfileRecord, profileSelect, profileView(), retryView(), expected, input, row, setup() (+4 more)

### Community 181 - "format.ts"
Cohesion: 0.17
Nodes (13): calculateLoss(), CalculatorErrorField, CalculatorInput, CalculatorResult, MAX_FREQUENCY, MONTHS_PER_YEAR, CalculatorPanel(), handleSubmit() (+5 more)

### Community 182 - "BootstrapProfileDto"
Cohesion: 0.16
Nodes (5): BootstrapProfileDto, metadata, pipe, valid, BootstrapProfileRequest

### Community 183 - "20261203173000_karya_submissions_disputes/migration.sql"
Cohesion: 0.27
Nodes (11): job_disputes_assignment_id_created_at_idx, job_disputes_open_assignment_uidx, job_disputes_status_created_at_id_idx, job_payments_receiver_id_status_created_at_idx, job_reviews_reviewer_id_created_at_idx, job_submission_files_submission_id_id_idx, "pulih_private"."job_disputes", "pulih_private"."job_payments" (+3 more)

### Community 184 - "UpdateProfileDto"
Cohesion: 0.20
Nodes (4): metadata, pipe, UpdateProfileDto, UpdateProfileRequest

### Community 185 - "legal-routes.spec.tsx"
Cohesion: 0.25
Nodes (10): KetentuanPage(), metadata, metadata, PrivasiPage(), LegalDocumentView(), LegalDocumentViewProps, LegalDocumentContent, LegalSection (+2 more)

### Community 186 - "consent-panel.tsx"
Cohesion: 0.23
Nodes (11): ConsentDocument, ConsentEntry, ConsentPanel(), grant(), revoke(), submit(), ConsentPanelProps, ConsentState (+3 more)

### Community 187 - "ExampleController"
Cohesion: 0.22
Nodes (3): AllowConsentSetup(), AllowUninitialized(), ExampleController

### Community 188 - "recovery-note.ts"
Cohesion: 0.47
Nodes (7): activeKey(), checkinRequestHash(), decryptCheckinNote(), encryptCheckinNote(), noteScope(), seal(), unseal()

### Community 189 - "deploy-staging"
Cohesion: 0.22
Nodes (9): if, name, needs, secrets, uses, with, deploy-staging, image_ref (+1 more)

### Community 190 - "deploy-staging"
Cohesion: 0.22
Nodes (9): if, name, needs, secrets, uses, with, deploy-staging, image_ref (+1 more)

### Community 191 - "users.controller.ts"
Cohesion: 0.52
Nodes (4): ProfileEnvelopeDto, ProfileResponseDto, ProfileSetupRequiredDto, ProfileSetupRequiredEnvelopeDto

### Community 192 - "20261203163000_karya_assignments/migration.sql"
Cohesion: 0.53
Nodes (5): job_assignments_job_id_status_assigned_at_id_idx, job_assignments_worker_id_status_assigned_at_id_idx, job_status_events_assignment_id_created_at_id_idx, "pulih_private"."job_assignments", "pulih_private"."job_status_events"

### Community 193 - "networks"
Cohesion: 0.33
Nodes (6): networks, pulih_edge, pulih_internal, driver, name, driver

### Community 194 - "environment"
Cohesion: 0.40
Nodes (5): environment, API_DOMAIN, STAGING_API_DOMAIN, STAGING_WEB_DOMAIN, WEB_DOMAIN

### Community 195 - "Rancangan WBS 4.3 (F04 Karya: Submission Versi, Review, Revisi Terbatas, dan Dispute)"
Cohesion: 0.40
Nodes (4): 1. Tujuan dan batas cakupan, 2. Skema database (`20261203173000_karya_submissions_disputes`), 4. Kontrak API, Rancangan WBS 4.3 (F04 Karya: Submission Versi, Review, Revisi Terbatas, dan Dispute)

### Community 196 - "deploy-staging.sh"
Cohesion: 0.70
Nodes (4): rollback(), deploy-staging.sh script, update_env_image(), wait_healthy()

### Community 197 - "test-deploy-staging.sh"
Cohesion: 0.70
Nodes (4): assert_eq(), make_mock_docker(), setup_env(), test-deploy-staging.sh script

## Knowledge Gaps
- **117 isolated node(s):** `D-027 moves web from Vercel to standalone VPS hosting`, `Design tokens and Figma deliverables await team approval`, `Domain and HTTPS/WSS checks pending`, `Handoff records PR #10 and #13 merged`, `Jeda public approved templates, non-clinical scope and crisis referral` (+112 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1100 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **77 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Handoff: Farros (Project Lead, Backend)` connect `Decision log (docs/decisions.md)` to `Setup and Bootstrap Guide`, `Rancangan WBS 2.7.1 Kenali Diri`, `DashboardService`?**
  _High betweenness centrality (0.125) - this node is a cross-community bridge._
- **What connects `D-027 moves web from Vercel to standalone VPS hosting`, `Design tokens and Figma deliverables await team approval`, `Domain and HTTPS/WSS checks pending` to the rest of the system?**
  _117 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD and TDD Product Design` be split into smaller, more focused modules?**
  _Cohesion score 0.06280701754385964 - nodes in this community are weakly interconnected._
- **Why does `Rancangan WBS 2.9.1 Dashboard Pemulihan (F10)` connect `DashboardService` to `recovery.service.ts`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.11 - nodes in this community are weakly interconnected._
- **Why does `PrismaService` connect `consent.service.ts` to `auth-runtime.ts`, `PRD and TDD Product Design`, `app.setup.ts`, `DashboardService`, `@nestjs/common`, `karya.service.ts`, `dashboard.dto.ts`, `recovery.service.ts`, `users.service.ts`, `community.service.ts`, `.getClient`, `DevOps and Release`, `moderation.service.ts`, `education.service.ts`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Should `20261129110000_initial_foundation/migration.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.05870020964360587 - nodes in this community are weakly interconnected._