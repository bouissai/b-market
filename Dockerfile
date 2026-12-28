# syntax=docker/dockerfile:1
# Renouveler le digest avec les correctifs Node 22 et vérifier la cible linux/amd64.
FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS base
WORKDIR /app
# Prisma et Sharp utilisent les binaires musl natifs d'Alpine.
RUN apk upgrade --no-cache && apk add --no-cache 'busybox>=1.38.0-r13' openssl
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS dependencies
RUN corepack enable && corepack prepare pnpm@10.34.5 --activate
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Seule cette image de courte durée reçoit les droits de migration.
FROM base AS migrator
ENV NODE_ENV=production CHECKPOINT_DISABLE=1
COPY --from=dependencies /app/node_modules ./node_modules
COPY prisma/schema.prisma ./prisma/schema.prisma
COPY --chmod=u=rwX,go=rX prisma/migrations ./prisma/migrations
# Le dossier parent doit être traversable sous le compte de migration.
RUN chmod -R u=rwX,go=rX /app/prisma
USER node
RUN test -r prisma/schema.prisma && test -r prisma/migrations/migration_lock.toml && \
    DATABASE_URL=postgresql://localhost:1/validation ./node_modules/.bin/prisma validate
CMD ["./node_modules/.bin/prisma", "migrate", "deploy"]

FROM dependencies AS builder
ARG BMARKET_CLOUD_NAME
COPY . .
RUN pnpm exec prisma generate && pnpm test && pnpm run build
# Le moteur natif est chargé dynamiquement. Conserver son emplacement relatif
# à @prisma/client dans le magasin pnpm, même si le traçage Next.js l'omet.
RUN set -eu; \
    for engine in node_modules/.pnpm/@prisma+client@*/node_modules/.prisma/client/libquery_engine-linux-musl*.so.node; do \
        test -f "$engine"; \
        mkdir -p ".next/standalone/$(dirname "$engine")"; \
        cp "$engine" ".next/standalone/$engine"; \
    done

FROM base AS runner
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder --chmod=u=rwX,go=rX /app/public ./public
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
# Tester les dépendances natives dans l'image isolée, sans accès à la base.
RUN node -e "require('sharp'); new (require('@prisma/client').PrismaClient)()" \
    && test ! -e node_modules/.bin/prisma && test ! -e prisma/populate.sql
EXPOSE 3000
CMD ["node", "server.js"]
