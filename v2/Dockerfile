# The site as one image: Astro's standalone Node server on distroless,
# running as a non-root user. Settings come from the environment at run
# time (API_URL, SITE_KEY, SITE_ORIGIN, TRUSTED_PROXY and the optional ones
# in .env.example), so one image runs anywhere.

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

FROM gcr.io/distroless/nodejs22-debian12:nonroot@sha256:13593b7570658e8477de39e2f4a1dd25db2f836d68a0ba771251572d23bb4f8e
WORKDIR /app
COPY --from=build --chown=nonroot:nonroot /app/dist ./dist
COPY --from=build --chown=nonroot:nonroot /app/node_modules ./node_modules
COPY --from=build --chown=nonroot:nonroot /app/package.json ./
ENV HOST=0.0.0.0 PORT=8080 NODE_ENV=production
EXPOSE 8080
USER nonroot
CMD ["dist/server/entry.mjs"]
