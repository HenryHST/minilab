# syntax=docker/dockerfile:1.29
# Upstream has no image. v0.3.2 HTTP mode is `dist/index.js` (no --stdio) on PORT, path /mcp.
# Checkpoints use os.tmpdir(); the chart sets TMPDIR=/data.
FROM oven/bun:1.2.21 AS build

ARG UPSTREAM_REF=v0.3.2

RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update \
    && apt-get install -y --no-install-recommends git ca-certificates

WORKDIR /src
RUN git clone --depth 1 --branch "${UPSTREAM_REF}" https://github.com/excalidraw/excalidraw-mcp.git .

RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install \
    && bun run build \
    && test -f dist/index.js \
    && test -f dist/mcp-app.html

FROM oven/bun:1.2.21-slim AS runtime

ARG VERSION=0.3.2
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown

LABEL org.opencontainers.image.title="excalidraw-mcp" \
      org.opencontainers.image.description="Excalidraw MCP App Server (streamable HTTP)" \
      org.opencontainers.image.url="https://excalidraw-mcp.stadthagen.dev/mcp" \
      org.opencontainers.image.source="https://github.com/excalidraw/excalidraw-mcp" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.vendor="HenryHST" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.base.name="docker.io/oven/bun:1.2.21-slim"

ENV PORT=3001 \
    TMPDIR=/data \
    NODE_ENV=production

WORKDIR /app

RUN groupadd --gid 10001 app \
    && useradd --create-home --uid 10001 --gid 10001 --shell /usr/sbin/nologin app \
    && mkdir -p /data \
    && chown app:app /data

COPY --link --from=build --chown=10001:10001 /src/dist /app/dist

USER 10001:10001
EXPOSE 3001

CMD ["bun", "/app/dist/index.js"]
