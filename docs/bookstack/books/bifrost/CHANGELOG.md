# Changelog — Buch Bifrost

## [1.6.0] - 2027-01-02

### Added

- Kapitel **Helm und GitOps** mit OCI-Katalog `oci://git.stadthagen.dev/dev/charts/bifrost`

## [1.5.0] - 2026-12-21

### Added

- LAN-Marketplace für Skills, Image `v2.9.2-git`, Sync aus Forgejo `dev/bifrost-skills`

## [1.4.0] - 2026-12-21

### Added

- ApplicationSet `ki`, Pfade `apps/ki/…`
- MCP-Clients Grafana, SearXNG, BookStack, Kubernetes

## [1.3.0] - 2026-12-21

### Added

- Grafana-MCP-Panels, PrometheusRule in `monitoring`, LAN-HTTPRoute ohne `/metrics`.

## [1.2.0] - 2026-12-21

### Added

- MCP-Client `playwright` über Cluster-Service `playwright-mcp:8931`; kein LAN-HTTPRoute.

## [1.1.0] - 2026-12-20

### Added

- MCP-Client `excalidraw` über Cluster-Service; `/mcp` weiter Virtual-Key-pflichtig.

## [1.0.1] - 2026-12-19

### Fixed

- OTel `collector_url` enthält `/v1/traces`. Keyless OpenAI-Provider, damit anonyme Inference `401` liefert.

## [1.0.0] - 2026-12-19

### Added

- Übersicht, Auth/Setup-Token, Observability, Backup/Restore, Quellen
