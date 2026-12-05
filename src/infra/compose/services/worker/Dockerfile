# @timestate/worker — build from monorepo root (see compose build.context).
FROM node:22-bookworm-slim AS build
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY src ./src
RUN find src -name '*.tsbuildinfo' -delete
RUN corepack prepare pnpm@10.24.0 --activate \
  && pnpm install --frozen-lockfile --ignore-scripts \
  && pnpm --filter @timestate/worker... build \
  && pnpm --filter @timestate/worker --prod deploy /out --legacy --ignore-scripts

FROM node:22-bookworm-slim AS runner
WORKDIR /app
COPY --from=build /out /app
USER node
EXPOSE 4002
CMD ["node", "dist/index.js"]