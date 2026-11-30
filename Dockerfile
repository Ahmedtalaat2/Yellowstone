# Yellowstone website + Payload admin, for Coolify (or any Docker host).
# Needs these variables (set them in Coolify, keep "available at build time" on):
#   DATABASE_URL          Supabase Postgres connection string
#   PAYLOAD_SECRET        long random text
#   NEXT_PUBLIC_SITE_URL  the site's public link
#   S3_BUCKET, S3_ENDPOINT, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY  (Supabase Storage)
# The database tables are created / updated automatically when the app starts,
# and on the first start (empty database) everything in content/ is loaded in.

FROM node:22-alpine AS base

FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --no-audit --no-fund

FROM base AS builder
WORKDIR /app
ARG DATABASE_URL
ARG PAYLOAD_SECRET
ARG NEXT_PUBLIC_SITE_URL
ARG S3_BUCKET
ARG S3_ENDPOINT
ARG S3_REGION
ARG S3_ACCESS_KEY_ID
ARG S3_SECRET_ACCESS_KEY
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production NEXT_STANDALONE=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# the current website content, loaded into the database on the very first start
COPY --from=builder --chown=nextjs:nodejs /app/content ./content
RUN mkdir -p media && chown nextjs:nodejs media
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
