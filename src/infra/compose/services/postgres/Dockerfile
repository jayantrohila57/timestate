# Preserve the exact existing Postgres 19 Alpine base and libc/collation behavior.
ARG POSTGRES_BASE=postgres:19-alpine@sha256:cac45fb483caee3668946088a1c0532db89d5285c28dbfeac889b4068296e06f
FROM ${POSTGRES_BASE} AS vector-builder
# Official pgvector v1.0.0 source, pinned to the verified release commit.
ARG PGVECTOR_COMMIT=5ffa949c3f286ec8fe3b37ec4c17dd24d2522afc
RUN apk add --no-cache build-base git
# Official upstream musl/aarch64 portability correction, isolated to src/halfvec.h.
ARG PGVECTOR_MUSL_FIX=59989d2a661779502d9325e395793f059a21b646
RUN git clone --depth 1 --branch v1.0.0 https://github.com/pgvector/pgvector.git /tmp/pgvector \
    && cd /tmp/pgvector \
    && test "$(git rev-parse HEAD)" = "$PGVECTOR_COMMIT" \
    && git fetch --depth 2 origin "$PGVECTOR_MUSL_FIX" \
    && git show "$PGVECTOR_MUSL_FIX" -- src/halfvec.h | git apply \
    && make OPTFLAGS="" with_llvm=no \
    && make install with_llvm=no
FROM ${POSTGRES_BASE}
COPY --from=vector-builder /usr/local/lib/postgresql/vector.so /usr/local/lib/postgresql/vector.so
COPY --from=vector-builder /usr/local/share/postgresql/extension/vector* /usr/local/share/postgresql/extension/
