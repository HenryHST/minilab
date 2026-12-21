# syntax=docker/dockerfile:1.29
# Upstream has no registry image. v2.1.1 HTTP endpoint is POST /message, health GET /health.
ARG BUN_IMAGE=oven/bun:1.3.14-alpine@sha256:5acc90a93e91ff07bf72aa90a7c9f0fa189765aec90b47bdbf2152d2196383c0

FROM ${BUN_IMAGE} AS deps

ARG UPSTREAM_REF=v2.1.1

RUN apk add --no-cache git ca-certificates
WORKDIR /src
RUN git clone --depth 1 --branch "${UPSTREAM_REF}" https://github.com/pnocera/bookstack-mcp-server.git .
RUN bun install --production --frozen-lockfile

FROM ${BUN_IMAGE} AS runtime

ARG VERSION=2.1.1
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown

LABEL org.opencontainers.image.title="bookstack-mcp" \
      org.opencontainers.image.description="BookStack MCP server (HTTP POST /message)" \
      org.opencontainers.image.source="https://github.com/pnocera/bookstack-mcp-server" \
      org.opencontainers.image.vendor="HenryHST" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.base.name="docker.io/oven/bun:1.3.14-alpine"

ENV NODE_ENV=production \
    MCP_TRANSPORT=http \
    SERVER_PORT=3000

WORKDIR /app

COPY --from=deps /src/package.json /src/bun.lock /src/tsconfig.json ./
COPY --from=deps /src/node_modules ./node_modules
COPY --from=deps /src/src ./src

USER bun
EXPOSE 3000

CMD ["bun", "run", "src/server.ts"]
