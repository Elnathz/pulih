# Graph Report - lepas  (2026-11-28)

## Corpus Check
- Corpus is ~39,551 words - fits in a single context window. You may not need a graph.

## Summary
- 506 nodes · 768 edges · 37 communities (26 shown, 11 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 53 edges (avg confidence: 0.83)
- Token cost: 359,848 input · 0 output

## Community Hubs (Navigation)
- PRD and TDD Product Design
- Agent Rules and Decisions
- Web Package Manifest
- API Bootstrap and E2E Tests
- API TypeScript Config
- Root Workspace Manifest
- API Scripts
- Competition Rulebooks
- Web TypeScript Config
- Contracts Package Manifest
- API Runtime Dependencies
- Contracts TypeScript Config
- API Dev Dependencies
- Design Brief and Invariants
- API Package Metadata
- Farros Role and Git Flow
- Setup and Bootstrap Guide
- pnpm Build Allowlist
- Design Rules and Visual Direction
- API Lint Config
- Backend Standards and Work Gates
- DevOps and Release
- Nest CLI Config
- Shared Contract Types
- Definition of Done and Handoff
- WBS and Milestones
- Prisma Configuration
- Dep nestjs mau
- Dep nestjs schematics
- Dep oxlint tsgolint
- Dep prettier
- Dep source map support
- Dep types supertest
- Dep vitest
- Dep vitest coverage

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 20 edges
2. `scripts` - 19 edges
3. `Pulih Product Requirements Document v1.2` - 18 edges
4. `AGENTS.md (Pulih coding agent instructions)` - 18 edges
5. `compilerOptions` - 16 edges
6. `Scope priorities P0 P1 P2` - 16 edges
7. `Pulih Technical Design Document v1.2` - 15 edges
8. `F04 Karya (paid work from verified partners)` - 14 edges
9. `Database schema and ERD` - 14 edges
10. `Root README (Pulih)` - 12 edges

## Surprising Connections (you probably didn't know these)
- `Competition rules affecting design (25% UI/UX, no templates)` --semantically_similar_to--> `TECHCOMFEST 2027 rules affecting work`  [INFERRED] [semantically similar]
  docs/UI-UX-Brief.md → AGENTS.md
- `Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main)` --semantically_similar_to--> `Git flow (work branch, PR to develop, merge commit)`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Milestones M1-M5 and release gates` --semantically_similar_to--> `Milestone gates and release evidence`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Definition of Done and CI pipeline`  [INFERRED] [semantically similar]
  AGENTS.md → docs/SETUP.md
- `Definition of Ready and Definition of Done` --semantically_similar_to--> `Design Definition of Done and QA schedule`  [INFERRED] [semantically similar]
  AGENTS.md → docs/UI-UX-Brief.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **P0 modules required for coherent demo** — docs_prd_f00_account_privacy, docs_prd_f01_kenali_judol, docs_prd_f02_ruang_cerita, docs_prd_f03_nyala, docs_prd_f04_karya, docs_prd_f05_keuangan, docs_prd_f09_skrining, docs_prd_f10_dashboard, docs_prd_f11_jeda, docs_prd_f14_moderation_center [EXTRACTED 1.00]
- **Privacy and sensitive-data protection controls** — docs_tdd_encryption_strategy, docs_tdd_rls_db_security, docs_tdd_retention_proposal, docs_tdd_audit_consent, docs_tdd_file_upload_security [INFERRED 0.85]
- **Karya claim to paid to finance import flow** — docs_tdd_job_claim_transaction, docs_tdd_job_quota_funding_rules, docs_tdd_karya_assignment_state_machine, docs_tdd_finance_calculations, docs_tdd_idempotency_keys [INFERRED 0.85]
- **Pulih three-person team roles** — agents_farros_role, agents_iqbal_role, agents_satria_role [EXTRACTED 1.00]
- **Design to implementation to release handoff chain** — docs_ui_ux_brief_handoff_flow, docs_setup_design_handoff, docs_ui_ux_brief_design_qa, agents_review_matrix [INFERRED 0.85]
- **Deployment stack (VPS, Docker/Caddy, Vercel/DNS, release checklist)** — docs_setup_vps_depa, docs_setup_docker_caddy, docs_setup_vercel_dns, docs_setup_release_checklist [EXTRACTED 1.00]
- **Agent workflow document set (decision log, handoff notes, work gates)** — docs_decisions_decision_log, docs_handoff_farros_handoff, docs_handoff_iqbal_handoff, docs_handoff_satria_handoff, docs_superpowers_plans_2026_11_28_agent_workflow_work_gates [EXTRACTED 1.00]
- **Web App competition requirements (rulebooks, submission, judging, restrictions)** — docs_rulebook_general_rulebook, docs_rulebook_webapp_rulebook, docs_rulebook_webapp_submission_requirements, docs_rulebook_webapp_judging_criteria, docs_rulebook_webapp_work_restrictions [INFERRED 0.85]
- **Pulih developer onboarding docs (root README, API README, web README)** — readme_readme, apps_api_readme_pulih_api, apps_web_readme_pulih_web [EXTRACTED 1.00]

## Communities (37 total, 11 thin omitted)

### Community 0 - "PRD and TDD Product Design"
Cohesion: 0.05
Nodes (83): Pulih Product Requirements Document v1.2, Actors and persona Andi, AduanKonten and CekRekening official channels, Brand identity and asset specs, TECHCOMFEST 2027 competition fit and rules, 90-second demo and submission plan, Design direction (warm calm editorial), Design token rules (WCAG AA, light theme first) (+75 more)

### Community 1 - "Agent Rules and Decisions"
Cohesion: 0.07
Nodes (34): AGENTS.md (Pulih coding agent instructions), Per-task workflow (understand, check, propose, wait, implement, test, report), Plan, report, and cross-role request templates, app.setup.ts shared prefix and CORS setup, @pulih/api (NestJS backend), @pulih/web (Next.js frontend), Web scaffold status (WBS 1.6 pending), CLAUDE.md (imports AGENTS.md) (+26 more)

### Community 2 - "Web Package Manifest"
Cohesion: 0.06
Nodes (37): eslintConfig, nextConfig, dependencies, next@16.4.6, react@19.3.0, react-dom@19.3.0, devDependencies, eslint@^9 (+29 more)

### Community 3 - "API Bootstrap and E2E Tests"
Cohesion: 0.11
Nodes (17): @nestjs/swagger@^12.1.3, AppModule, API_PREFIX, configureApp(), parseCorsOrigins(), API_DOCS_PATH, setupApiDocs(), shouldServeApiDocs() (+9 more)

### Community 4 - "API TypeScript Config"
Cohesion: 0.07
Nodes (25): compilerOptions, rootDir, exclude, extends, include, compilerOptions, allowSyntheticDefaultImports, declaration (+17 more)

### Community 5 - "Root Workspace Manifest"
Cohesion: 0.09
Nodes (21): devEngines, packageManager, engines, node, name, packageManager, name, onFail (+13 more)

### Community 6 - "API Scripts"
Cohesion: 0.11
Nodes (19): scripts, build, db:generate, db:migrate, db:status, db:studio, dev, format (+11 more)

### Community 7 - "Competition Rulebooks"
Cohesion: 0.15
Nodes (19): NestJS agent skills (.claude/skills, .agents/skills), Three competitions: CTF, UI/UX Design, Web Application, Discrepancy table between General and WebApp rulebooks, Finalist rules (top 10, waiting list 11-13, re-registration), Registration process (website, Twibbon, Midtrans payment, verification), General Rulebook TECHCOMFEST 2027, Competition schedule (Oct 2026 to Jan 2027), SDG 3, 8, 16 alignment (+11 more)

### Community 8 - "Web TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 9 - "Contracts Package Manifest"
Cohesion: 0.13
Nodes (16): description, devDependencies, typescript@^6.0.2, vitest@^4.1.2, exports, files, typescript, vitest (+8 more)

### Community 10 - "API Runtime Dependencies"
Cohesion: 0.12
Nodes (16): dependencies, @nestjs/common@^12.0.1, @nestjs/core@^12.0.1, @nestjs/platform-express@^12.0.1, pg@^8.23.1, @prisma/adapter-pg@^7.10.1, @prisma/client@^7.10.1, reflect-metadata@^0.2.2 (+8 more)

### Community 11 - "Contracts TypeScript Config"
Cohesion: 0.12
Nodes (14): exclude, extends, compilerOptions, declaration, isolatedModules, module, moduleResolution, outDir (+6 more)

### Community 12 - "API Dev Dependencies"
Cohesion: 0.13
Nodes (15): devDependencies, @nestjs/cli@^12.0.0, @nestjs/testing@^12.0.1, oxlint@^1.58.0, supertest@^7.0.0, @types/express@^5.0.0, @types/node@^24.0.0, @types/pg@^8.23.1 (+7 more)

### Community 13 - "Design Brief and Invariants"
Cohesion: 0.24
Nodes (9): Frontend standards (Next.js, accessibility, tokens, mock data), Iqbal: Frontend Engineer, Module map F00-F14 to NestJS modules, routes, tables, Pulih product context (five pillars, Recovery-to-Opportunity), General prohibitions, UI-UX-Brief.md (design brief and handoff guide), Figma file structure and naming rules, Product goals, design limits, and hypothesis personas (+1 more)

### Community 14 - "API Package Metadata"
Cohesion: 0.20
Nodes (9): author, description, typescript@^6.0.2, typescript, license, name, private, type (+1 more)

### Community 15 - "Farros Role and Git Flow"
Cohesion: 0.28
Nodes (8): Branch strategy (dev-eln/dev-iqbal/dev-satria to develop to main), Commit rules (atomic, no AI attribution), Farros: Project Lead and Backend Engineer, Identify who is working (git config, branch, ask once), Pull request rules and description contents, Review matrix (who reviews which change type), Daily development and local addresses, Git flow (work branch, PR to develop, merge commit)

### Community 16 - "Setup and Bootstrap Guide"
Cohesion: 0.25
Nodes (8): Common pnpm commands and Vitest/ESM rule, Monorepo structure (apps/web, apps/api, packages/contracts), Undecided items (logo, palette, domain, Node version, partners, etc.), SETUP.md (development and deployment guide), Repository bootstrap (pnpm workspace, Next.js, NestJS), Environment variables for web and API, Prerequisites and task split per PIC, Prisma 7.10.1 setup (prisma-client generator, DIRECT_URL, pg adapter)

### Community 17 - "pnpm Build Allowlist"
Cohesion: 0.22
Nodes (8): allowBuilds, esbuild, prisma, @prisma/engines, @scarf/scarf, sharp, unrs-resolver, packages

### Community 18 - "Design Rules and Visual Direction"
Cohesion: 0.29
Nodes (7): TECHCOMFEST 2027 rules affecting work, Competition rules affecting design (25% UI/UX, no templates), Component list, variants, and screen states, Early timeline: exploration 28-30 Nov, foundations 1-2 Dec, Logo and asset requirements (original, licensed, ASSETS.md), Design references (Judi Pasti Rugi, Headspace, Linear, shadcn, YNAB, GOV.UK), Two visual directions: A editorial calm, B public-service modern

### Community 19 - "API Lint Config"
Cohesion: 0.25
Nodes (7): env, node, ignorePatterns, rules, typescript/no-explicit-any, typescript/no-floating-promises, $schema

### Community 20 - "Backend Standards and Work Gates"
Cohesion: 0.33
Nodes (6): Backend standards (NestJS, Prisma, Supabase), Optional tools: rtk and graphify, Security and privacy rules, Testing strategy and critical test cases, User roles (Guest, User, Partner, Professional, Moderator, Admin), Seven work gates (discussion, debugging, TDD, security, UI, verification, code context)

### Community 21 - "DevOps and Release"
Cohesion: 0.33
Nodes (7): Satria: UI/UX Designer and DevOps, Docker multi-stage image, compose, and Caddy reverse proxy, Operational checklist, backup, and troubleshooting, CI/CD release checklist and rollback, Vercel, Cloudflare DNS, CORS configuration, VPS DEPA setup (Ubuntu, SSH, firewall, Docker), DevOps schedule, demo video, and Satria capacity (137 h)

### Community 22 - "Nest CLI Config"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 23 - "Shared Contract Types"
Cohesion: 0.33
Nodes (5): ApiError, ApiFieldError, ApiMeta, ApiSuccess, HealthStatus

### Community 24 - "Definition of Done and Handoff"
Cohesion: 0.40
Nodes (5): Definition of Ready and Definition of Done, Definition of Done and CI pipeline, Staged design handoff schedule and rules, Design Definition of Done and QA schedule, Handoff flow Farros to Satria to Iqbal and checklist

### Community 25 - "WBS and Milestones"
Cohesion: 0.50
Nodes (3): Milestones M1-M5 and release gates, WBS Google Sheet (read before work, update after with evidence), Milestone gates and release evidence

## Knowledge Gaps
- **31 isolated node(s):** `F01 Kenali Judol (education and calculator)`, `Out of scope list`, `Actors and persona Andi`, `pnpm monorepo structure`, `Socket events catalog` (+26 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 188 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AGENTS.md (Pulih coding agent instructions)` connect `Agent Rules and Decisions` to `PRD and TDD Product Design`, `Design Brief and Invariants`, `Farros Role and Git Flow`, `Setup and Bootstrap Guide`, `DevOps and Release`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **What connects `F01 Kenali Judol (education and calculator)`, `Out of scope list`, `Actors and persona Andi` to the rest of the system?**
  _31 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PRD and TDD Product Design` be split into smaller, more focused modules?**
  _Cohesion score 0.05471956224350205 - nodes in this community are weakly interconnected._
- **Why does `Pulih Technical Design Document v1.2` connect `PRD and TDD Product Design` to `Setup and Bootstrap Guide`, `Agent Rules and Decisions`, `Design Brief and Invariants`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `Agent Rules and Decisions` be split into smaller, more focused modules?**
  _Cohesion score 0.07373737373737374 - nodes in this community are weakly interconnected._
- **Why does `Pulih Product Requirements Document v1.2` connect `PRD and TDD Product Design` to `Setup and Bootstrap Guide`, `Agent Rules and Decisions`, `Design Brief and Invariants`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Should `Web Package Manifest` be split into smaller, more focused modules?**
  _Cohesion score 0.059800664451827246 - nodes in this community are weakly interconnected._