# Graph Report - lepas  (2026-12-03)

## Corpus Check
- 318 files · ~144,348 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: (none) 10, .example 3, .toml 1)

## Summary
- 2474 nodes · 5676 edges · 170 communities (112 shown, 58 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 160 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a95eed9b`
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
- index.ts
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
- auth-guard.spec.ts
- ModuleShellPage
- D-013 private schema and development database integration tests
- users.controller.ts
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
- Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)
- Rencana pekerjaan
- Roles
- main.ts
- WBS 1.8: Autentikasi, otorisasi, dan consent
- scripts
- education.service.ts
- eslint.config.mjs
- WBS 1.7: Fondasi database
- jeda-workspace.tsx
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
- ApiBody
- Button
- ApiTags
- dashboard.service.ts
- Controller
- Get
- HttpCode
- Post
- with
- DashboardController
- index.ts
- consent.controller.ts
- auth-routes.spec.tsx
- schema.ts
- cn
- D-022 Opt-in concurrent consent tests with temporary committed synthetic fixtures
- D-015 One active consent per purpose and explicit atomic version replacement
- D-016 Bootstrap conflicting data returns 409; profile update excludes roles
- D-017 Consent purposes and server-configured current document versions
- D-018 Revoke consent by ID to prevent stale action revoking a new grant
- D-019 Active terms and privacy required with setup exceptions
- D-020 Client-generated consent ID reused for retries
- F06 real booking and credentials require verified provider and operational readiness
- next
- with
- build-and-smoke
- .save
- @nestjs/common
- route.ts
- Button
- dialog.tsx
- recovery.dto.ts
- PutCheckinDto
- [slug]/page.tsx
- caddy
- bootstrap-vps.sh
- Ketentuan Layanan Pulih
- api
- Kebijakan Privasi Pulih
- build-and-smoke
- recovery-note.ts
- consent-version.ts
- main.ts
- steps
- Jeda public approved templates, non-clinical scope and crisis referral
- Panduan Docker, GHCR, dan Deploy VPS DEPA untuk API serta Web (WBS 1.11 dan WBS 1.12)
- seed-dev-education.mjs
- InterventionSession linked to profile, template and consent
- Docker build context excludes secrets and generated artifacts
- Compose image, domain and API environment template
- Vercel uploads exclude backend source and secrets
- screening.dto.ts
- 20261203050000_community_foundation/migration.sql
- react
- web
- env
- publish-ghcr
- services
- Rancangan WBS 2.9.1 Dashboard Pemulihan (F10)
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
- concurrency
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

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 76 edges
2. `Button` - 60 edges
3. `cn()` - 59 edges
4. `react` - 50 edges
5. `next` - 46 edges
6. `PrismaService` - 37 edges
7. `JedaWorkspace()` - 31 edges
8. `ModuleShellPage()` - 30 edges
9. `Badge()` - 30 edges
10. `getSupabaseBrowserClient()` - 30 edges

## Surprising Connections (you probably didn't know these)
- `Tahap A untuk WBS 2.8` --references--> `AppModule`  [INFERRED]
  docs/superpowers/specs/2026-12-01-wbs-2-7-screening-design.md → apps/api/src/app.module.ts
- `Tahap B setelah G02` --references--> `ConsentService`  [INFERRED]
  docs/superpowers/specs/2026-12-01-wbs-2-7-screening-design.md → apps/api/src/modules/consent/consent.service.ts
- `Tujuan dan batas` --references--> `DashboardService`  [INFERRED]
  docs/superpowers/specs/2026-12-02-wbs-2-9-dashboard-design.md → apps/api/src/modules/recovery/dashboard.service.ts
- `Arsitektur dan keamanan` --references--> `PrismaService`  [INFERRED]
  docs/superpowers/specs/2026-12-02-wbs-2-9-dashboard-design.md → apps/api/src/modules/database/prisma.service.ts
- `Response `200` (`{ data: DashboardDto }`)` --references--> `CrisisReferralDto`  [INFERRED]
  docs/superpowers/specs/2026-12-02-wbs-2-9-dashboard-design.md → apps/api/src/modules/intervention/intervention.dto.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Verified onboarding and consent document discovery** — docs_decisions_d025_onboarding_contract, docs_tdd_verified_profile_setup, docs_tdd_consent_document_catalog, docs_setup_consent_catalog_configuration [EXTRACTED 1.00]
- **WBS 2.1 editorial review revision protection and immutable reasons** — docs_tdd_article_independent_review_gate, docs_tdd_clinical_review_hold_and_attestation, docs_tdd_editorial_mutation_revision_check, docs_tdd_editorial_reason_history, apps_api_prisma_schema_articledecisionreason [EXTRACTED 1.00]
- **WBS 2.3 check-in idempotency local dates and note encryption** — docs_tdd_nyala_timezone_summary, docs_tdd_nyala_idempotent_revision, docs_tdd_nyala_note_encryption_rotation, docs_tdd_nyala_streak_provisional [EXTRACTED 1.00]
- **Design to implementation to release handoff chain** — docs_ui_ux_brief_handoff_flow, docs_setup_design_handoff, docs_ui_ux_brief_design_qa, agents_review_matrix [INFERRED 0.85]
- **Web App competition requirements (rulebooks, submission, judging, restrictions)** — docs_rulebook_general_rulebook, docs_rulebook_webapp_rulebook, docs_rulebook_webapp_submission_requirements, docs_rulebook_webapp_judging_criteria, docs_rulebook_webapp_work_restrictions [INFERRED 0.85]

## Communities (170 total, 58 thin omitted)

### Community 0 - "PRD and TDD Product Design"
Cohesion: 0.06
Nodes (33): InterventionController, subject(), CreateInterventionSessionDto, CrisisReferralDto, InterventionSessionDto, InterventionSessionEnvelopeDto, InterventionSessionsListEnvelopeDto, InterventionSessionsMetaDto (+25 more)

### Community 1 - "web/package.json"
Cohesion: 0.09
Nodes (28): devDependencies, jsdom@^31.0.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/node@^20, @types/react@^19 (+20 more)

### Community 2 - "20261129110000_initial_foundation/migration.sql"
Cohesion: 0.09
Nodes (29): audit_logs_actor_id_idx, audit_logs_entity_type_entity_id_occurred_at_idx, consents_user_id_purpose_granted_at_idx, profiles_auth_user_id_key, profiles_username_lower_key, "pulih_private"."audit_logs", "pulih_private"."consents", "pulih_private"."profiles" (+21 more)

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
Cohesion: 0.07
Nodes (40): author, description, devDependencies, @nestjs/cli@^12.0.0, @nestjs/mau@^0.2.6, @nestjs/schematics@^12.0.0, @nestjs/testing@^12.0.1, oxlint@^1.58.0 (+32 more)

### Community 12 - "devDependencies"
Cohesion: 0.15
Nodes (19): NestJS agent skills (.claude/skills, .agents/skills), Three competitions: CTF, UI/UX Design, Web Application, Discrepancy table between General and WebApp rulebooks, Finalist rules (top 10, waiting list 11-13, re-registration), Registration process (website, Twibbon, Midtrans payment, verification), General Rulebook TECHCOMFEST 2027, Competition schedule (Oct 2026 to Jan 2027), SDG 3, 8, 16 alignment (+11 more)

### Community 13 - "Design Brief and Invariants"
Cohesion: 0.13
Nodes (16): description, devDependencies, typescript@^6.0.2, vitest@^4.1.2, exports, files, typescript, vitest (+8 more)

### Community 14 - "API Package Metadata"
Cohesion: 0.12
Nodes (14): exclude, extends, compilerOptions, declaration, isolatedModules, module, moduleResolution, outDir (+6 more)

### Community 15 - "index.ts"
Cohesion: 0.28
Nodes (7): calendarRange(), checkEditWindow(), civilDate(), localToday(), RecoveryActor, RecoveryService, SummaryNumbers

### Community 16 - "Setup and Bootstrap Guide"
Cohesion: 0.14
Nodes (14): app.setup.ts shared prefix and CORS setup, @pulih/api (NestJS backend), Blocker: branch protection denied on private free-plan repo, WBS 1.7 database foundation and WBS 1.8 JWT auth and consent, Work restrictions (no templates, no website builders, no SARA/porn/promotion), API health endpoint and Swagger docs, Daily pnpm commands, Environment variable configuration (.env) (+6 more)

### Community 17 - "pnpm Build Allowlist"
Cohesion: 0.11
Nodes (18): dependencies, class-validator@^0.15.1, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/swagger@^12.1.3, @prisma/adapter-pg@^7.10.1, @prisma/client@^7.10.1 (+10 more)

### Community 18 - "api/package.json"
Cohesion: 0.11
Nodes (36): 90-second demo and submission plan, F02 Ruang Cerita (text-only community feed), F03 Nyala (check-in, streaks, milestones), F04 Karya (paid work from verified partners), F05 Pemulihan keuangan, F06 Bantuan dan konsultasi, F06 P1 proposed pilot offers optional introductory and paid sessions, F06 professional registration practice scope and clinic affiliation verification (+28 more)

### Community 19 - "steps"
Cohesion: 0.06
Nodes (30): concurrency, cancel-in-progress, group, if, name, runs-on, steps, timeout-minutes (+22 more)

### Community 20 - "community.service.ts"
Cohesion: 0.05
Nodes (52): CommunityWriteDisabledException, TooManyRequestsException, actorOf(), CommunityController, CommunityRequest, requireIdempotencyKey(), BlockItemDto, BlockListEnvelopeDto (+44 more)

### Community 21 - "DevOps and Release"
Cohesion: 0.14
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

### Community 27 - "auth-guard.spec.ts"
Cohesion: 0.12
Nodes (13): ALLOW_CONSENT_SETUP, ALLOW_UNINITIALIZED, AllowUninitialized(), Public(), PUBLIC_ROUTE, REPORT_PROFILE_SETUP_REQUIRED, REQUIRED_ROLES, Roles() (+5 more)

### Community 28 - "ModuleShellPage"
Cohesion: 0.12
Nodes (16): AdminPage(), ModerationPage(), PartnerPage(), ProfessionalPage(), BantuanPage(), SkriningPage(), CeritaPage(), CheckInPage() (+8 more)

### Community 30 - "users.controller.ts"
Cohesion: 0.05
Nodes (25): ReportProfileSetupRequired(), BootstrapProfileDto, metadata, pipe, valid, ProfileEnvelopeDto, ProfileResponseDto, ProfileSetupRequiredDto (+17 more)

### Community 31 - "RecordConsentDto"
Cohesion: 0.15
Nodes (12): ArchiveArticleDto, ArticlePageQuery, ArticleRevisionDto, ArticleSlugDto, ArticleSourceDto, CreateArticleDto, EditorialArticleQuery, PublicArticleQuery (+4 more)

### Community 32 - "auth-runtime.ts"
Cohesion: 0.09
Nodes (11): jose@^6.2.18, ProfileSetupRequiredException, AuthConfig, readAuthConfig(), valid, AuthRuntime, setup(), EmailVerifier (+3 more)

### Community 33 - "Pulih Product Requirements Document v1.2"
Cohesion: 0.10
Nodes (25): Pulih Product Requirements Document v1.2, Actors and persona Andi, AduanKonten and CekRekening official channels, Brand identity and asset specs, TECHCOMFEST 2027 competition fit and rules, Design direction (warm calm editorial), Design token rules (WCAG AA, light theme first), PRD references R1 to R15 (+17 more)

### Community 34 - "constants.ts"
Cohesion: 0.07
Nodes (44): JedaPage(), metadata, SessionStatus, buildStaticCrisisReferral(), computeHighDistress(), CreateInterventionSessionPayload, DEFAULT_HIGH_DISTRESS_THRESHOLD, getStaticFallbackTemplate() (+36 more)

### Community 36 - "consent.controller.ts"
Cohesion: 0.14
Nodes (23): Professional booking service, Database schema and ERD, F06 P1 optional free introductory and separate paid appointments, F06 professional credentials revalidation and inactive verification gate, T06 public referral booking concurrency and restricted evidence tests, F06 private evidence access audit and retention before real documents, Feature flags, Finance calculation rules (+15 more)

### Community 37 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 38 - "dependencies"
Cohesion: 0.09
Nodes (22): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, @hookform/resolvers@^7.0.9, lucide-react@^1.83.0, next@16.4.6, @pulih/contracts@workspace:*, @radix-ui/react-slot@^1.5.0 (+14 more)

### Community 47 - "app/layout.tsx"
Cohesion: 0.43
Nodes (4): metadata, RootLayout(), makeQueryClient(), QueryProvider()

### Community 50 - "Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)"
Cohesion: 0.05
Nodes (47): KetentuanPage(), metadata, PublicLayout(), metadata, PrivasiPage(), PublicFooter(), ACTIVE_RECORD, apiError() (+39 more)

### Community 51 - "Rencana pekerjaan"
Cohesion: 0.18
Nodes (10): 1. Kontrak dan konfigurasi, 2. Verifikasi JWT dan identitas, 3. Profil, role, dan ownership, 4. Consent dan audit, 5. Verifikasi dan handoff, Batas global, Fokus review, Keputusan untuk ditinjau (+2 more)

### Community 54 - "Roles"
Cohesion: 0.17
Nodes (3): ReviewArticleDto, editorialActor(), EditorialController

### Community 55 - "main.ts"
Cohesion: 0.22
Nodes (13): F00 Akun dan privasi (foundation), Non-functional requirements NFR-01 to NFR-10, Audit log and consent records, Authentication flow (Supabase JWT verified in NestJS), Deployment infrastructure: DEPA hosts web and API behind Caddy, GHCR images (D-027), Application-level envelope encryption, Environment variables, Monitoring, backup and recovery targets (+5 more)

### Community 56 - "WBS 1.8: Autentikasi, otorisasi, dan consent"
Cohesion: 0.25
Nodes (7): Identitas dan akses, Kontrak API, Pendekatan verifikasi, Riwayat consent, Tes dan performa, Tujuan dan batas, WBS 1.8: Autentikasi, otorisasi, dan consent

### Community 57 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 58 - "education.service.ts"
Cohesion: 0.11
Nodes (8): articlePage(), articlePageBoundary(), EducationController, ArticleSummaryRow, categoryFields, EducationService, publicSummary(), summaryFields

### Community 59 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 60 - "WBS 1.7: Fondasi database"
Cohesion: 0.33
Nodes (5): Bukti penerimaan, Data dan keamanan, Pendekatan, Tujuan dan batas, WBS 1.7: Fondasi database

### Community 61 - "jeda-workspace.tsx"
Cohesion: 0.32
Nodes (19): HomePage(), DashboardPage(), UnavailableState(), UnavailableStateProps, Badge(), BadgeProps, badgeVariants, Card() (+11 more)

### Community 62 - "WBS 1.7 Implementation Plan"
Cohesion: 0.40
Nodes (4): Batas, Kondisi yang harus diselesaikan, Langkah, WBS 1.7 Implementation Plan

### Community 63 - "query-keys.ts"
Cohesion: 0.18
Nodes (17): ArticleCategoriesEnvelopeDto, ArticleCategoryDto, ArticleDecisionReasonDto, ArticlePageMetaDto, ArticleSummaryDto, EditorialArticleDto, EditorialArticleEnvelopeDto, EditorialArticlesEnvelopeDto (+9 more)

### Community 64 - "onboarding-flow.tsx"
Cohesion: 0.14
Nodes (34): metadata, UserLayout(), metadata, PengaturanPage(), LoadingState(), LoadingStateProps, Checkbox, Select (+26 more)

### Community 65 - "F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine"
Cohesion: 0.17
Nodes (12): F01 P1 community editorial submissions with owner privacy, F01 admin submit review publish and archive endpoints, F01 article categories articles and substantive editor tracking schema, F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine, F01 independent editorial approval and clinical-review gate, F01 public list and slug detail expose only published articles, F01 publish checks reviewed revision and records audit atomically, WBS 2.1 holds clinical guidance and requires reviewer no-clinical-guidance attestation (+4 more)

### Community 70 - "app.setup.ts"
Cohesion: 0.10
Nodes (27): AppModule, API_PREFIX, configureApp(), parseCorsOrigins(), validationFields, ApiExceptionFilter, messages, ValidationException (+19 more)

### Community 71 - "profile-form.tsx"
Cohesion: 0.12
Nodes (22): FieldMessage(), FieldMessageProps, describedBy(), FormField(), FormFieldProps, AUTH_UNAVAILABLE_MESSAGE, AuthErrorContext, applyFieldErrors() (+14 more)

### Community 72 - "edukasi/page.tsx"
Cohesion: 0.10
Nodes (24): categories, detail, renderEdukasi(), summary, buildHref(), EdukasiPage(), EdukasiPageProps, instant (+16 more)

### Community 73 - "consent.service.ts"
Cohesion: 0.08
Nodes (17): pg@^8.23.1, client, roles, ConsentService, active, expected, grantedAt, revokedAt (+9 more)

### Community 75 - "ApiBearerAuth"
Cohesion: 0.50
Nodes (4): Article model, ArticleCategory model, ArticleDecisionReason immutable-by-runtime model, ArticleEditor model

### Community 76 - "dashboard.dto.ts"
Cohesion: 0.11
Nodes (23): DashboardActionCode, dashboardActionCodes, DashboardActionDto, DashboardActionSource, dashboardActionSources, DashboardConsultationDto, DashboardDto, DashboardEnvelopeDto (+15 more)

### Community 77 - "ApiBody"
Cohesion: 0.14
Nodes (23): ApiErrorNoticeProps, AuthApiErrorCode, AuthApiErrorContext, MESSAGES, accessToken(), ConsentDocument, consentErrorNode(), shouldRetryConsentQuery() (+15 more)

### Community 78 - "Button"
Cohesion: 0.16
Nodes (17): Button, ButtonProps, buttonVariants, OnboardingSignOutButton(), handleSignOut(), ResendVerificationSlot(), SessionControls(), signOut() (+9 more)

### Community 80 - "dashboard.service.ts"
Cohesion: 0.33
Nodes (8): buildCrisisReferral(), DashboardWindowDays, DashboardService, shiftUtcDays(), dateLabel(), readSummary(), withMilestones(), Arsitektur dan keamanan

### Community 84 - "Post"
Cohesion: 0.67
Nodes (3): Nyala frontend revision and idempotent retry integration handoff, Nyala migration tested on temporary PostgreSQL; Supabase dev and web smoke pending, WBS 2.3 Nyala check-in calendar summary and milestones handoff

### Community 85 - "with"
Cohesion: 0.12
Nodes (16): with, build-args, cache-from, cache-to, context, file, images, labels (+8 more)

### Community 87 - "index.ts"
Cohesion: 0.18
Nodes (15): ApiClientError, apiRequest(), ApiRequestOptions, getApiHealth(), isApiErrorBody(), components, $defs, operations (+7 more)

### Community 88 - "consent.controller.ts"
Cohesion: 0.06
Nodes (22): AllowConsentSetup(), RequestIdentity, ConsentController, view(), ConsentEnvelopeDto, ConsentListEnvelopeDto, ConsentResponseDto, CONSENT_PURPOSES (+14 more)

### Community 89 - "auth-routes.spec.tsx"
Cohesion: 0.15
Nodes (14): metadata, LoginPage(), metadata, LupaPasswordPage(), metadata, metadata, OnboardingPage(), metadata (+6 more)

### Community 90 - "schema.ts"
Cohesion: 0.13
Nodes (20): adultConsent, BootstrapProfileInput, bootstrapProfileSchema, CONSENT_PURPOSES, CONSENT_VERSIONS, email, password, profileSchema (+12 more)

### Community 91 - "cn"
Cohesion: 0.10
Nodes (38): AdminLayout(), metadata, AuthLayout(), metadata, PartnerLayout(), metadata, ProfessionalLayout(), HelpCta() (+30 more)

### Community 100 - "next"
Cohesion: 0.18
Nodes (19): nextConfig, AturUlangPasswordPage(), metadata, metadata, VerifikasiEmailPage(), ErrorState(), ErrorStateProps, Alert() (+11 more)

### Community 101 - "with"
Cohesion: 0.13
Nodes (15): with, cache-from, cache-to, context, file, images, labels, load (+7 more)

### Community 102 - "build-and-smoke"
Cohesion: 0.17
Nodes (12): name, permissions, runs-on, timeout-minutes, concurrency, cancel-in-progress, group, jobs (+4 more)

### Community 104 - "@nestjs/common"
Cohesion: 0.19
Nodes (8): AuthModule, CommunityModule, ConsentModule, EducationModule, InterventionModule, RecoveryModule, UsersModule, @nestjs/common

### Community 105 - "route.ts"
Cohesion: 0.22
Nodes (9): @supabase/ssr@^0.12.7, ALLOWED_OTP_TYPES, CallbackClientFactory, CallbackSupabaseClient, exchangeCodeForSession(), GET(), handleAuthCallback(), isEmailOtpType() (+1 more)

### Community 106 - "Button"
Cohesion: 0.17
Nodes (14): Input, InputProps, ArticleSearch(), ArticleSearchProps, calculateLoss(), CalculatorErrorField, CalculatorInput, CalculatorResult (+6 more)

### Community 107 - "dialog.tsx"
Cohesion: 0.23
Nodes (13): @radix-ui/react-dialog@^1.3.1, Dialog, DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle (+5 more)

### Community 108 - "recovery.dto.ts"
Cohesion: 0.23
Nodes (11): class-transformer@^0.5.1, datePattern, CheckinEntryDto, CheckinListEnvelopeDto, CheckinRangeDto, CheckinSaveDto, CheckinSaveEnvelopeDto, EarnedMilestoneDto (+3 more)

### Community 110 - "[slug]/page.tsx"
Cohesion: 0.17
Nodes (15): ArticlePage(), ArticlePageProps, generateMetadata(), instant, ArticleBody(), ArticleBodyProps, SourcesList(), SourcesListProps (+7 more)

### Community 111 - "caddy"
Cohesion: 0.17
Nodes (12): cpus, environment, image, mem_limit, networks, ports, restart, security_opt (+4 more)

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
Nodes (9): name, permissions, runs-on, timeout-minutes, jobs, build-and-smoke, name, permissions (+1 more)

### Community 117 - "recovery-note.ts"
Cohesion: 0.47
Nodes (7): activeKey(), checkinRequestHash(), decryptCheckinNote(), encryptCheckinNote(), noteScope(), seal(), unseal()

### Community 118 - "consent-version.ts"
Cohesion: 0.14
Nodes (20): asDocument(), assertCurrentConsentVersion(), asVersion(), listOptionalConsentVersions(), listRequiredConsentDocuments(), OptionalConsentPurpose, optionalConsentPurposes, OptionalConsentVersion (+12 more)

### Community 119 - "main.ts"
Cohesion: 0.39
Nodes (6): API_DOCS_PATH, createApiDocument(), setupApiDocs(), shouldServeApiDocs(), bootstrap(), @nestjs/core

### Community 120 - "steps"
Cohesion: 0.24
Nodes (10): steps, IMAGE_DIGEST, IMAGE_TAGS, steps, env, id, if, name (+2 more)

### Community 122 - "Panduan Docker, GHCR, dan Deploy VPS DEPA untuk API serta Web (WBS 1.11 dan WBS 1.12)"
Cohesion: 0.20
Nodes (9): 1. Catatan review CI existing (`.github/workflows/ci.yml`, D-012), 2. Alur build image Linux dan GHCR (`release-api.yml`), 3.1 Persiapan pertama kali di `/opt/pulih`, 3.2 Menjalankan rilis dan verifikasi, 3.3 Rollback cepat, 3. Langkah deploy dan rollback di VPS DEPA, 4. Pipeline build & GHCR untuk `@pulih/web` (`release-web.yml`, D-027), 5. Checklist bukti penyelesaian WBS 1.11 dan 1.12 (+1 more)

### Community 123 - "seed-dev-education.mjs"
Cohesion: 0.17
Nodes (10): prisma@7.10.1, adminAccounts, client, emailDomain, ensureAdminAuthUsers(), findAuthUsersByEmail(), roles, seedArticles (+2 more)

### Community 128 - "screening.dto.ts"
Cohesion: 0.16
Nodes (6): ScreeningController, CurrentScreeningInstrumentDto, CurrentScreeningInstrumentEnvelopeDto, ScreeningMode, screeningModes, ScreeningModule

### Community 129 - "20261203050000_community_foundation/migration.sql"
Cohesion: 0.16
Nodes (18): bookmarks_user_id_created_at_idx, comments_author_id_created_at_idx, comments_post_id_status_created_at_id_idx, content_reports_open_comment_uidx, content_reports_open_post_uidx, posts_author_id_created_at_id_idx, posts_status_created_at_id_idx, "pulih_private"."bookmarks" (+10 more)

### Community 130 - "react"
Cohesion: 0.29
Nodes (9): getTabPanelProps(), Harness(), ITEMS, TabItem, Tabs(), focusTab(), onKeyDown(), TabsProps (+1 more)

### Community 131 - "web"
Cohesion: 0.22
Nodes (9): web, cpus, expose, image, init, mem_limit, networks, restart (+1 more)

### Community 132 - "env"
Cohesion: 0.22
Nodes (9): API_URL, IMAGE_DIGEST, IMAGE_TAGS, TARGET_ENV, VAR_API_URL, VAR_SOCKET_URL, VAR_SUPABASE_KEY, VAR_SUPABASE_URL (+1 more)

### Community 133 - "publish-ghcr"
Cohesion: 0.22
Nodes (9): publish-ghcr, packages, environment, if, name, needs, permissions, runs-on (+1 more)

### Community 134 - "services"
Cohesion: 0.25
Nodes (7): networks, pulih_internal, driver, services, volumes, caddy_config, caddy_data

### Community 135 - "Rancangan WBS 2.9.1 Dashboard Pemulihan (F10)"
Cohesion: 0.25
Nodes (7): Handoff ke Iqbal (WBS 2.10), Kontrak API, Rancangan WBS 2.9.1 Dashboard Pemulihan (F10), Rencana verifikasi, Request, Response `200` (`{ data: DashboardDto }`), Tujuan dan batas

### Community 136 - "publish-ghcr"
Cohesion: 0.25
Nodes (8): publish-ghcr, packages, if, name, needs, permissions, runs-on, timeout-minutes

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

### Community 149 - "concurrency"
Cohesion: 0.67
Nodes (3): concurrency, cancel-in-progress, group

### Community 151 - "Rancangan WBS 3.1.1 Ruang Cerita (F02) dan Kill Switch Moderasi"
Cohesion: 0.33
Nodes (5): Aturan filter teks dan pre-moderasi, Cakupan PR 1 (WBS 3.1) dan pemisahan PR 2 (WBS 3.2), Cara kerja Kill Switch (`community_write_enabled`), Privasi, keamanan, dan batas laju, Rancangan WBS 3.1.1 Ruang Cerita (F02) dan Kill Switch Moderasi

### Community 169 - "shell-mocks.ts"
Cohesion: 0.40
Nodes (4): DemoDashboardPreview, MOCK_DASHBOARD_PREVIEW, STATIC_JEDA_STEPS, StaticJedaStep

## Knowledge Gaps
- **117 isolated node(s):** `D-027 moves web from Vercel to standalone VPS hosting`, `Design tokens and Figma deliverables await team approval`, `Domain and HTTPS/WSS checks pending`, `Handoff records PR #10 and #13 merged`, `Jeda public approved templates, non-clinical scope and crisis referral` (+112 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 905 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **58 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Handoff: Farros (Project Lead, Backend)` connect `Decision log (docs/decisions.md)` to `Setup and Bootstrap Guide`, `Rancangan WBS 2.7.1 Kenali Diri`, `Rancangan WBS 2.9.1 Dashboard Pemulihan (F10)`?**
  _High betweenness centrality (0.138) - this node is a cross-community bridge._
- **What connects `D-027 moves web from Vercel to standalone VPS hosting`, `Design tokens and Figma deliverables await team approval`, `Domain and HTTPS/WSS checks pending` to the rest of the system?**
  _117 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD and TDD Product Design` be split into smaller, more focused modules?**
  _Cohesion score 0.061088485746019994 - nodes in this community are weakly interconnected._
- **Why does `PrismaService` connect `consent.service.ts` to `auth-runtime.ts`, `PRD and TDD Product Design`, `app.setup.ts`, `@nestjs/common`, `index.ts`, `dashboard.service.ts`, `community.service.ts`, `DevOps and Release`, `education.service.ts`, `users.controller.ts`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.09425287356321839 - nodes in this community are weakly interconnected._
- **Why does `Rancangan WBS 2.9.1 Dashboard Pemulihan (F10)` connect `Rancangan WBS 2.9.1 Dashboard Pemulihan (F10)` to `dashboard.service.ts`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Should `20261129110000_initial_foundation/migration.sql` be split into smaller, more focused modules?**
  _Cohesion score 0.09243697478991597 - nodes in this community are weakly interconnected._