# Changelog — Buch Minilab

- 2026-11-28: UniFi NFS `192.168.0.25` Cluster-weit → **NFSv4.1** (relative `/infra01/...`-Pfade)

## [1.9.2] - 2027-01-02

### Changed

- Kapitel **Homepage**: unter 600px Icon-Raster für Lab, Apps, Tools, KI und Monitoring; Gatus-Aufklappen erst ab 601px

## [1.9.1] - 2027-01-01

### Changed

- Kapitel **Homepage**: Kacheln Lidarr und Lidarr Downloader unter Apps

## [1.9.0] - 2026-12-31

### Added

- Kapitel **Homepage Multi-Arch**: Index-Digest, amd64- und Pi-Worker, ADR-0046

### Changed

- Kapitel **Homepage**: Pin auf Multi-Arch-Index statt linux/amd64-Digest
- Kapitel **Troubleshooting**: `exec format error` → Index-Pin ohne Arch-Selector
- Kapitel **Incident 2026-12-31**: Digest-Pin-Regeln auf Multi-Arch-Stand; Ursache unverändert

## [1.8.0] - 2026-12-31

### Added

- Kapitel **Incident 2026-12-31**: Homepage CrashLoop `exec format error` — arm64-Digest von `ghcr.io/gethomepage/homepage:v2.11.0` auf amd64-Nodes; Fix Pin `sha256:c9971307…` (`bb344302`)

### Changed

- Kapitel **Homepage**: Digest-Pin nur mit `crane digest --platform linux/amd64`
- Kapitel **Troubleshooting**: Symptom Homepage `exec format error` → Incident 2026-12-31

## [1.7.7] - 2026-12-27

### Changed

- Kapitel **Homepage**: Duo-Roboter wieder 100px, gleiche Größe wie auf dem Desktop

## [1.7.6] - 2026-12-27

### Changed

- Kapitel **Homepage**: äußeres Duo behält die kompakte Statuszeile; Wetter zeigt dort nur die Temperatur

## [1.7.5] - 2026-12-27

### Added

- Kapitel **Homepage**: Open-Meteo-Wetter für Darmstadt im Header, ohne API-Key

## [1.7.4] - 2026-12-27

### Changed

- Kapitel **Homepage**: Echo-Show-Roboter wieder 100px, gleiche Größe wie auf dem Desktop

## [1.7.3] - 2026-12-27

### Changed

- Kapitel **Homepage**: Echo Show 10 Layout — größere Kacheln, weniger Nebeninfo, `?display=show`, Bookmarks **Medien** oben

## [1.7.2] - 2026-12-27

### Changed

- Kapitel **Homepage**: Bookmarks neu — Developer entfernt, Gruppe **Medien** mit ZDF und ARD Mediathek, Zwei-Spalten ab 900px

## [1.7.1] - 2026-12-27

### Changed

- Kapitel **Homepage**: fünf Service-Gruppen Lab / Apps / Tools / KI / Monitoring; Duo-Dashboard mit Statuszeile, Tools-Icon-Raster und zwei Flächen ab 900px

## [1.7.0] - 2026-12-21

### Added

- Bucket `ki`: Bifrost und MCP-Server (Excalidraw, Playwright, Grafana, SearXNG, BookStack, Kubernetes)
- GitOps: fünf ApplicationSets, AppProject `ki`

## [1.6.2] - 2026-12-19

### Added

- Apps & Hosts: Bifrost (`bifrost.stadthagen.dev`, `bifrost-ext` zuerst disabled)
- Backup-Zeitplan: Bifrost 08:00 UTC tar `/app/data`

## [1.6.1] - 2026-12-08

### Changed

- Apps & Hosts: Overlook liest Prometheus-Bereiche und Tool-Links (kein Gatus); Link auf Buch **Overlook**

## [1.6.0] - 2026-11-30

### Changed

- Kapitel **Homepage**: Auth-/Versions-Badges (`custom.js`), Squircle auf Service-Cards, Silo-Kachel, Traefik-Manager-Link entfernt, ConfigMap-Sync-Hinweis; Robot-Heads als Unterabschnitt
- Apps & Hosts: Silo-Eintrag; Web-Hinweis auf Badges

## [1.5.0] - 2026-11-06

### Added

- Kapitel **Labels & Annotations** — Lab-Contract, Dual-Write Phase 1, CNPG reload Label, grafana_folder, Longhorn PVC No-Op, newt seccomp Follow-up; Lint-Script

## [1.4.1] - 2026-11-01

### Changed

- Apps & Hosts / Troubleshooting: Helper-Pin **`k8s-toolbox:1.0.2`** (+ `-slim` für kubectl-only Jobs)

## [1.4.0] - 2026-10-31

### Changed

- Homepage Robot-Heads: lokales Vendor-Bundle (`/vendor/nxk3-robot.mjs`), Forgejo-Mirror `ops/robot-heads` (8h), Renovate-Gruppe `homepage-robot-vendor`

## [1.3.0] - 2026-10-31

### Added

- Kapitel **Homepage Robot-Heads** — Mascot auf `web.stadthagen.dev`, State aus `/api/widgets/kubernetes`, custom.js/css + ConfigMap

### Changed

- Apps & Hosts: Verweis auf Robot-Heads-Kapitel

## [1.2.1] - 2026-10-24

### Changed

- Apps & Hosts / Troubleshooting: Helper-Pin **`k8s-toolbox:1.0.1`** (Multi-Arch; Consumer-Retarget von `1.0.0`)
- Verweis Paperless-Buch → Kapitel **Trivy & CVE-Hygiene** für App-Residuals

## [1.2.0] - 2026-10-22

### Added

- Apps & Hosts / Troubleshooting: **k8s-toolbox**, Cluster-CVE-Hygiene, cert-manager **v1.21.2**
- Release-Verweis minilab **v0.15.0** · Infra_LAB **v1.16.0**

## [1.1.5] - 2026-10-17

### Added

- Troubleshooting: Verweis auf Buch **BookStack** → PDF-Export Fehleranalyse

## [1.1.2] - 2026-10-09

### Changed

- Apps & Hosts: Registry htpasswd / UI `REGISTRY_SECURED`; Verweis Buch **registry**

## [1.1.1] - 2026-10-06

### Changed

- kubeconfig-user: Abschnitt **Kubeconfig lokal nutzen** (Extract, export, optional Merge in `~/.kube/config`)

## [1.1.0] - 2026-10-06

### Added

- Kapitel **kubeconfig-user**: Ops-App Wave 1 (SA cluster-admin + Job → Kubeconfig-Secret), Flags, Extract
- Sync-Waves: Eintrag `kubeconfig-user` unter Wave 1

## [1.0.0] - 2026-09-27

### Added

- Erstes BookStack-Buch Minilab (Übersicht, Apps, Sync Waves, Authentik, Backup, Troubleshooting, Error Pages)
