# Lab SoT: Forgejo dev/paperless-erechnung → git.stadthagen.dev/dev/paperless-erechnung
# Paperless-ngx + German E-Rechnung parsers (XRechnung / ZUGFeRD) via PyPI plugin.
#
# Build:
#   docker buildx build \
#     --build-arg PAPERLESS_VERSION=3.5.1 \
#     --build-arg PLUGIN_VERSION=0.1.4 \
#     --build-arg VERSION=1.0.0 \
#     -t git.stadthagen.dev/dev/paperless-erechnung:1.0.0 .
ARG PAPERLESS_VERSION=3.5.1
FROM ghcr.io/paperless-ngx/paperless-ngx:${PAPERLESS_VERSION}

ARG PLUGIN_VERSION=0.1.4
ARG VERSION=1.0.0
ARG VCS_REF=unknown
ARG BUILD_DATE=unknown
ARG PAPERLESS_VERSION

LABEL org.opencontainers.image.title="paperless-erechnung" \
      org.opencontainers.image.description="Paperless-ngx with XRechnung/ZUGFeRD parser plugin" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${VCS_REF}" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.source="https://git.stadthagen.dev/dev/paperless-erechnung" \
      org.opencontainers.image.base.name="ghcr.io/paperless-ngx/paperless-ngx:${PAPERLESS_VERSION}" \
      lab.paperless.version="${PAPERLESS_VERSION}" \
      lab.paperless.plugin="paperless-ngx-erechnung==${PLUGIN_VERSION}"

USER root
# Apache FOP + JRE: XRechnung archive PDF via KoSIT xr-pdf.xsl (XSL-FO → PDF).
RUN apt-get update && apt-get install -y --no-install-recommends \
      default-jre-headless \
      fop \
 && rm -rf /var/lib/apt/lists/* \
 && pip install --no-cache-dir "paperless-ngx-erechnung==${PLUGIN_VERSION}"

USER paperless
