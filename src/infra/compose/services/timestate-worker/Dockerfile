# @timestate/timestate-worker — build from monorepo root (see compose build.context).
FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS build
RUN npm install -g pnpm@12.26.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY src ./src
RUN find src -name '*.tsbuildinfo' -delete
RUN pnpm install --frozen-lockfile --ignore-scripts \
  && pnpm --filter @timestate/timestate-worker... build \
  && pnpm --filter @timestate/timestate-worker deploy /out --prod --ignore-scripts

FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4002
ENV HOSTNAME=0.0.0.0
COPY --from=build /out /app
USER node
EXPOSE 4002
CMD ["node", "dist/index.js"]