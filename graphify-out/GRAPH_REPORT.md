# Graph Report - lepas  (2026-11-30)

## Corpus Check
- 171 files · ~71,749 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 5, .example 2, .toml 1)

## Summary
- 1303 nodes · 2519 edges · 96 communities (61 shown, 35 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 75 edges (avg confidence: 0.84)
- Token cost (no usage recorded by local CLI): 0 input · 0 output

## Graph Freshness
- Working-tree update for WBS 1.9 onboarding and WBS 2.1 education. Base commit: `bf0f4e89`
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
- client.ts
- Setup and Bootstrap Guide
- pnpm Build Allowlist
- api/package.json
- cn
- AuthService
- editorial.service.ts
- Nest CLI Config
- Shared Contract Types
- Definition of Done and Handoff
- Per-task workflow (understand, check, propose, wait, implement, test, report)
- Prisma Configuration
- auth-guard.spec.ts
- ModuleShellPage
- D-013 private schema and development database integration tests
- users.controller.ts
- article.dto.ts
- auth-runtime.ts
- Pulih Product Requirements Document v1.2
- Roles
- generate-contracts.mjs
- users.service.ts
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
- CI/CD release checklist and rollback
- EditorialController
- main.ts
- WBS 1.8: Autentikasi, otorisasi, dan consent
- scripts
- education.service.ts
- eslint.config.mjs
- WBS 1.7: Fondasi database
- vitest.config.mts
- WBS 1.7 Implementation Plan
- editorial.controller.ts
- @nestjs/mau@^0.2.6
- F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine
- D-014 separate pulih_runtime login and migration credentials
- WBS 1.7 private schema migration and runtime role in development
- Opt-in database integration tests with rollback in dev
- Private schema pulih_private and limited pulih_runtime database role
- app.setup.ts
- @nestjs/common
- UpdateProfileDto
- PrismaService
- users.controller.ts
- Article model
- @nestjs/schematics@^12.0.0
- oxlint@^1.58.0
- oxlint-tsgolint@^7.0.2001
- vite@^8.0.0
- Article categories table and three initial categories
- ArticleKind enum INTERNAL or EXTERNAL
- ArticleStatus enum and editorial transitions
- IdempotencyKey model
- UsersService
- index.ts
- Product invariants (non-negotiable)
- D-022 Opt-in concurrent consent tests with temporary committed synthetic fixtures
- D-015 One active consent per purpose and explicit atomic version replacement
- D-016 Bootstrap conflicting data returns 409; profile update excludes roles
- D-017 Consent purposes and server-configured current document versions
- D-018 Revoke consent by ID to prevent stale action revoking a new grant
- D-019 Active terms and privacy required with setup exceptions
- D-020 Client-generated consent ID reused for retries
- F06 real booking and credentials require verified provider and operational readiness

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 48 edges
2. `cn()` - 38 edges
3. `ModuleShellPage()` - 38 edges
4. `AppShell()` - 22 edges
5. `scripts` - 22 edges
6. `react` - 21 edges
7. `PrismaService` - 20 edges
8. `compilerOptions` - 20 edges
9. `next` - 18 edges
10. `AGENTS.md (Pulih coding agent instructions)` - 18 edges

## Surprising Connections (you probably didn't know these)
- `Competition rules affecting design (25% UI/UX, no templates)` --semantically_similar_to--> `TECHCOMFEST 2027 rules affecting work`  [INFERRED] [semantically similar]
  docs/UI-UX-Brief.md → AGENTS.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Definition of Done and CI pipeline`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Design Definition of Done and QA schedule`  [INFERRED] [semantically similar]
  AGENTS.md → docs/UI-UX-Brief.md
- `Milestones M1-M5 and release gates` --semantically_similar_to--> `Milestone gates and release evidence`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)` --semantically_similar_to--> `Git flow (work branch, PR to develop, merge commit)`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Design to implementation to release handoff chain** — docs_ui_ux_brief_handoff_flow, docs_setup_design_handoff, docs_ui_ux_brief_design_qa, agents_review_matrix [INFERRED 0.85]
- **Web App competition requirements (rulebooks, submission, judging, restrictions)** — docs_rulebook_general_rulebook, docs_rulebook_webapp_rulebook, docs_rulebook_webapp_submission_requirements, docs_rulebook_webapp_judging_criteria, docs_rulebook_webapp_work_restrictions [INFERRED 0.85]
- **Verified onboarding and consent document discovery** — docs_decisions_d025_onboarding_contract, docs_tdd_verified_profile_setup, docs_tdd_consent_document_catalog, docs_setup_consent_catalog_configuration [EXTRACTED 1.00]
- **WBS 2.1 editorial review revision protection and immutable reasons** — docs_tdd_article_independent_review_gate, docs_tdd_clinical_review_hold_and_attestation, docs_tdd_editorial_mutation_revision_check, docs_tdd_editorial_reason_history, apps_api_prisma_schema_articledecisionreason [EXTRACTED 1.00]

## Communities (96 total, 35 thin omitted)

### Community 0 - "PRD and TDD Product Design"
Cohesion: 0.05
Nodes (79): D-021 Consent action idempotency key scoped per user for 24 hours, D-024 F06 public referrals P0 and proposed verified-provider pilot P1, WBS 1.8 frontend consent contract and 24-hour idempotency, F06 P0 referrals and P1 pilot design handoff, AduanKonten and CekRekening official channels, 90-second demo and submission plan, PRD references R1 to R15, F00 Akun dan privasi (foundation) (+71 more)

### Community 1 - "web/package.json"
Cohesion: 0.11
Nodes (25): devDependencies, jsdom@^31.0.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/node@^20, @types/react@^19 (+17 more)

### Community 2 - "20261129110000_initial_foundation/migration.sql"
Cohesion: 0.18
Nodes (15): audit_logs_actor_id_idx, audit_logs_entity_type_entity_id_occurred_at_idx, consents_user_id_purpose_granted_at_idx, profiles_auth_user_id_key, profiles_username_lower_key, "pulih_private"."audit_logs", "pulih_private"."consents", "pulih_private"."profiles" (+7 more)

### Community 3 - "Product invariants (non-negotiable)"
Cohesion: 0.15
Nodes (13): Common pnpm commands and Vitest/ESM rule, TECHCOMFEST 2027 rules affecting work, Monorepo structure (apps/web, apps/api, packages/contracts), Undecided items (logo, palette, domain, Node version, partners, etc.), Repository bootstrap (pnpm workspace, Next.js, NestJS), Environment variables for web and API, Prisma 7.10.1 setup (prisma-client generator, DIRECT_URL, pg adapter), Competition rules affecting design (25% UI/UX, no templates) (+5 more)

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
Cohesion: 0.18
Nodes (5): HealthController, HealthModule, HealthService, HealthStatus, Public()

### Community 10 - "Decision log (docs/decisions.md)"
Cohesion: 0.14
Nodes (18): AGENTS.md (Pulih coding agent instructions), @pulih/web (Next.js frontend), Web scaffold status (WBS 1.6 pending), CLAUDE.md (imports AGENTS.md), Decision log (docs/decisions.md), D-002 to D-005 (GitHub identities, oxlint any=warn, F06 alignment, T07 test), Handoff: Farros (Project Lead, Backend), WBS 1.5 monorepo scaffold (PR #3 and CI, 1.5 completed) (+10 more)

### Community 11 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, @nestjs/cli@^12.0.0, @nestjs/testing@^12.0.1, prettier@^3.4.2, source-map-support@^0.5.21, supertest@^7.0.0, @types/node@^24.0.0, @types/pg@^8.23.1 (+9 more)

### Community 12 - "devDependencies"
Cohesion: 0.15
Nodes (19): NestJS agent skills (.claude/skills, .agents/skills), Three competitions: CTF, UI/UX Design, Web Application, Discrepancy table between General and WebApp rulebooks, Finalist rules (top 10, waiting list 11-13, re-registration), Registration process (website, Twibbon, Midtrans payment, verification), General Rulebook TECHCOMFEST 2027, Competition schedule (Oct 2026 to Jan 2027), SDG 3, 8, 16 alignment (+11 more)

### Community 13 - "Design Brief and Invariants"
Cohesion: 0.13
Nodes (16): description, devDependencies, typescript@^6.0.2, vitest@^4.1.2, exports, files, typescript, vitest (+8 more)

### Community 14 - "API Package Metadata"
Cohesion: 0.12
Nodes (14): exclude, extends, compilerOptions, declaration, isolatedModules, module, moduleResolution, outDir (+6 more)

### Community 15 - "client.ts"
Cohesion: 0.40
Nodes (7): ApiClientError, apiRequest(), ApiRequestOptions, getApiBaseUrl(), getApiHealth(), isApiErrorBody(), ApiFieldError

### Community 16 - "Setup and Bootstrap Guide"
Cohesion: 0.14
Nodes (14): app.setup.ts shared prefix and CORS setup, @pulih/api (NestJS backend), Blocker: branch protection denied on private free-plan repo, WBS 1.7 database foundation and WBS 1.8 JWT auth and consent, Work restrictions (no templates, no website builders, no SARA/porn/promotion), API health endpoint and Swagger docs, Daily pnpm commands, Environment variable configuration (.env) (+6 more)

### Community 17 - "pnpm Build Allowlist"
Cohesion: 0.10
Nodes (20): dependencies, class-transformer@^0.5.1, class-validator@^0.15.1, jose@^6.2.18, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/swagger@^12.1.3 (+12 more)

### Community 18 - "api/package.json"
Cohesion: 0.14
Nodes (13): author, description, @types/express@^5.0.0, typescript@^6.0.2, @vitest/coverage-v8@^4.1.2, typescript, license, name (+5 more)

### Community 19 - "cn"
Cohesion: 0.05
Nodes (87): nextConfig, AdminLayout(), metadata, AuthLayout(), metadata, LoginPage(), metadata, PartnerLayout() (+79 more)

### Community 20 - "AuthService"
Cohesion: 0.26
Nodes (3): AuthRuntime, AuthService, setup()

### Community 21 - "editorial.service.ts"
Cohesion: 0.13
Nodes (16): applyRevision(), auditTransition(), category, categoryId(), contentTextFields, editable(), editorDetail, EditorialActor (+8 more)

### Community 22 - "Nest CLI Config"
Cohesion: 0.22
Nodes (8): allowBuilds, esbuild, prisma, @prisma/engines, @scarf/scarf, sharp, unrs-resolver, packages

### Community 23 - "Shared Contract Types"
Cohesion: 0.25
Nodes (7): env, node, ignorePatterns, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 24 - "Definition of Done and Handoff"
Cohesion: 0.43
Nodes (8): AuditLog model, Consent model, PostgreSQL datasource, Profile model, ProfileStatus enum, pulih_private schema, Role model, UserRole model

### Community 25 - "Per-task workflow (understand, check, propose, wait, implement, test, report)"
Cohesion: 0.22
Nodes (8): Backend standards (NestJS, Prisma, Supabase), Optional tools: rtk and graphify, Security and privacy rules, Per-task workflow (understand, check, propose, wait, implement, test, report), Plan, report, and cross-role request templates, Testing strategy and critical test cases, User roles (Guest, User, Partner, Professional, Moderator, Admin), Seven work gates (discussion, debugging, TDD, security, UI, verification, code context)

### Community 26 - "Prisma Configuration"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 27 - "auth-guard.spec.ts"
Cohesion: 0.18
Nodes (12): ProfileSetupRequiredException, ALLOW_CONSENT_SETUP, ALLOW_UNINITIALIZED, AllowConsentSetup(), AllowUninitialized(), PUBLIC_ROUTE, REPORT_PROFILE_SETUP_REQUIRED, REQUIRED_ROLES (+4 more)

### Community 28 - "ModuleShellPage"
Cohesion: 0.11
Nodes (19): AdminPage(), ModerationPage(), RegisterPage(), PartnerPage(), ProfessionalPage(), BantuanPage(), EdukasiPage(), SkriningPage() (+11 more)

### Community 31 - "article.dto.ts"
Cohesion: 0.15
Nodes (12): ArchiveArticleDto, ArticlePageQuery, ArticleRevisionDto, ArticleSlugDto, ArticleSourceDto, CreateArticleDto, EditorialArticleQuery, PublicArticleQuery (+4 more)

### Community 32 - "auth-runtime.ts"
Cohesion: 0.12
Nodes (8): AuthConfig, readAuthConfig(), valid, EmailVerifier, JwtVerificationConfig, JwtVerifier, jose, @supabase/supabase-js

### Community 33 - "Pulih Product Requirements Document v1.2"
Cohesion: 0.16
Nodes (19): Satria: UI/UX Designer and DevOps, Pulih Product Requirements Document v1.2, Actors and persona Andi, Brand identity and asset specs, TECHCOMFEST 2027 competition fit and rules, Design direction (warm calm editorial), Design token rules (WCAG AA, light theme first), Judi Pasti Rugi reference site (+11 more)

### Community 34 - "Roles"
Cohesion: 0.07
Nodes (15): Roles(), ExampleController, ConsentController, asDocument(), assertCurrentConsentVersion(), asVersion(), listRequiredConsentDocuments(), readVersionConfig() (+7 more)

### Community 35 - "generate-contracts.mjs"
Cohesion: 0.14
Nodes (4): openapi-typescript@^7.13.0, prisma@7.10.1, openapi-typescript, prisma

### Community 36 - "users.service.ts"
Cohesion: 0.16
Nodes (5): BootstrapProfileDto, metadata, pipe, valid, BootstrapProfileRequest

### Community 37 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 38 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^1.83.0, next@16.4.6, @pulih/contracts@workspace:*, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-slot@^1.5.0 (+10 more)

### Community 47 - "app/layout.tsx"
Cohesion: 0.23
Nodes (8): metadata, RootLayout(), clearPrivateQueryCache(), queryKeys, QueryScope, makeQueryClient(), QueryProvider(), @tanstack/react-query

### Community 50 - "Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)"
Cohesion: 0.16
Nodes (15): Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main), Commit rules (atomic, no AI attribution), Definition of Ready and Definition of Done, Farros: Project Lead and Backend Engineer, Frontend standards (Next.js, accessibility, tokens, mock data), Identify who is working (git config, branch, ask once), Iqbal: Frontend Engineer, Pull request rules and description contents (+7 more)

### Community 51 - "Rencana pekerjaan"
Cohesion: 0.18
Nodes (10): 1. Kontrak dan konfigurasi, 2. Verifikasi JWT dan identitas, 3. Profil, role, dan ownership, 4. Consent dan audit, 5. Verifikasi dan handoff, Batas global, Fokus review, Keputusan untuk ditinjau (+2 more)

### Community 52 - "CI/CD release checklist and rollback"
Cohesion: 0.22
Nodes (9): Milestones M1-M5 and release gates, WBS Google Sheet (read before work, update after with evidence), Docker multi-stage image, compose, and Caddy reverse proxy, Milestone gates and release evidence, Operational checklist, backup, and troubleshooting, CI/CD release checklist and rollback, Vercel, Cloudflare DNS, CORS configuration, VPS DEPA setup (Ubuntu, SSH, firewall, Docker) (+1 more)

### Community 54 - "EditorialController"
Cohesion: 0.19
Nodes (3): PublishArticleDto, editorialActor(), EditorialController

### Community 55 - "main.ts"
Cohesion: 0.39
Nodes (6): API_DOCS_PATH, createApiDocument(), setupApiDocs(), shouldServeApiDocs(), bootstrap(), @nestjs/core

### Community 56 - "WBS 1.8: Autentikasi, otorisasi, dan consent"
Cohesion: 0.25
Nodes (7): Identitas dan akses, Kontrak API, Pendekatan verifikasi, Riwayat consent, Tes dan performa, Tujuan dan batas, WBS 1.8: Autentikasi, otorisasi, dan consent

### Community 57 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 58 - "education.service.ts"
Cohesion: 0.12
Nodes (8): articlePage(), articlePageBoundary(), EducationController, ArticleSummaryRow, categoryFields, EducationService, publicSummary(), summaryFields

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
Nodes (16): ArticleCategoriesEnvelopeDto, ArticleCategoryDto, ArticleDecisionReasonDto, ArticlePageMetaDto, ArticleSummaryDto, EditorialArticleDto, EditorialArticleEnvelopeDto, EditorialArticlesEnvelopeDto (+8 more)

### Community 65 - "F01 DRAFT REVISION_REQUIRED PENDING_REVIEW PUBLISHED ARCHIVED editorial state machine"
Cohesion: 0.07
Nodes (27): D-023 F01 single admin editorial flow with independent and clinical review, D-025 verified profile setup required and consent document discovery, WBS 2.1 migration and editorial behavior tested in disposable local PostgreSQL, not applied to Supabase, F01 editorial schema and API handoff for WBS 2.1 and 2.2, WBS 1.9 onboarding handoff for profile setup consent documents and email verification, F01 P0 Pulih articles and attributed original external summaries, F01 P1 verified-user article submissions after moderation readiness, F01 independent reviewer and professional review for clinical guidance (+19 more)

### Community 70 - "app.setup.ts"
Cohesion: 0.13
Nodes (15): AppModule, API_PREFIX, configureApp(), parseCorsOrigins(), validationFields, ApiExceptionFilter, messages, ValidationException (+7 more)

### Community 71 - "@nestjs/common"
Cohesion: 0.30
Nodes (5): AuthModule, ConsentModule, EducationModule, UsersModule, @nestjs/common

### Community 72 - "UpdateProfileDto"
Cohesion: 0.18
Nodes (5): metadata, pipe, UpdateProfileDto, UpdateProfileRequest, class-validator

### Community 73 - "PrismaService"
Cohesion: 0.05
Nodes (30): pg@^8.23.1, client, roles, ConsentService, active, expected, grantedAt, revokedAt (+22 more)

### Community 74 - "users.controller.ts"
Cohesion: 0.46
Nodes (5): ProfileEnvelopeDto, ProfileResponseDto, ProfileSetupRequiredDto, ProfileSetupRequiredEnvelopeDto, @nestjs/swagger

### Community 75 - "Article model"
Cohesion: 0.29
Nodes (7): Editorial article published-review and revision constraints, Article decision reasons revision key and restricted runtime grants, Private education table grants restrict anonymous access and runtime writes, Article model, ArticleCategory model, ArticleDecisionReason immutable-by-runtime model, ArticleEditor model

### Community 87 - "UsersService"
Cohesion: 0.18
Nodes (11): ProfileRecord, profileSelect, profileView(), retryView(), expected, input, row, setup() (+3 more)

### Community 88 - "index.ts"
Cohesion: 0.24
Nodes (9): components, $defs, operations, paths, webhooks, ApiError, ApiMeta, ApiSuccess (+1 more)

### Community 89 - "Product invariants (non-negotiable)"
Cohesion: 0.40
Nodes (5): Module map F00-F14 to NestJS modules, routes, tables, Pulih product context (five pillars, Recovery-to-Opportunity), General prohibitions, Figma file structure and naming rules, Screen inventory and handoff deadlines (2-12 Dec)

## Knowledge Gaps
- **87 isolated node(s):** `PostgreSQL datasource`, `Prisma client generator`, `Prisma migrate deploy with reviewed migration and Supabase auth dependency`, `Idempotent seed for five account roles`, `Prisma migration deploy and idempotent role seed commands` (+82 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 470 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **35 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `auth-runtime.ts`, `Roles`, `users.service.ts`, `app.setup.ts`, `UpdateProfileDto`, `health.controller.ts`, `PrismaService`, `users.controller.ts`, `pnpm Build Allowlist`, `api/package.json`, `AuthService`, `editorial.service.ts`, `UsersService`, `main.ts`, `education.service.ts`, `auth-guard.spec.ts`, `editorial.controller.ts`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **What connects `PostgreSQL datasource`, `Prisma client generator`, `Prisma migrate deploy with reviewed migration and Supabase auth dependency` to the rest of the system?**
  _87 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD and TDD Product Design` be split into smaller, more focused modules?**
  _Cohesion score 0.05209274314965372 - nodes in this community are weakly interconnected._
- **Why does `Roles()` connect `Roles` to `app.setup.ts`, `users.controller.ts`, `EditorialController`, `auth-guard.spec.ts`, `users.controller.ts`, `editorial.controller.ts`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1076923076923077 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/swagger` connect `users.controller.ts` to `Roles`, `users.service.ts`, `UpdateProfileDto`, `health.controller.ts`, `PrismaService`, `pnpm Build Allowlist`, `api/package.json`, `main.ts`, `auth-guard.spec.ts`, `editorial.controller.ts`, `article.dto.ts`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `API TypeScript Config` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._