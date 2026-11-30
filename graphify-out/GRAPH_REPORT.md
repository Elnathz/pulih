# Graph Report - lepas  (2026-11-30)

## Corpus Check
- 158 files · ~63,555 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 5, .example 2, .toml 1)

## Summary
- 1083 nodes · 2021 edges · 87 communities (53 shown, 34 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 70 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `411331c2`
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
- cn
- AuthService
- DevOps and Release
- Nest CLI Config
- Shared Contract Types
- Definition of Done and Handoff
- Per-task workflow (understand, check, propose, wait, implement, test, report)
- Prisma Configuration
- auth-guard.spec.ts
- ModuleShellPage
- D-013 private schema and development database integration tests
- index.ts
- RecordConsentDto
- auth-runtime.ts
- Pulih Product Requirements Document v1.2
- .record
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
- SETUP.md (development and deployment guide)
- Roles
- main.ts
- WBS 1.8: Autentikasi, otorisasi, dan consent
- scripts
- ConsentController
- eslint.config.mjs
- WBS 1.7: Fondasi database
- vitest.config.mts
- WBS 1.7 Implementation Plan
- query-keys.ts
- @nestjs/mau@^0.2.6
- @types/express@^5.0.0
- D-014 separate pulih_runtime login and migration credentials
- WBS 1.7 private schema migration and runtime role in development
- Opt-in database integration tests with rollback in dev
- Private schema pulih_private and limited pulih_runtime database role
- app.setup.ts
- @nestjs/common
- @types/pg@^8.23.1
- consent.service.ts
- vitest@^4.1.2
- format.ts

## God Nodes (most connected - your core abstractions)
1. `@nestjs/common` - 40 edges
2. `cn()` - 38 edges
3. `ModuleShellPage()` - 38 edges
4. `AppShell()` - 22 edges
5. `scripts` - 22 edges
6. `react` - 21 edges
7. `compilerOptions` - 20 edges
8. `next` - 18 edges
9. `AGENTS.md (Pulih coding agent instructions)` - 18 edges
10. `Pulih Product Requirements Document v1.2` - 18 edges

## Surprising Connections (you probably didn't know these)
- `Competition rules affecting design (25% UI/UX, no templates)` --semantically_similar_to--> `TECHCOMFEST 2027 rules affecting work`  [INFERRED] [semantically similar]
  docs/UI-UX-Brief.md → AGENTS.md
- `Milestones M1-M5 and release gates` --semantically_similar_to--> `Milestone gates and release evidence`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Undecided items (logo, palette, domain, Node version, partners, etc.)` --conceptually_related_to--> `Design system rules (tone, WCAG AA, undecided palette and fonts)`  [INFERRED]
  AGENTS.md → docs/UI-UX-Brief.md
- `Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)` --semantically_similar_to--> `Git flow (work branch, PR to develop, merge commit)`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Definition of Done and CI pipeline`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **P0 modules required for coherent demo** — docs_prd_f00_account_privacy, docs_prd_f01_kenali_judol, docs_prd_f02_ruang_cerita, docs_prd_f03_nyala, docs_prd_f04_karya, docs_prd_f05_keuangan, docs_prd_f09_skrining, docs_prd_f10_dashboard, docs_prd_f11_jeda, docs_prd_f14_moderation_center [EXTRACTED 1.00]
- **Design to implementation to release handoff chain** — docs_ui_ux_brief_handoff_flow, docs_setup_design_handoff, docs_ui_ux_brief_design_qa, agents_review_matrix [INFERRED 0.85]
- **Web App competition requirements (rulebooks, submission, judging, restrictions)** — docs_rulebook_general_rulebook, docs_rulebook_webapp_rulebook, docs_rulebook_webapp_submission_requirements, docs_rulebook_webapp_judging_criteria, docs_rulebook_webapp_work_restrictions [INFERRED 0.85]

## Communities (87 total, 34 thin omitted)

### Community 0 - "PRD and TDD Product Design"
Cohesion: 0.07
Nodes (66): AduanKonten and CekRekening official channels, 90-second demo and submission plan, PRD references R1 to R13, F00 Akun dan privasi (foundation), F01 Kenali Judol (education and calculator), F02 Ruang Cerita (text-only community feed), F03 Nyala (check-in, streaks, milestones), F04 Karya (paid work from verified partners) (+58 more)

### Community 1 - "web/package.json"
Cohesion: 0.11
Nodes (25): devDependencies, jsdom@^31.0.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @testing-library/dom@^10.4.2, @testing-library/react@^16.3.3, @types/node@^20, @types/react@^19 (+17 more)

### Community 2 - "20261129110000_initial_foundation/migration.sql"
Cohesion: 0.18
Nodes (15): audit_logs_actor_id_idx, audit_logs_entity_type_entity_id_occurred_at_idx, consents_user_id_purpose_granted_at_idx, profiles_auth_user_id_key, profiles_username_lower_key, "pulih_private"."audit_logs", "pulih_private"."consents", "pulih_private"."profiles" (+7 more)

### Community 3 - "Product invariants (non-negotiable)"
Cohesion: 0.15
Nodes (14): TECHCOMFEST 2027 rules affecting work, Frontend standards (Next.js, accessibility, tokens, mock data), Module map F00-F14 to NestJS modules, routes, tables, Pulih product context (five pillars, Recovery-to-Opportunity), General prohibitions, Monorepo structure (apps/web, apps/api, packages/contracts), Competition rules affecting design (25% UI/UX, no templates), Component list, variants, and screen states (+6 more)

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
Cohesion: 0.14
Nodes (19): AGENTS.md (Pulih coding agent instructions), @pulih/web (Next.js frontend), Web scaffold status (WBS 1.6 pending), CLAUDE.md (imports AGENTS.md), Decision log (docs/decisions.md), D-002 to D-005 (GitHub identities, oxlint any=warn, F06 alignment, T07 test), Handoff: Farros (Project Lead, Backend), WBS 1.5 monorepo scaffold (PR #3 and CI, 1.5 completed) (+11 more)

### Community 11 - "devDependencies"
Cohesion: 0.11
Nodes (19): devDependencies, @nestjs/cli@^12.0.0, @nestjs/testing@^12.0.1, oxlint@^1.58.0, oxlint-tsgolint@^7.0.2001, prettier@^3.4.2, supertest@^7.0.0, @types/node@^24.0.0 (+11 more)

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
Cohesion: 0.11
Nodes (23): ApiClientError, apiRequest(), ApiRequestOptions, getApiBaseUrl(), getApiHealth(), isApiErrorBody(), DemoDashboardPreview, DemoShellProfile (+15 more)

### Community 16 - "Setup and Bootstrap Guide"
Cohesion: 0.14
Nodes (14): app.setup.ts shared prefix and CORS setup, @pulih/api (NestJS backend), Blocker: branch protection denied on private free-plan repo, WBS 1.7 database foundation followed by WBS 1.8 JWT auth, Work restrictions (no templates, no website builders, no SARA/porn/promotion), API health endpoint and Swagger docs, Daily pnpm commands, Environment variable configuration (.env) (+6 more)

### Community 17 - "pnpm Build Allowlist"
Cohesion: 0.11
Nodes (18): dependencies, class-transformer@^0.5.1, class-validator@^0.15.1, @nestjs/common@^12.0.1, @nestjs/platform-express@^12.0.1, @nestjs/swagger@^12.1.3, @prisma/adapter-pg@^7.10.1, @prisma/client@^7.10.1 (+10 more)

### Community 18 - "api/package.json"
Cohesion: 0.14
Nodes (13): author, description, @nestjs/schematics@^12.0.0, source-map-support@^0.5.21, typescript@^6.0.2, typescript, license, name (+5 more)

### Community 19 - "cn"
Cohesion: 0.06
Nodes (73): nextConfig, AdminLayout(), metadata, AuthLayout(), metadata, metadata, PartnerLayout(), metadata (+65 more)

### Community 20 - "AuthService"
Cohesion: 0.22
Nodes (3): AuthRuntime, AuthService, setup()

### Community 21 - "DevOps and Release"
Cohesion: 0.20
Nodes (6): pg@^8.23.1, prisma@7.10.1, client, roles, pg, prisma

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
Cohesion: 0.15
Nodes (11): Backend standards (NestJS, Prisma, Supabase), Milestones M1-M5 and release gates, Optional tools: rtk and graphify, Security and privacy rules, Per-task workflow (understand, check, propose, wait, implement, test, report), Plan, report, and cross-role request templates, Testing strategy and critical test cases, User roles (Guest, User, Partner, Professional, Moderator, Admin) (+3 more)

### Community 26 - "Prisma Configuration"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 27 - "auth-guard.spec.ts"
Cohesion: 0.18
Nodes (11): @nestjs/core@^12.0.1, ALLOW_CONSENT_SETUP, ALLOW_UNINITIALIZED, AllowUninitialized(), Public(), PUBLIC_ROUTE, REQUIRED_ROLES, AuthGuard (+3 more)

### Community 28 - "ModuleShellPage"
Cohesion: 0.10
Nodes (20): AdminPage(), ModerationPage(), LoginPage(), RegisterPage(), PartnerPage(), ProfessionalPage(), BantuanPage(), EdukasiPage() (+12 more)

### Community 30 - "index.ts"
Cohesion: 0.05
Nodes (24): BootstrapProfileDto, metadata, pipe, valid, ProfileEnvelopeDto, ProfileResponseDto, metadata, pipe (+16 more)

### Community 31 - "RecordConsentDto"
Cohesion: 0.17
Nodes (4): RecordConsentDto, metadata, pipe, valid

### Community 32 - "auth-runtime.ts"
Cohesion: 0.12
Nodes (9): jose@^6.2.18, AuthConfig, readAuthConfig(), valid, EmailVerifier, JwtVerificationConfig, JwtVerifier, jose (+1 more)

### Community 33 - "Pulih Product Requirements Document v1.2"
Cohesion: 0.17
Nodes (16): Pulih Product Requirements Document v1.2, Actors and persona Andi, Brand identity and asset specs, TECHCOMFEST 2027 competition fit and rules, Design direction (warm calm editorial), Design token rules (WCAG AA, light theme first), Figma handoff packages and Design Ready/Done, Judi Pasti Rugi reference site (+8 more)

### Community 36 - "consent.controller.ts"
Cohesion: 0.30
Nodes (8): ConsentEnvelopeDto, ConsentListEnvelopeDto, ConsentResponseDto, CONSENT_PURPOSES, purposes, ConsentPurpose, RecordConsentRequest, class-validator

### Community 37 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 38 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, lucide-react@^1.83.0, next@16.4.6, @pulih/contracts@workspace:*, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-slot@^1.5.0 (+11 more)

### Community 47 - "app/layout.tsx"
Cohesion: 0.43
Nodes (4): metadata, RootLayout(), makeQueryClient(), QueryProvider()

### Community 50 - "Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)"
Cohesion: 0.17
Nodes (14): Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main), Commit rules (atomic, no AI attribution), Definition of Ready and Definition of Done, Farros: Project Lead and Backend Engineer, Identify who is working (git config, branch, ask once), Iqbal: Frontend Engineer, Pull request rules and description contents, Review matrix (who reviews which change type) (+6 more)

### Community 51 - "Rencana pekerjaan"
Cohesion: 0.18
Nodes (10): 1. Kontrak dan konfigurasi, 2. Verifikasi JWT dan identitas, 3. Profil, role, dan ownership, 4. Consent dan audit, 5. Verifikasi dan handoff, Batas global, Fokus review, Keputusan untuk ditinjau (+2 more)

### Community 52 - "SETUP.md (development and deployment guide)"
Cohesion: 0.15
Nodes (16): Common pnpm commands and Vitest/ESM rule, Satria: UI/UX Designer and DevOps, Undecided items (logo, palette, domain, Node version, partners, etc.), SETUP.md (development and deployment guide), Repository bootstrap (pnpm workspace, Next.js, NestJS), Docker multi-stage image, compose, and Caddy reverse proxy, Environment variables for web and API, Operational checklist, backup, and troubleshooting (+8 more)

### Community 54 - "Roles"
Cohesion: 0.24
Nodes (3): Roles(), ExampleController, ProtectedTestController

### Community 55 - "main.ts"
Cohesion: 0.46
Nodes (5): API_DOCS_PATH, createApiDocument(), setupApiDocs(), shouldServeApiDocs(), bootstrap()

### Community 56 - "WBS 1.8: Autentikasi, otorisasi, dan consent"
Cohesion: 0.25
Nodes (7): Identitas dan akses, Kontrak API, Pendekatan verifikasi, Riwayat consent, Tes dan performa, Tujuan dan batas, WBS 1.8: Autentikasi, otorisasi, dan consent

### Community 57 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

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

### Community 63 - "query-keys.ts"
Cohesion: 0.53
Nodes (4): clearPrivateQueryCache(), queryKeys, QueryScope, @tanstack/react-query

### Community 70 - "app.setup.ts"
Cohesion: 0.18
Nodes (11): AppModule, API_PREFIX, configureApp(), parseCorsOrigins(), validationFields, ApiExceptionFilter, messages, ValidationException (+3 more)

### Community 71 - "@nestjs/common"
Cohesion: 0.36
Nodes (4): AuthModule, ConsentModule, UsersModule, @nestjs/common

### Community 73 - "consent.service.ts"
Cohesion: 0.13
Nodes (12): ConsentService, active, expected, grantedAt, revokedAt, setup(), view(), assertCurrentConsentVersion() (+4 more)

### Community 76 - "format.ts"
Cohesion: 0.38
Nodes (5): dateFormatter, formatDateId(), formatIdr(), idrFormatter, RFC-3339

## Knowledge Gaps
- **47 isolated node(s):** `PostgreSQL datasource`, `D-013 private schema and development database integration tests`, `Prisma client generator`, `D-010 WBS checklist progress formula and manual parent status`, `D-011 checklist formula moved to WBS column G` (+42 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 392 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **34 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nestjs/common` connect `@nestjs/common` to `auth-runtime.ts`, `consent.controller.ts`, `app.setup.ts`, `health.controller.ts`, `consent.service.ts`, `pnpm Build Allowlist`, `api/package.json`, `AuthService`, `main.ts`, `auth-guard.spec.ts`, `index.ts`, `RecordConsentDto`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **What connects `PostgreSQL datasource`, `D-013 private schema and development database integration tests`, `Prisma client generator` to the rest of the system?**
  _47 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD and TDD Product Design` be split into smaller, more focused modules?**
  _Cohesion score 0.06777493606138107 - nodes in this community are weakly interconnected._
- **Why does `ModuleShellPage()` connect `ModuleShellPage` to `cn`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `web/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1076923076923077 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `Competition Rulebooks` to `api/package.json`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `API TypeScript Config` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._