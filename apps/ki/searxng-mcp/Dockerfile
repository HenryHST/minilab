# syntax=docker/dockerfile:1.29
# Upstream has no registry image. v0.2.0 serves streamable-http on 8811, path /mcp.
FROM python:3.15-slim

ARG UPSTREAM_REF=v0.2.0
ARG VERSION=0.2.0
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown

LABEL org.opencontainers.image.title="searxng-mcp" \
      org.opencontainers.image.description="SearXNG MCP server (streamable HTTP)" \
      org.opencontainers.image.source="https://github.com/88plug/searxng-mcp" \
      org.opencontainers.image.licenses="FSL-1.1-ALv2" \
      org.opencontainers.image.vendor="HenryHST" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.base.name="docker.io/library/python:3.13-slim"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    SEARXNG_MCP_RENDER_BROWSER_PATH=/usr/bin/chromium \
    SEARXNG_MCP_TRANSPORT=streamable-http \
    SEARXNG_MCP_CACHE_DIR=/tmp/searxng-mcp

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends git ca-certificates chromium \
    && rm -rf /var/lib/apt/lists/* \
    && git clone --depth 1 --branch "${UPSTREAM_REF}" https://github.com/88plug/searxng-mcp.git /src \
    && python -m pip install --no-cache-dir --upgrade pip \
    && python -m pip install --no-cache-dir /src \
    && python -m pip install --no-cache-dir 'mcp>=1.27.0,<2' \
    && rm -rf /src \
    && groupadd --gid 10001 app \
    && useradd --create-home --uid 10001 --gid 10001 --shell /usr/sbin/nologin app \
    && mkdir -p /tmp/searxng-mcp \
    && chown app:app /tmp/searxng-mcp

USER 10001:10001
EXPOSE 8811

ENTRYPOINT ["searxng-mcp"]
CMD ["--transport", "streamable-http", "--host", "0.0.0.0", "--port", "8811"]
