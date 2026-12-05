# Runs pg_dump + mc mirror on the Compose network (profile backup).
FROM postgres:19-alpine@sha256:cac45fb483caee3668946088a1c0532db89d5285c28dbfeac889b4068296e06f
ARG MC_RELEASE=RELEASE.2025-08-13T08-35-41Z
RUN apk add --no-cache bash curl ca-certificates \
  && curl -fsSL "https://github.com/minio/mc/releases/download/${MC_RELEASE}/mc.linux-amd64.${MC_RELEASE}" -o /usr/local/bin/mc \
  && chmod +x /usr/local/bin/mc
COPY backup-entrypoint.sh /usr/local/bin/timestate-backup
RUN chmod +x /usr/local/bin/timestate-backup
ENTRYPOINT ["/usr/local/bin/timestate-backup"]