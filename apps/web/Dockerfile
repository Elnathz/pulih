# syntax=docker/dockerfile:1.7

# Multi-stage production image for @pulih/web (Next.js 16 standalone).
# Build context MUST be the repository root:
#   docker build -f apps/web/Dockerfile -t pulih-web .
# References: docs/TDD.md 10, docs/decisions.md D-006 & D-027, infra/deploy-and-ci-guide.md.
#
# Security rules:
# - Only public browser-safe NEXT_PUBLIC_* build args are accepted here.
# - Never pass SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL, DIRECT_URL, or encryption keys.

FROM node:26.12.0-slim AS base

FROM base AS builder
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

# Node 26 no longer bundles Corepack by default; install the pinned pnpm version.
RUN npm install -g pnpm@12.23.0

# Copy workspace manifests first for layer caching.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/contracts/package.json ./packages/contracts/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

# Install only @pulih/web and @pulih/contracts dependencies (skips apps/api Prisma postinstall).
RUN pnpm install --frozen-lockfile --filter @pulih/web...

# Copy source needed to build @pulih/contracts and @pulih/web.
COPY packages/contracts ./packages/contracts
COPY apps/web ./apps/web

# Ensure apps/web/public exists even before static brand assets are committed.
RUN mkdir -p /app/apps/web/public

# Public client-side configuration baked into the Next.js bundle at build time (no secrets).
ARG NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
ARG NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
ARG NEXT_PUBLIC_SUPABASE_URL=
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_SOCKET_URL=${NEXT_PUBLIC_SOCKET_URL}
ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY}

RUN pnpm --filter @pulih/contracts build \
  && pnpm --filter @pulih/web build

FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# Copy minimal Next.js standalone output, static assets, and public folder owned by non-root user.
COPY --from=builder --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=node:node /app/apps/web/public ./apps/web/public

USER node

EXPOSE 3000

# Liveness check against public landing page using Node's built-in fetch (no curl required).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "apps/web/server.js"]
