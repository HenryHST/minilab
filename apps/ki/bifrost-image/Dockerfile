# syntax=docker/dockerfile:1.29
# Overlay on maximhq/bifrost:v2.10.0 Marketplace serving needs git on PATH.
FROM docker.io/maximhq/bifrost:v2.10.0

ARG VERSION=2.10.0-git
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown

LABEL org.opencontainers.image.title="bifrost" \
      org.opencontainers.image.description="Bifrost v2.10.0 with git for the skills marketplace" \
      org.opencontainers.image.source="https://git.stadthagen.dev/dev/bifrost" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.base.name="docker.io/maximhq/bifrost:v2.10.0"

USER root
RUN apk add --no-cache git \
    && git --version
USER 1000:0
