# Graph Report - lepas  (2026-11-29)

## Corpus Check
- Corpus is ~42,949 words - fits in a single context window. You may not need a graph.

## Summary
- 580 nodes · 842 edges · 50 communities (30 shown, 20 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 53 edges (avg confidence: 0.83)
- Token cost: unavailable (agent usage not reported)

## Community Hubs (Navigation)
- PRD and TDD Product Design
- Web Package Manifest
- API Bootstrap and E2E Tests
- Design Rules and Visual Direction
- API TypeScript Config
- ci.yml
- Root Workspace Manifest
- API Scripts
- Web TypeScript Config
- AGENTS.md (Pulih coding agent instructions)
- Agent Rules and Decisions
- devDependencies
- Competition Rulebooks
- Contracts Package Manifest
- Contracts TypeScript Config
- Design Brief and Invariants
- AGENTS.md (Pulih coding agent instructions)
- API Runtime Dependencies
- API Package Metadata
- audit_logs table
- Agent Rules and Decisions
- seed.mjs
- pnpm Build Allowlist
- API Lint Config
- AuditLog model
- Backend Standards and Work Gates
- Nest CLI Config
- Shared Contract Types
- Audit runtime SELECT and INSERT only
- D-013 private schema and development database integration tests
- Prisma Configuration
- Agent Rules and Decisions
- API Package Metadata
- Dep oxlint tsgolint
- devDependencies
- @types/pg@^8.23.1
- typescript@^6.0.2
- devDependencies
- Prisma client generator
- D-010 WBS checklist progress formula and manual parent status
- D-011 checklist formula moved to WBS column G
- D-012 CI checks first, deployment remains Satria responsibility
- WBS 1.7 pending environment validation and team review
- Prisma migrate deploy with reviewed migration and Supabase auth dependency
- Idempotent seed for five account roles
- Development integration tests use synthetic data and rollback
- WBS 1.7 migration seed privilege tests and review evidence
- Profile auth_user_id references Supabase auth.users with restricted deletion
- Prisma migration deploy and idempotent role seed commands

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 20 edges
2. `scripts` - 20 edges
3. `Pulih Product Requirements Document v1.2` - 18 edges
4. `AGENTS.md (Pulih coding agent instructions)` - 18 edges
5. `Pulih Technical Design Document v1.2` - 17 edges
6. `compilerOptions` - 16 edges
7. `Scope priorities P0 P1 P2` - 16 edges
8. `F04 Karya (paid work from verified partners)` - 14 edges
9. `Database schema and ERD` - 14 edges
10. `Root README (Pulih)` - 12 edges

## Surprising Connections (you probably didn't know these)
- `Competition rules affecting design (25% UI/UX, no templates)` --semantically_similar_to--> `TECHCOMFEST 2027 rules affecting work`  [INFERRED] [semantically similar]
  docs/UI-UX-Brief.md → AGENTS.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Design Definition of Done and QA schedule`  [INFERRED] [semantically similar]
  AGENTS.md → docs/UI-UX-Brief.md
- `Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)` --semantically_similar_to--> `Git flow (work branch, PR to develop, merge commit)`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Definition of Done and CI pipeline`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Milestones M1-M5 and release gates` --semantically_similar_to--> `Milestone gates and release evidence`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **P0 modules required for coherent demo** — docs_prd_f00_account_privacy, docs_prd_f01_kenali_judol, docs_prd_f02_ruang_cerita, docs_prd_f03_nyala, docs_prd_f04_karya, docs_prd_f05_keuangan, docs_prd_f09_skrining, docs_prd_f10_dashboard, docs_prd_f11_jeda, docs_prd_f14_moderation_center [EXTRACTED 1.00]
- **Design to implementation to release handoff chain** — docs_ui_ux_brief_handoff_flow, docs_setup_design_handoff, docs_ui_ux_brief_design_qa, agents_review_matrix [INFERRED 0.85]
- **Web App competition requirements (rulebooks, submission, judging, restrictions)** — docs_rulebook_general_rulebook, docs_rulebook_webapp_rulebook, docs_rulebook_webapp_submission_requirements, docs_rulebook_webapp_judging_criteria, docs_rulebook_webapp_work_restrictions [INFERRED 0.85]

## Communities (50 total, 20 thin omitted)

### Community 0 - "PRD and TDD Product Design"
Cohesion: 0.06
Nodes (71): AduanKonten and CekRekening official channels, 90-second demo and submission plan, PRD references R1 to R13, F00 Akun dan privasi (foundation), F01 Kenali Judol (education and calculator), F02 Ruang Cerita (text-only community feed), F03 Nyala (check-in, streaks, milestones), F04 Karya (paid work from verified partners) (+63 more)

### Community 1 - "Web Package Manifest"
Cohesion: 0.06
Nodes (37): eslintConfig, nextConfig, dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, devDependencies, eslint@^9 (+29 more)

### Community 2 - "API Bootstrap and E2E Tests"
Cohesion: 0.11
Nodes (17): @nestjs/swagger@^12.1.3, @nestjs/testing@^12.0.1, AppModule, API_PREFIX, configureApp(), parseCorsOrigins(), API_DOCS_PATH, setupApiDocs() (+9 more)

### Community 3 - "Design Rules and Visual Direction"
Cohesion: 0.07
Nodes (29): Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main), Common pnpm commands and Vitest/ESM rule, Commit rules (atomic, no AI attribution), TECHCOMFEST 2027 rules affecting work, Definition of Ready and Definition of Done, Milestones M1-M5 and release gates, Pull request rules and description contents, Monorepo structure (apps/web, apps/api, packages/contracts) (+21 more)

### Community 4 - "API TypeScript Config"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 5 - "ci.yml"
Cohesion: 0.08
Nodes (24): name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, jobs (+16 more)

### Community 6 - "Root Workspace Manifest"
Cohesion: 0.09
Nodes (21): devEngines, packageManager, engines, node, name, packageManager, name, onFail (+13 more)

### Community 7 - "API Scripts"
Cohesion: 0.10
Nodes (20): scripts, build, db:generate, db:migrate, db:seed, db:status, db:studio, dev (+12 more)

### Community 8 - "Web TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 9 - "AGENTS.md (Pulih coding agent instructions)"
Cohesion: 0.16
Nodes (18): Pulih Product Requirements Document v1.2, Actors and persona Andi, Brand identity and asset specs, TECHCOMFEST 2027 competition fit and rules, Design direction (warm calm editorial), Design token rules (WCAG AA, light theme first), Judi Pasti Rugi reference site, Milestones M1 to M5 (+10 more)

### Community 10 - "Agent Rules and Decisions"
Cohesion: 0.20
Nodes (13): AGENTS.md (Pulih coding agent instructions), @pulih/web (Next.js frontend), Web scaffold status (WBS 1.6 pending), CLAUDE.md (imports AGENTS.md), Handoff: Farros (Project Lead, Backend), WBS 1.5 monorepo scaffold (PR #3 and CI, 1.5 completed), Handoff: Iqbal (Frontend Engineer), CI GitHub Actions (WBS 1.12) needed for Linux verification (+5 more)

### Community 11 - "devDependencies"
Cohesion: 0.12
Nodes (17): devDependencies, @nestjs/mau@^0.2.6, @nestjs/schematics@^12.0.0, oxlint@^1.58.0, source-map-support@^0.5.21, supertest@^7.0.0, @types/supertest@^7.0.0, vite@^8.0.0 (+9 more)

### Community 12 - "Competition Rulebooks"
Cohesion: 0.18
Nodes (17): Three competitions: CTF, UI/UX Design, Web Application, Discrepancy table between General and WebApp rulebooks, Finalist rules (top 10, waiting list 11-13, re-registration), Registration process (website, Twibbon, Midtrans payment, verification), General Rulebook TECHCOMFEST 2027, Competition schedule (Oct 2026 to Jan 2027), SDG 3, 8, 16 alignment, Team eligibility (max 3 members, same institution, one competition) (+9 more)

### Community 13 - "Contracts Package Manifest"
Cohesion: 0.13
Nodes (16): description, devDependencies, typescript@^6.0.2, vitest@^4.1.2, exports, files, typescript, vitest (+8 more)

### Community 14 - "Contracts TypeScript Config"
Cohesion: 0.12
Nodes (14): exclude, extends, compilerOptions, declaration, isolatedModules, module, moduleResolution, outDir (+6 more)

### Community 15 - "Design Brief and Invariants"
Cohesion: 0.17
Nodes (14): Farros: Project Lead and Backend Engineer, Frontend standards (Next.js, accessibility, tokens, mock data), Identify who is working (git config, branch, ask once), Iqbal: Frontend Engineer, Module map F00-F14 to NestJS modules, routes, tables, Pulih product context (five pillars, Recovery-to-Opportunity), General prohibitions, Review matrix (who reviews which change type) (+6 more)

### Community 16 - "AGENTS.md (Pulih coding agent instructions)"
Cohesion: 0.16
Nodes (14): NestJS agent skills (.claude/skills, .agents/skills), app.setup.ts shared prefix and CORS setup, @pulih/api (NestJS backend), WBS 1.7 database foundation followed by WBS 1.8 JWT auth, AI usage policy (allowed with accountability for data security and code), API health endpoint and Swagger docs, Daily pnpm commands, Environment variable configuration (.env) (+6 more)

### Community 17 - "API Runtime Dependencies"
Cohesion: 0.14
Nodes (14): dependencies, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/platform-express@^12.0.1, @prisma/adapter-pg@^7.10.1, @prisma/client@^7.10.1, reflect-metadata@^0.2.2, rxjs@^7.8.1 (+6 more)

### Community 18 - "API Package Metadata"
Cohesion: 0.17
Nodes (11): author, description, prettier@^3.4.2, @types/node@^24.0.0, @types/node, license, name, private (+3 more)

### Community 19 - "audit_logs table"
Cohesion: 0.24
Nodes (12): audit_logs table, Supabase auth.users, consents table, Initial runtime table grants, ProfileStatus enum, profiles table, Direct schema access revoked for PUBLIC, anon, authenticated, Schema pulih_private (+4 more)

### Community 20 - "Agent Rules and Decisions"
Cohesion: 0.20
Nodes (7): Per-task workflow (understand, check, propose, wait, implement, test, report), Plan, report, and cross-role request templates, Decision log (docs/decisions.md), D-002 to D-005 (GitHub identities, oxlint any=warn, F06 alignment, T07 test), Task 4: first Graphify graph with .graphifyignore, Optional tools (rtk, graphify, superpowers skills) with manual fallback, Shared Graphify graph policy

### Community 21 - "seed.mjs"
Cohesion: 0.22
Nodes (4): pg@^8.23.1, client, roles, pg

### Community 22 - "pnpm Build Allowlist"
Cohesion: 0.22
Nodes (8): allowBuilds, esbuild, prisma, @prisma/engines, @scarf/scarf, sharp, unrs-resolver, packages

### Community 23 - "API Lint Config"
Cohesion: 0.25
Nodes (7): env, node, ignorePatterns, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 24 - "AuditLog model"
Cohesion: 0.43
Nodes (8): AuditLog model, Consent model, PostgreSQL datasource, Profile model, ProfileStatus enum, pulih_private schema, Role model, UserRole model

### Community 25 - "Backend Standards and Work Gates"
Cohesion: 0.33
Nodes (6): Backend standards (NestJS, Prisma, Supabase), Optional tools: rtk and graphify, Security and privacy rules, Testing strategy and critical test cases, User roles (Guest, User, Partner, Professional, Moderator, Admin), Seven work gates (discussion, debugging, TDD, security, UI, verification, code context)

### Community 26 - "Nest CLI Config"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 27 - "Shared Contract Types"
Cohesion: 0.33
Nodes (5): ApiError, ApiFieldError, ApiMeta, ApiSuccess, HealthStatus

### Community 28 - "Audit runtime SELECT and INSERT only"
Cohesion: 0.40
Nodes (5): Audit runtime SELECT and INSERT only, audit_logs runtime privileges, Consent runtime may only update revoked_at, consents runtime privileges, pulih_runtime role

### Community 29 - "D-013 private schema and development database integration tests"
Cohesion: 0.40
Nodes (5): D-013 private schema and development database integration tests, D-014 separate pulih_runtime login and migration credentials, WBS 1.7 private schema migration and runtime role in development, Opt-in database integration tests with rollback in dev, Private schema pulih_private and limited pulih_runtime database role

## Knowledge Gaps
- **53 isolated node(s):** `F01 Kenali Judol (education and calculator)`, `Figma file structure and naming rules`, `Component list, variants, and screen states`, `Early timeline: exploration 28-30 Nov, foundations 1-2 Dec`, `Design references (Judi Pasti Rugi, Headspace, Linear, shadcn, YNAB, GOV.UK)` (+48 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 228 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AGENTS.md (Pulih coding agent instructions)` connect `Agent Rules and Decisions` to `AGENTS.md (Pulih coding agent instructions)`, `AGENTS.md (Pulih coding agent instructions)`, `Agent Rules and Decisions`, `Design Brief and Invariants`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **What connects `F01 Kenali Judol (education and calculator)`, `Figma file structure and naming rules`, `Component list, variants, and screen states` to the rest of the system?**
  _53 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD and TDD Product Design` be split into smaller, more focused modules?**
  _Cohesion score 0.060718252499074414 - nodes in this community are weakly interconnected._
- **Why does `Pulih Technical Design Document v1.2` connect `AGENTS.md (Pulih coding agent instructions)` to `AGENTS.md (Pulih coding agent instructions)`, `PRD and TDD Product Design`, `Agent Rules and Decisions`, `Design Brief and Invariants`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `Web Package Manifest` be split into smaller, more focused modules?**
  _Cohesion score 0.059800664451827246 - nodes in this community are weakly interconnected._
- **Why does `Pulih Product Requirements Document v1.2` connect `AGENTS.md (Pulih coding agent instructions)` to `PRD and TDD Product Design`, `Agent Rules and Decisions`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `API Bootstrap and E2E Tests` be split into smaller, more focused modules?**
  _Cohesion score 0.10526315789473684 - nodes in this community are weakly interconnected._