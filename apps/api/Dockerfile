# syntax=docker/dockerfile:1.7

# Multi-stage production image for @pulih/api (NestJS 12 + Prisma 7).
# Build context MUST be the repository root:
#   docker build -f apps/api/Dockerfile -t pulih-api .
# References: docs/SETUP.md 6.2, docs/TDD.md 10, docs/decisions.md D-006.

FROM node:26.12.0-slim AS base

FROM base AS builder
WORKDIR /app

# Node 26 no longer bundles Corepack by default; install the pinned pnpm version.
RUN npm install -g pnpm@12.23.0

# Copy workspace manifests and Prisma schema first for layer caching.
# apps/api postinstall runs `prisma generate`, which reads prisma.config.ts
# safely without requiring DIRECT_URL or any runtime secret.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/contracts/package.json ./packages/contracts/
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY apps/api/prisma.config.ts ./apps/api/
COPY apps/api/prisma ./apps/api/prisma

RUN pnpm install --frozen-lockfile

# Copy source needed to build @pulih/contracts and @pulih/api.
COPY packages/contracts ./packages/contracts
COPY apps/api ./apps/api

# Regenerate Prisma client into src/generated/prisma, then compile contracts and API.
RUN pnpm --filter @pulih/api db:generate \
  && pnpm --filter @pulih/api build

# Assemble a minimal, standalone production runtime tree without devDependencies.
# --ignore-scripts skips postinstall (prisma CLI is a devDependency; client is already compiled in dist/).
RUN pnpm --filter @pulih/api deploy --prod --ignore-scripts /prod/api \
  && rm -rf /prod/api/src /prod/api/test /prod/api/prisma /prod/api/dist \
  && cp -R /app/apps/api/dist /prod/api/dist

FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

# Copy only runtime files owned by the built-in non-root node user.
COPY --from=builder --chown=node:node /prod/api ./

USER node

EXPOSE 3001

# Liveness check against /api/v1/health using Node's built-in fetch (no curl required).
# Never touches the database or exposes secrets.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3001) + '/api/v1/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

# Do not run automatic migrations on container startup (TDD 10).
CMD ["node", "dist/main.js"]
