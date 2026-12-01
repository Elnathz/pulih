# Onboarding and Education Implementation Plan

**Goal** Deliver the WBS 1.9 API handoff, then implement the WBS 2.1 editorial and public education API.

**Spec** D-017 through D-021, D-023, PRD F01, and TDD 3, 4.3, 5.6, 6.2, T01.

## 1. WBS 1.9 onboarding API

- [x] Add failing HTTP tests in `apps/api/test/me.e2e-spec.ts` for a verified identity without a profile, an identity without verified email, and current consent document discovery before consent. Add a parser test to preserve the existing version-only config format.
- [x] Add the safe `409 PROFILE_SETUP_REQUIRED` response to `GET /me` only. Add `GET /me/consent-versions` with `{purpose, version, documentUrl}` for required purposes, read from the same configuration the server uses to accept grants. Require an HTTPS URL, fail closed if the documents are unavailable, and keep existing consent grants and revocations compatible.
- [x] Regenerate OpenAPI types, verify the API tests and document the handoff to Iqbal.
- [ ] Supply deployment configuration after the real documents are approved, then run the browser journey once the UI and development email delivery are available.

## 2. WBS 2.1 editorial API

- [x] Pin public exposure, input validation, review eligibility, stale revisions, and archive behavior with HTTP and service tests. Use existing auth guards.
- [x] Add the Prisma models and a private-schema migration in `apps/api/prisma/`. Add the education module to the API. Use transactions and a revision check for edits and decisions. Keep substantive editors, independent decisions, and private review reasons. Audit metadata excludes reason text.
- [x] Publish curated and internal articles with source attribution only after independent review. Keep guidance requiring clinical sign-off blocked and ask the reviewer to attest that the revision contains no clinical guidance.
- [x] Apply the complete migration chain to disposable PostgreSQL, run the four runtime-role tests, regenerate OpenAPI, then run lint, typecheck, unit and HTTP tests, and build.

The four PostgreSQL tests require migration and runtime URLs on the same disposable loopback database named `pulih_wbs21_test`. They are separate from the default suite and never use Supabase credentials.

The implementation stays on Farros's branch. Existing worktree changes, deployed credentials, and teammate branches are outside the edit scope.
