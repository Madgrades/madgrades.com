# The site as one image: Astro's standalone Node server on distroless,
# running as a non-root user. Settings come from the environment at run
# time (API_URL, SITE_KEY, SITE_ORIGIN, TRUSTED_PROXY and the optional ones
# in .env.example), so one image runs anywhere.

# The image this one replaces. Its /_astro/ files are carried forward for a
# week, because Cloudflare may serve HTML from the previous deploy for a few
# minutes after this one starts (docs/DEPLOYMENT.md, "Edge cache"). Offline,
# pass any image that has /app/dist, such as one built here before.
ARG PREVIOUS_IMAGE=ghcr.io/madgrades/site-v2:latest
FROM ${PREVIOUS_IMAGE} AS previous

FROM node:22.23.4-bookworm-slim@sha256:5ec23b7c622b00547753bc6ffd78085dd868a68aeb41c8e0a1418f033e13d96d AS build
WORKDIR /app
COPY package.json package-lock.json ./
# Install without lifecycle scripts, then run the two binaries' installers
# and code generation explicitly, so nothing else runs at install.
RUN npm ci --ignore-scripts \
  && node node_modules/@bufbuild/buf/install.js \
  && node node_modules/esbuild/install.js
COPY . .
ARG PUBLIC_GIT_REV=dev
ENV PUBLIC_GIT_REV=$PUBLIC_GIT_REV
RUN npm run prepare && npm run build && npm prune --omit=dev
COPY --from=previous /app/dist /previous-dist
RUN node scripts/carry-assets.ts /previous-dist

FROM gcr.io/distroless/nodejs22-debian12:nonroot@sha256:13593b7570658e8477de39e2f4a1dd25db2f836d68a0ba771251572d23bb4f8e
WORKDIR /app
COPY --from=build --chown=nonroot:nonroot /app/dist ./dist
COPY --from=build --chown=nonroot:nonroot /app/node_modules ./node_modules
COPY --from=build --chown=nonroot:nonroot /app/package.json ./
# The owner's link for internal feature flags, run on the host with
# `docker compose exec site /nodejs/bin/node scripts/flags-link.ts`, so the
# key never leaves the container's environment (docs/DEPLOYMENT.md).
COPY --chown=nonroot:nonroot scripts/flags-link.ts ./scripts/
COPY --chown=nonroot:nonroot src/site/rollout.ts src/site/worker-pool.ts src/site/worker-claims.ts src/site/cookie.ts ./src/site/
COPY --chown=nonroot:nonroot src/site/overload/page-limit.ts src/site/overload/busy-pages.ts ./src/site/overload/
COPY --chown=nonroot:nonroot src/i18n/locale.ts ./src/i18n/
COPY --chown=nonroot:nonroot src/site/flags/flag-signing.ts ./src/site/flags/
ENV HOST=0.0.0.0 PORT=8080 NODE_ENV=production
EXPOSE 8080
USER nonroot
# Healthy while /healthz answers 200: the server is up and reaches api-v2.
# Deploys wait for it before they stop the old container. The image has no
# shell or curl, so Node asks.
HEALTHCHECK --interval=10s --timeout=6s --start-period=2m --start-interval=1s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/healthz`, { signal: AbortSignal.timeout(5000) }).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["dist/server/start.mjs"]
