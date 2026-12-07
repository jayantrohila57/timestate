# @timestate/timestate-web — static SPA (Vite) behind nginx; build from monorepo root.
FROM node:26-bookworm-slim@sha256:c54438ba7af5c051f986abcbd084d07111a0c442343f3c27941806a4dddcb57c AS build
ARG VITE_API_ORIGIN=http://localhost:4001
ENV VITE_API_ORIGIN=${VITE_API_ORIGIN}
RUN npm install -g pnpm@12.26.0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY src ./src
RUN find src -name '*.tsbuildinfo' -delete
RUN pnpm install --frozen-lockfile --ignore-scripts \
  && pnpm --filter @timestate/timestate-web... build

FROM nginx:1.27-alpine AS runner
COPY --from=build /app/src/infra/compose/services/timestate-web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/src/apps/timestate-web/dist /usr/share/nginx/html
EXPOSE 80