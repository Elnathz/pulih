# Graph Report - lepas  (2026-12-02)

## Corpus Check
- 286 files · ~118,975 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1864 nodes · 4149 edges · 128 communities (86 shown, 42 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 93 edges (avg confidence: 0.84)
- Token cost (no usage recorded by local CLI): 0 input · 0 output

## Graph Freshness
- Incremental update through develop commit: `68131717`
- Run `git rev-parse origin/develop` and compare to check if the merged snapshot has advanced.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- intervention.service.ts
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
- api/package.json
- devDependencies
- Design Brief and Invariants
- API Package Metadata
- RecoveryService
- AGENTS.md (Pulih coding agent instructions)
- pnpm Build Allowlist
- Scope priorities P0 P1 P2
- app-shell.tsx
- api-exception.filter.ts
- editorial.service.ts
- Nest CLI Config
- Shared Contract Types
- Definition of Done and Handoff
- Per-task workflow (understand, check, propose, wait, implement, test, report)
- Prisma Configuration
- editorial.controller.ts
- ModuleShellPage
- D-013 private schema and development database integration tests
- users.controller.ts
- article.dto.ts
- auth-runtime.ts
- Pulih Product Requirements Document v1.2
- Roles
- generate-contracts.mjs
- Database schema and ERD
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
- Production API, web and Caddy Compose stack
- EditorialController
- Tech stack and decisions
- WBS 1.8: Autentikasi, otorisasi, dan consent
- scripts
- editorial.service.ts
- eslint.config.mjs
- WBS 1.7: Fondasi database
- vitest.config.mts
- WBS 1.7 Implementation Plan
- editorial.controller.ts
- onboarding-flow.tsx
- F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine
- D-014 separate pulih_runtime login and migration credentials
- WBS 1.7 private schema migration and runtime role in development
- Opt-in database integration tests with rollback in dev
- Private schema pulih_private and limited pulih_runtime database role
- @nestjs/common
- react
- edukasi/page.tsx
- PrismaService
- Streak and milestone computation rules
- Article model
- dashboard/page.tsx
- consent-panel.tsx
- ProtectedTestController
- Milestone model with unique code and threshold
- Article categories table and three initial categories
- ArticleKind enum INTERNAL or EXTERNAL
- ArticleStatus enum and editorial transitions
- IdempotencyKey model
- WBS 2.3 Nyala check-in calendar summary and milestones handoff
- WBS 2.3 Nyala Backend Implementation Plan
- users.service.ts
- RecordConsentDto
- auth-routes.spec.tsx
- schema.ts
- AppShell
- D-022 Opt-in concurrent consent tests with temporary committed synthetic fixtures
- D-015 One active consent per purpose and explicit atomic version replacement
- D-016 Bootstrap conflicting data returns 409; profile update excludes roles
- D-017 Consent purposes and server-configured current document versions
- D-018 Revoke consent by ID to prevent stale action revoking a new grant
- D-019 Active terms and privacy required with setup exceptions
- D-020 Client-generated consent ID reused for retries
- F06 real booking and credentials require verified provider and operational readiness
- alert.tsx
- getSupabaseBrowserClient
- [slug]/page.tsx
- .save
- @nestjs/common
- route.ts
- next
- dialog.tsx
- recovery.dto.ts
- PutCheckinDto
- BootstrapProfileDto
- EducationController
- DEPA VPS provisioning and DNS plan
- web/package.json
- index.ts
- consent-response.dto.ts
- calculator.ts
- recovery-note.ts
- consent-document.dto.ts
- seed.mjs
- consent-version.ts
- WBS 2.5 Jeda implementation, Supabase dev migration and frontend handoff
- (public)/layout.tsx
- Five initially approved non-clinical templates with no clinical review
- InterventionSession linked to profile, template and consent
- Docker build context excludes secrets and generated artifacts
- Compose image, domain and API environment template
- Vercel uploads exclude backend source and secrets

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 64 edges
2. `react` - 48 edges
3. `cn()` - 40 edges
4. `next` - 40 edges
5. `Button` - 31 edges
6. `ModuleShellPage()` - 30 edges
7. `getSupabaseBrowserClient()` - 28 edges
8. `PrismaService` - 26 edges
9. `AuthErrorNotice()` - 23 edges
10. `authErrorMessage()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Competition rules affecting design (25% UI/UX, no templates)` --semantically_similar_to--> `TECHCOMFEST 2027 rules affecting work`  [INFERRED] [semantically similar]
  docs/UI-UX-Brief.md → AGENTS.md
- `Milestones M1-M5 and release gates` --semantically_similar_to--> `Milestone gates and release evidence`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)` --semantically_similar_to--> `Git flow (work branch, PR to develop, merge commit)`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Definition of Done and CI pipeline`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Design Definition of Done and QA schedule`  [INFERRED] [semantically similar]
  AGENTS.md → docs/UI-UX-Brief.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Design to implementation to release handoff chain** — docs_ui_ux_brief_handoff_flow, docs_setup_design_handoff, docs_ui_ux_brief_design_qa, agents_review_matrix [INFERRED 0.85]
- **Web App competition requirements (rulebooks, submission, judging, restrictions)** — docs_rulebook_general_rulebook, docs_rulebook_webapp_rulebook, docs_rulebook_webapp_submission_requirements, docs_rulebook_webapp_judging_criteria, docs_rulebook_webapp_work_restrictions [INFERRED 0.85]
- **Verified onboarding and consent document discovery** — docs_decisions_d025_onboarding_contract, docs_tdd_verified_profile_setup, docs_tdd_consent_document_catalog, docs_setup_consent_catalog_configuration [EXTRACTED 1.00]
- **WBS 2.1 editorial review revision protection and immutable reasons** — docs_tdd_article_independent_review_gate, docs_tdd_clinical_review_hold_and_attestation, docs_tdd_editorial_mutation_revision_check, docs_tdd_editorial_reason_history, apps_api_prisma_schema_articledecisionreason [EXTRACTED 1.00]
- **WBS 2.3 check-in idempotency local dates and note encryption** — docs_tdd_nyala_timezone_summary, docs_tdd_nyala_idempotent_revision, docs_tdd_nyala_note_encryption_rotation, docs_tdd_nyala_streak_provisional [EXTRACTED 1.00]
- **DEPA VPS release stack: web and API images behind Caddy** — github_workflows_release_api_release_api, github_workflows_release_web_release_web, compose_prod_production_compose, infra_caddy_caddyfile_reverse_proxy [EXTRACTED 1.00]

## Communities (128 total, 42 thin omitted)

### Community 0 - "intervention.service.ts"
Cohesion: 0.06
Nodes (34): InterventionController, subject(), CreateInterventionSessionDto, CrisisReferralDto, InterventionSessionDto, InterventionSessionEnvelopeDto, InterventionSessionsListEnvelopeDto, InterventionSessionsMetaDto (+26 more)

### Community 1 - "web/package.json"
Cohesion: 0.12
Nodes (16): devDependencies, jsdom@^31.0.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/react-dom@^19, typescript@^5 (+8 more)

### Community 2 - "20261129110000_initial_foundation/migration.sql"
Cohesion: 0.18
Nodes (15): audit_logs_actor_id_idx, audit_logs_entity_type_entity_id_occurred_at_idx, consents_user_id_purpose_granted_at_idx, profiles_auth_user_id_key, profiles_username_lower_key, "pulih_private"."audit_logs", "pulih_private"."consents", "pulih_private"."profiles" (+7 more)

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
Nodes (22): scripts, build, contracts:check, contracts:generate, db:generate, db:migrate, db:seed, db:status (+14 more)

### Community 8 - "Web TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 9 - "health.controller.ts"
Cohesion: 0.20
Nodes (4): HealthController, HealthModule, HealthService, HealthStatus

### Community 10 - "Decision log (docs/decisions.md)"
Cohesion: 0.08
Nodes (23): Decision log (docs/decisions.md), D-002 to D-005 (GitHub identities, oxlint any=warn, F06 alignment, T07 test), Blocker: branch protection denied on private free-plan repo, Handoff: Farros (Project Lead, Backend), WBS 1.7 database foundation and WBS 1.8 JWT auth and consent, WBS 1.5 monorepo scaffold (PR #3 and CI, 1.5 completed), CI GitHub Actions (WBS 1.12) needed for Linux verification, Design tokens and Figma deliverables await team approval (+15 more)

### Community 11 - "api/package.json"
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

### Community 15 - "RecoveryService"
Cohesion: 0.28
Nodes (8): calendarRange(), checkEditWindow(), civilDate(), dateLabel(), localToday(), readSummary(), RecoveryService, withMilestones()

### Community 16 - "AGENTS.md (Pulih coding agent instructions)"
Cohesion: 0.17
Nodes (22): AGENTS.md (Pulih coding agent instructions), Farros: Project Lead and Backend Engineer, Identify who is working (git config, branch, ask once), Iqbal: Frontend Engineer, Review matrix (who reviews which change type), Satria: UI/UX Designer and DevOps, app.setup.ts shared prefix and CORS setup, @pulih/api (NestJS backend) (+14 more)

### Community 17 - "pnpm Build Allowlist"
Cohesion: 0.11
Nodes (18): dependencies, class-transformer@^0.5.1, class-validator@^0.15.1, @nestjs/common@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/swagger@^12.1.3, @prisma/adapter-pg@^7.10.1, @prisma/client@^7.10.1 (+10 more)

### Community 18 - "Scope priorities P0 P1 P2"
Cohesion: 0.16
Nodes (28): 90-second demo and submission plan, F02 Ruang Cerita (text-only community feed), F03 Nyala (check-in, streaks, milestones), F04 Karya (paid work from verified partners), F05 Pemulihan keuangan, F06 Bantuan dan konsultasi, F06 P1 proposed pilot offers optional introductory and paid sessions, F06 professional registration practice scope and clinic affiliation verification (+20 more)

### Community 19 - "app-shell.tsx"
Cohesion: 0.24
Nodes (17): ICON_MAP, NavIcon(), PublicHeader(), CardFooter(), Separator(), Sheet, SheetClose, SheetContent (+9 more)

### Community 20 - "api-exception.filter.ts"
Cohesion: 0.29
Nodes (3): ApiExceptionFilter, messages, ValidationException

### Community 21 - "editorial.service.ts"
Cohesion: 0.17
Nodes (10): applyRevision(), auditTransition(), categoryId(), editable(), EditorialService, getArticle(), hasUnsupportedText(), normalizedSources() (+2 more)

### Community 22 - "Nest CLI Config"
Cohesion: 0.22
Nodes (8): allowBuilds, esbuild, prisma, @prisma/engines, @scarf/scarf, sharp, unrs-resolver, packages

### Community 23 - "Shared Contract Types"
Cohesion: 0.25
Nodes (7): env, node, ignorePatterns, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 24 - "Definition of Done and Handoff"
Cohesion: 0.22
Nodes (13): Daily check-in SQL constraints on user date, urge, triggers and revision, Private recovery tables deny public and grant limited runtime access, AuditLog model, CheckinTrigger enum for predefined triggers, Consent model, DailyCheckin model with unique user and local date, PostgreSQL datasource, GamblingStatus enum NO YES SKIP (+5 more)

### Community 25 - "Per-task workflow (understand, check, propose, wait, implement, test, report)"
Cohesion: 0.15
Nodes (11): Backend standards (NestJS, Prisma, Supabase), Milestones M1-M5 and release gates, Optional tools: rtk and graphify, Security and privacy rules, Per-task workflow (understand, check, propose, wait, implement, test, report), Plan, report, and cross-role request templates, Testing strategy and critical test cases, User roles (Guest, User, Partner, Professional, Moderator, Admin) (+3 more)

### Community 26 - "Prisma Configuration"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 27 - "editorial.controller.ts"
Cohesion: 0.11
Nodes (21): @nestjs/core@^12.0.1, ProfileSetupRequiredException, ALLOW_CONSENT_SETUP, ALLOW_UNINITIALIZED, AllowConsentSetup(), AllowUninitialized(), Public(), PUBLIC_ROUTE (+13 more)

### Community 28 - "ModuleShellPage"
Cohesion: 0.12
Nodes (16): AdminPage(), ModerationPage(), PartnerPage(), ProfessionalPage(), BantuanPage(), SkriningPage(), CeritaPage(), CheckInPage() (+8 more)

### Community 30 - "users.controller.ts"
Cohesion: 0.12
Nodes (6): ReportProfileSetupRequired(), ProfileEnvelopeDto, ProfileResponseDto, ProfileSetupRequiredDto, ProfileSetupRequiredEnvelopeDto, UsersController

### Community 31 - "article.dto.ts"
Cohesion: 0.15
Nodes (13): ArchiveArticleDto, ArticlePageQuery, ArticleRevisionDto, ArticleSlugDto, ArticleSourceDto, CreateArticleDto, EditorialArticleQuery, PublicArticleQuery (+5 more)

### Community 32 - "auth-runtime.ts"
Cohesion: 0.09
Nodes (12): jose@^6.2.18, AuthConfig, readAuthConfig(), valid, AuthRuntime, AuthService, setup(), EmailVerifier (+4 more)

### Community 33 - "Pulih Product Requirements Document v1.2"
Cohesion: 0.11
Nodes (23): Pulih Product Requirements Document v1.2, Actors and persona Andi, AduanKonten and CekRekening official channels, Brand identity and asset specs, TECHCOMFEST 2027 competition fit and rules, Design direction (warm calm editorial), Design token rules (WCAG AA, light theme first), PRD references R1 to R15 (+15 more)

### Community 36 - "Database schema and ERD"
Cohesion: 0.14
Nodes (19): D-021 Consent action idempotency key scoped per user for 24 hours, D-024 F06 public referrals P0 and proposed verified-provider pilot P1, WBS 1.8 frontend consent contract and 24-hour idempotency, F06 P0 referrals and P1 pilot design handoff, Professional booking service, Database schema and ERD, F06 P1 optional free introductory and separate paid appointments, F06 professional credentials revalidation and inactive verification gate (+11 more)

### Community 37 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 38 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^1.83.0, next@16.4.6, @pulih/contracts@workspace:*, @radix-ui/react-slot@^1.5.0, react@19.3.0 (+9 more)

### Community 47 - "app/layout.tsx"
Cohesion: 0.43
Nodes (4): metadata, RootLayout(), makeQueryClient(), QueryProvider()

### Community 50 - "ref_vitest"
Cohesion: 0.07
Nodes (37): getTabPanelProps(), Harness(), ITEMS, TabItem, Tabs(), focusTab(), onKeyDown(), TabsProps (+29 more)

### Community 51 - "Rencana pekerjaan"
Cohesion: 0.18
Nodes (10): 1. Kontrak dan konfigurasi, 2. Verifikasi JWT dan identitas, 3. Profil, role, dan ownership, 4. Consent dan audit, 5. Verifikasi dan handoff, Batas global, Fokus review, Keputusan untuk ditinjau (+2 more)

### Community 52 - "Production API, web and Caddy Compose stack"
Cohesion: 0.08
Nodes (25): Compose API service with private port 3001, Compose Caddy service exposes ports 80 and 443, Production API, web and Caddy Compose stack, Compose web service with private port 3000, D-027 moves web from Vercel to standalone VPS hosting, Docker multi-stage image, compose, and Caddy reverse proxy, Operational checklist, backup, and troubleshooting, CI/CD release checklist and rollback (+17 more)

### Community 55 - "Tech stack and decisions"
Cohesion: 0.13
Nodes (24): F00 Akun dan privasi (foundation), Non-functional requirements NFR-01 to NFR-10, Audit log and consent records, Authentication flow (Supabase JWT verified in NestJS), Assumptions and decisions register, Deployment infrastructure: DEPA hosts web and API behind Caddy, GHCR images (D-027), Application-level envelope encryption, Environment variables (+16 more)

### Community 56 - "WBS 1.8: Autentikasi, otorisasi, dan consent"
Cohesion: 0.25
Nodes (7): Identitas dan akses, Kontrak API, Pendekatan verifikasi, Riwayat consent, Tes dan performa, Tujuan dan batas, WBS 1.8: Autentikasi, otorisasi, dan consent

### Community 57 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 58 - "editorial.service.ts"
Cohesion: 0.10
Nodes (16): articlePage(), articlePageBoundary(), category, contentTextFields, editorDetail, EditorialRow, editorSummary, ArticleSummaryRow (+8 more)

### Community 59 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 60 - "WBS 1.7: Fondasi database"
Cohesion: 0.33
Nodes (5): Bukti penerimaan, Data dan keamanan, Pendekatan, Tujuan dan batas, WBS 1.7: Fondasi database

### Community 61 - "vitest.config.mts"
Cohesion: 0.40
Nodes (4): vite-tsconfig-paths@^6.1.1, @vitejs/plugin-react@^6.3.0, vite-tsconfig-paths, @vitejs/plugin-react

### Community 62 - "WBS 1.7 Implementation Plan"
Cohesion: 0.40
Nodes (4): Batas, Kondisi yang harus diselesaikan, Langkah, WBS 1.7 Implementation Plan

### Community 63 - "editorial.controller.ts"
Cohesion: 0.19
Nodes (17): ArticleCategoriesEnvelopeDto, ArticleCategoryDto, ArticleDecisionReasonDto, ArticlePageMetaDto, ArticleSummaryDto, EditorialArticleDto, EditorialArticleEnvelopeDto, EditorialArticlesEnvelopeDto (+9 more)

### Community 64 - "onboarding-flow.tsx"
Cohesion: 0.11
Nodes (36): metadata, UserLayout(), metadata, PengaturanPage(), LoadingState(), LoadingStateProps, Checkbox, CheckboxProps (+28 more)

### Community 65 - "F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine"
Cohesion: 0.07
Nodes (28): D-023 F01 single admin editorial flow with independent and clinical review, D-025 verified profile setup required and consent document discovery, WBS 2.1 migration and editorial behavior tested in disposable local PostgreSQL, not applied to Supabase, F01 editorial schema and API handoff for WBS 2.1 and 2.2, WBS 1.9 onboarding handoff for profile setup consent documents and email verification, WBS 2.2 frontend education routes, local calculator and published content dependency, F01 P0 Pulih articles and attributed original external summaries, F01 P1 verified-user article submissions after moderation readiness (+20 more)

### Community 70 - "@nestjs/common"
Cohesion: 0.13
Nodes (21): AppModule, API_PREFIX, configureApp(), parseCorsOrigins(), validationFields, API_DOCS_PATH, createApiDocument(), setupApiDocs() (+13 more)

### Community 71 - "react"
Cohesion: 0.12
Nodes (24): ButtonProps, FieldMessage(), FieldMessageProps, describedBy(), FormField(), FormFieldProps, Input, InputProps (+16 more)

### Community 72 - "edukasi/page.tsx"
Cohesion: 0.11
Nodes (24): categories, detail, renderEdukasi(), summary, buildHref(), EdukasiPage(), EdukasiPageProps, instant (+16 more)

### Community 73 - "PrismaService"
Cohesion: 0.10
Nodes (13): pg@^8.23.1, ConsentService, active, expected, grantedAt, revokedAt, setup(), PrismaService (+5 more)

### Community 74 - "Streak and milestone computation rules"
Cohesion: 0.25
Nodes (8): Nyala migration and smoke on Supabase dev; real JWT and web integration pending, Nyala corrections preserve original local date and timezone and lifetime milestone totals, Nyala transactional owner lock, idempotency, revision and milestone logic, PUT recovery check-in with owner revision and Idempotency-Key, Check-in PUT retry and revision conflict contract, Nyala dual streaks count SKIP as check-in and today missing as provisional, Nyala local timezone, asOfDate, emptyDays, and todayProvisional summary, Streak and milestone computation rules

### Community 75 - "Article model"
Cohesion: 0.29
Nodes (7): Editorial article published-review and revision constraints, Article decision reasons revision key and restricted runtime grants, Private education table grants restrict anonymous access and runtime writes, Article model, ArticleCategory model, ArticleDecisionReason immutable-by-runtime model, ArticleEditor model

### Community 76 - "dashboard/page.tsx"
Cohesion: 0.27
Nodes (16): JedaPage(), HomePage(), UnavailableState(), UnavailableStateProps, Badge(), BadgeProps, badgeVariants, Card() (+8 more)

### Community 77 - "consent-panel.tsx"
Cohesion: 0.12
Nodes (27): AuthApiErrorContext, accessToken(), ConsentDocument, consentErrorNode(), ConsentMutationInput, shouldRetryConsentQuery(), useActiveConsents(), useConsentMutation() (+19 more)

### Community 79 - "Milestone model with unique code and threshold"
Cohesion: 0.67
Nodes (3): Milestone and user milestone tables with six seeded thresholds, Milestone model with unique code and threshold, UserMilestone model keyed by user and milestone

### Community 84 - "WBS 2.3 Nyala check-in calendar summary and milestones handoff"
Cohesion: 0.67
Nodes (3): Nyala frontend revision and idempotent retry integration handoff, Nyala migration tested on temporary PostgreSQL; Supabase dev and web smoke pending, WBS 2.3 Nyala check-in calendar summary and milestones handoff

### Community 85 - "WBS 2.3 Nyala Backend Implementation Plan"
Cohesion: 0.67
Nodes (3): WBS 2.3 Nyala Backend Implementation Plan, Nyala hosted migration is a separate rollout step, Nyala planned HTTP unit concurrency and encryption tests

### Community 87 - "users.service.ts"
Cohesion: 0.10
Nodes (15): metadata, pipe, UpdateProfileDto, ProfileRecord, profileSelect, profileView(), retryView(), expected (+7 more)

### Community 88 - "RecordConsentDto"
Cohesion: 0.15
Nodes (7): CONSENT_PURPOSES, purposes, RecordConsentDto, metadata, pipe, valid, RecordConsentRequest

### Community 89 - "auth-routes.spec.tsx"
Cohesion: 0.13
Nodes (16): AturUlangPasswordPage(), metadata, metadata, LoginPage(), metadata, LupaPasswordPage(), metadata, metadata (+8 more)

### Community 90 - "schema.ts"
Cohesion: 0.12
Nodes (21): adultConsent, bootstrapProfileSchema, CONSENT_PURPOSES, email, loginSchema, NewPasswordInput, password, PASSWORD_MIN (+13 more)

### Community 91 - "AppShell"
Cohesion: 0.13
Nodes (16): AdminLayout(), metadata, metadata, PartnerLayout(), metadata, ProfessionalLayout(), AppShell(), AppShellProps (+8 more)

### Community 100 - "alert.tsx"
Cohesion: 0.25
Nodes (15): metadata, VerifikasiEmailPage(), ErrorState(), ErrorStateProps, Alert(), AlertDescription(), AlertProps, AlertTitle() (+7 more)

### Community 101 - "getSupabaseBrowserClient"
Cohesion: 0.15
Nodes (16): useShellProfile(), getAccessToken(), OnboardingSignOutButton(), handleSignOut(), retryBootstrap(), SessionControls(), signOut(), SessionControlsProps (+8 more)

### Community 102 - "[slug]/page.tsx"
Cohesion: 0.16
Nodes (15): ArticlePage(), ArticlePageProps, generateMetadata(), instant, ArticleBody(), ArticleBodyProps, SourcesList(), SourcesListProps (+7 more)

### Community 104 - "@nestjs/common"
Cohesion: 0.22
Nodes (7): AuthModule, ConsentModule, EducationModule, InterventionModule, RecoveryModule, UsersModule, @nestjs/common

### Community 105 - "route.ts"
Cohesion: 0.15
Nodes (12): ALLOWED_OTP_TYPES, CallbackClientFactory, CallbackSupabaseClient, exchangeCodeForSession(), GET(), handleAuthCallback(), isEmailOtpType(), config (+4 more)

### Community 106 - "next"
Cohesion: 0.20
Nodes (9): nextConfig, AuthLayout(), EmptyState(), EmptyStateProps, HelpCta(), HelpCtaProps, Button, buttonVariants (+1 more)

### Community 107 - "dialog.tsx"
Cohesion: 0.27
Nodes (11): Dialog, DialogClose, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger (+3 more)

### Community 108 - "recovery.dto.ts"
Cohesion: 0.24
Nodes (8): datePattern, CheckinEntryDto, CheckinListEnvelopeDto, CheckinRangeDto, CheckinSaveDto, CheckinSaveEnvelopeDto, RecoverySummaryDto, RecoverySummaryEnvelopeDto

### Community 110 - "BootstrapProfileDto"
Cohesion: 0.15
Nodes (5): BootstrapProfileDto, metadata, pipe, valid, BootstrapProfileRequest

### Community 112 - "DEPA VPS provisioning and DNS plan"
Cohesion: 0.17
Nodes (12): Two-phase Ubuntu VPS bootstrap, Configure UFW firewall, Phase 2 SSH hardening with validation and rollback, Atomic SSH authorized_keys merge and replacement, Phase 1 deploy user and SSH key setup, Synthetic authorized_keys merge and failure tests, Cloudflare DNS-only ACME followed by verified proxy, Separate local, staging and competition environments (+4 more)

### Community 113 - "web/package.json"
Cohesion: 0.18
Nodes (10): @radix-ui/react-dialog@^1.3.1, @types/node@^20, @types/react@^19, @types/node, name, private, type, version (+2 more)

### Community 114 - "index.ts"
Cohesion: 0.24
Nodes (9): components, $defs, operations, paths, webhooks, ApiError, ApiMeta, ApiSuccess (+1 more)

### Community 115 - "consent-response.dto.ts"
Cohesion: 0.31
Nodes (6): view(), ConsentEnvelopeDto, ConsentListEnvelopeDto, ConsentResponseDto, ConsentPurpose, ConsentRecord

### Community 116 - "calculator.ts"
Cohesion: 0.27
Nodes (8): calculateLoss(), CalculatorErrorField, CalculatorInput, CalculatorResult, MAX_FREQUENCY, MONTHS_PER_YEAR, CalculatorPanel(), handleSubmit()

### Community 117 - "recovery-note.ts"
Cohesion: 0.47
Nodes (7): activeKey(), checkinRequestHash(), decryptCheckinNote(), encryptCheckinNote(), noteScope(), seal(), unseal()

### Community 118 - "consent-document.dto.ts"
Cohesion: 0.39
Nodes (6): RequiredConsentPurpose, requiredConsentPurposes, ConsentDocumentDto, ConsentDocumentsEnvelopeDto, ConsentDocumentsUnavailableDto, ConsentDocumentsUnavailableEnvelopeDto

### Community 119 - "seed.mjs"
Cohesion: 0.29
Nodes (4): prisma@7.10.1, client, roles, prisma

### Community 120 - "consent-version.ts"
Cohesion: 0.62
Nodes (5): asDocument(), assertCurrentConsentVersion(), asVersion(), listRequiredConsentDocuments(), readVersionConfig()

### Community 121 - "WBS 2.5 Jeda implementation, Supabase dev migration and frontend handoff"
Cohesion: 0.70
Nodes (5): D-026: five approved non-clinical Jeda templates and consent-gated history, WBS 2.5 Jeda implementation, Supabase dev migration and frontend handoff, Jeda owned session creation requires active intervention consent and idempotency, Jeda public approved templates, non-clinical scope and crisis referral, Jeda public static fallback when API unavailable

## Knowledge Gaps
- **126 isolated node(s):** `F06 P0 referrals and P1 pilot design handoff`, `F06 professional registration practice scope and clinic affiliation verification`, `F06 P0 public verified referral directory and crisis support`, `F06 private evidence access audit and retention before real documents`, `PostgreSQL datasource` (+121 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 654 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `auth-runtime.ts`, `intervention.service.ts`, `@nestjs/common`, `RecordConsentDto`, `health.controller.ts`, `PrismaService`, `api/package.json`, `BootstrapProfileDto`, `RecoveryService`, `pnpm Build Allowlist`, `api-exception.filter.ts`, `recovery-note.ts`, `users.service.ts`, `consent-version.ts`, `editorial.service.ts`, `editorial.controller.ts`, `editorial.controller.ts`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **What connects `F06 P0 referrals and P1 pilot design handoff`, `F06 professional registration practice scope and clinic affiliation verification`, `F06 P0 public verified referral directory and crisis support` to the rest of the system?**
  _126 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `intervention.service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.060350877192982454 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `onboarding-flow.tsx`, `alert.tsx`, `getSupabaseBrowserClient`, `dependencies`, `[slug]/page.tsx`, `edukasi/page.tsx`, `route.ts`, `react`, `dashboard/page.tsx`, `app/layout.tsx`, `web/package.json`, `app-shell.tsx`, `auth-routes.spec.tsx`, `(public)/layout.tsx`, `AppShell`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `@supabase/supabase-js` connect `auth-runtime.ts` to `getSupabaseBrowserClient`, `route.ts`, `api/package.json`, `pnpm Build Allowlist`, `ref_vitest`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `Product invariants (non-negotiable)` be split into smaller, more focused modules?**
  _Cohesion score 0.07196969696969698 - nodes in this community are weakly interconnected._