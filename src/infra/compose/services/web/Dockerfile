# @timestate/web — build from monorepo root (see compose build.context).
FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS build
RUN npm install -g pnpm@12.26.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY src ./src
RUN find src -name '*.tsbuildinfo' -delete
RUN pnpm install --frozen-lockfile --ignore-scripts \
  && pnpm --filter @timestate/packages-config build \
  && pnpm --filter @timestate/packages-errors build \
  && pnpm --filter @timestate/packages-db build \
  && pnpm --filter @timestate/packages-storage build \
  && pnpm --filter @timestate/packages-logger build \
  && pnpm --filter @timestate/packages-ollama build \
  && pnpm --filter @timestate/packages-rpc build \
  && pnpm --filter @timestate/feature-object-storage build \
  && pnpm --filter @timestate/module-health build \
  && pnpm --filter @timestate/web build \
  && pnpm --filter @timestate/web --prod deploy /out --legacy --ignore-scripts

FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS runner
WORKDIR /app
COPY --from=build /out /app
USER node
EXPOSE 4001
CMD ["node", "dist/index.js"]