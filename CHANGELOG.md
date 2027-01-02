# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Changed

- **Paperless** — Image `paperless-erechnung:1.0.1` (Paperless-ngx `3.6.3`, Plugin `paperless-ngx-erechnung` `0.1.5`). Restore-PostSync mountet Longhorn-RWO erst nach Scale-down.
- **Homepage Duo** — unter 600px nutzen Lab, Apps, KI und Monitoring dasselbe 3er-Button-Raster wie Tools. Gatus ist dort eine normale Kachel; der Aufklapper bleibt ab 601px.
- **Homepage Silo** — Versions-Badge folgt SemVer aus minilab_b `apps/fun/silo/values.yaml`. Fallback `0.24.4`.

### Added

- **Paperless Helm** — Lab-Chart `apps/dev/paperless/charts/paperless` `0.1.0`, Site-Values `values.yaml`, committed `helm-manifest.yaml` (ADR-0014). OCI `oci://git.stadthagen.dev/dev/charts/paperless:0.1.0`. Argo bleibt Directory-Source. BookStack Paperless **1.14.0** mit Kapitel Helm und GitOps.
- **Paperless Auto-Update** — Forgejo `dev/paperless-erechnung` Workflow `update.yml` (täglich + Dispatch): GitHub Release + PyPI, Image-Build, GitOps-Pin in `values.yaml`. `image.yml` liest Build-Args aus dem Dockerfile. Katalog-Repo `apps/ops/helm-charts` mit Secret `MINILAB_B_GIT_TOKEN` für privates minilab_b.
- **Helm-OCI Backup** — CronJob `helm-charts-backup` in Namespace `forgejo`: Katalog-Pins pullen, Archiv `helm-charts-*.tar.gz` nach RustFS `s3://helm-charts-backups/`, höchstens alle 48 Stunden, Keep 14.
- **Lidarr / Downloader ExternalAuth** — Gateway-Listener `https-lidarr` / `https-lidarr-downloader`, Day-0 Blueprints `day0-lidarr` / `day0-lidarr-downloader`, Outposts `ak-outpost-lidarr` / `ak-outpost-lidarr-downloader`. ReferenceGrant für Namespace `lidarr`. Gatus: `/ping` und `/api/health` **200**, UI-SSO **302**. HTTPRoutes liegen in minilab_b. BookStack-Import über Source `minilab-b-docs` (Buch Lidarr **1.1.0**, Silo **2.0.1**).
- **Homepage Lidarr** — Kacheln `lidarr` und `lidarrdownloader` unter Apps. SSO-Badges, Versions-Badges `3.1.6` und Digest-Kurzform.
- **AppProject `dev`** — Destination-Namespace `lidarr` für ApplicationSet `fun`.
- **Prowlarr ExternalAuth** — Gateway-Listener `https-prowlarr`, Day-0 Blueprint `day0-prowlarr`, Outpost `ak-outpost-prowlarr`. ReferenceGrant für Namespace `prowlarr`. Gatus: `/ping` **200**, UI-SSO **302**. HTTPRoute liegt in minilab_b. Homepage-Kachel `prowlarr`. AppProject Destination `prowlarr`. BookStack-Import über Source `minilab-b-docs` (Buch Prowlarr **1.0.0**, Lidarr **1.2.0**).

## [1.5.0] - 2026-12-29

Plattform nxk3 läuft auf Kubernetes **v1.38.0**. Longhorn bleibt **1.13.1**. Begleit-Release: [Infra_LAB v2.5.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v2.5.0).

### Added

- **BookStack Import minilab_b** — Source `minilab-b-docs` klont `https://github.com/HenryHST/minilab_b.git` (`docs/bookstack/books`). Damit kommen Silo **2.0.0**, Audiobookshelf, Sonarr und Radarr ins Wiki. PAT braucht `contents:read` auf minilab_b.
- **Sonarr / Radarr ExternalAuth** — Day-0 Blueprints `day0-sonarr` / `day0-radarr`, Outposts `ak-outpost-sonarr` / `ak-outpost-radarr`. ReferenceGrant für Namespaces `sonarr`/`radarr`. Gatus SSO-Checks erwarten **302**; `/ping` bleibt **200**. HTTPRoutes liegen in minilab_b.

### Fixed

- **Gateway** — retired Listener `https-vw-restore` entfernt (Secret `vw-restore-tls` fehlt, Gateway sonst Degraded).
- **otel-collector** — ungültiges `resource_to_telemetry_conversion` für contrib 0.167 entfernt.
- **authentik-pg** — Git-Spec entspricht dem live Recovery-Cluster (48Gi, StorageClass `longhorn`).
- **CNPG Backup-Alert** — gatus/`status` gilt erst nach 26h als stale (täglicher Snapshot).
- **karakeep Meilisearch** — `MEILI_UPGRADE_DB` für DB 1.54.3 → Engine 1.60.1.
- **podcraft / unifi-sms** — Digest-Pins auf die aktuellen Forgejo-Manifeste, nachdem die alten Digests 404 lieferten.

### Changed

- **Forgejo Actions Runner** — Image `code.forgejo.org/forgejo/runner` **6.4.0 → 13.3.0** (Init `runner-register` + Container `runner`). DinD bleibt `docker:29.10.2-dind`. `forgejo-runner register` bleibt (in 13.x deprecated).
- **BookStack Longhorn 1.4.0** — Chart **v1.13.1**, Datenpfad `/var/mnt/longhorn`, Over-Provisioning **150**, Backup-Target RustFS. NFS bleibt Rollback.

## [1.4.0] - 2026-12-26

Bifrost und ApplicationSet `ki` sind live. Image-Pins folgen den Commits seit v1.3.0. Begleit-Releases: [Infra_LAB v2.4.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v2.4.0), [minilab_b v0.2.0](https://github.com/HenryHST/minilab_b/releases/tag/v0.2.0). Plattform nxk3 läuft auf Kubernetes **v1.37.4**.

### Added

- **Bifrost Skills** — Git-Quelle `apps/ki/bifrost-skills` mit lokalen Skills und vendored `mtrense/skills`. Image `git.stadthagen.dev/dev/bifrost:v2.9.2-git`. CronJob `bifrost-skills-sync`. LAN-Marketplace `https://bifrost.stadthagen.dev`. ADR-0045.
- **ApplicationSet `ki`** — AppProject `ki`, Bucket `apps/ki/` für Bifrost und MCP-Server. Grafana-, SearXNG-, BookStack- und Kubernetes-MCP Cluster-HTTP, read-only wo vorgesehen. Homepage-Chip Bifrost `v2.9.2`. Skill-Repo `apps/ki/bifrost-skills` ohne Marketplace. ADR-0044. SearXNG-MCP-Image `0.2.1` pinnt `mcp<2`. `enableServiceLinks: false` und `SEARXNG_MCP_PORT=8811`, damit der Service-Link den Prozess nicht mit `tcp://…` beendet. BookStack-MCP-Probes `timeoutSeconds: 8`, weil `/health` die BookStack-API prüft. Playwright-MCP `--allowed-hosts` enthält `127.0.0.1:8931` für den Smoke-Port-Forward.
- **Bifrost** — LLM/MCP-Gateway `bifrost.stadthagen.dev`, Chart **2.1.53** / Image `git.stadthagen.dev/dev/bifrost:v2.9.2-git`. Dashboard-Passwort, Inference nur mit Virtual Key, Pangolin `bifrost-ext`. SQLite-Backup 08:00 UTC. ADR-0043.
- **Playwright MCP** — Cluster-App `playwright-mcp` mit Image `mcr.microsoft.com/playwright/mcp:v0.0.88`. Bifrost-Client `playwright`, sticky HTTP, kein LAN-Host.
- **Excalidraw MCP** — Cluster-App `excalidraw-mcp`, Bifrost-Client `excalidraw`.
- **Bifrost Prometheus** — Grafana-Dashboard mit MCP-Panels. PrometheusRule `bifrost-alerts` in `monitoring`, plus Warning `BifrostMcpToolErrors`. LAN-HTTPRoute liefert `/metrics` nicht aus.
- Release-Notes [`docs/releases/v1.4.0.md`](docs/releases/v1.4.0.md)

### Changed

- **Authentik** — Chart / Runtime **2026.11.1**. BookStack Authentik **1.6.0**.
- **Forgejo Backup** — CronJob `forgejo-backup` behält nach dem Upload die 14 neuesten Archive `forgejo-*.tar.gz` in `s3://forgejo-backups/`. Quota 200 GiB setzt die RustFS-Rolle in Infra_LAB.
- **Forgejo Helm** — ApplicationSet **17.3.3 → 17.3.5**.
- **Vaultwarden** — Image **1.37.5 → 1.38.0**. BookStack Vaultwarden **1.3.1**.
- **Termix** — Image **26.12.1 → 26.12.2**. BookStack Termix **1.2.1**.
- **draw.io** — **32.8.8 → 33.0.6**. **Stirling-PDF** **3.6.1 → 3.6.2**. **WUD** **9.10.1 → 9.11.0**.
- **Hetzner webhook** — cert-manager Webhook **v0.10.0**.
- **Argoplane** — Chart **1.8.0 → 1.9.0**.
- **kube-prometheus-stack** — Chart **96.9.1 → 96.10.0**.
- **podcraft 0.5.10** — Host, Tageszähler und Rate stehen mit Netz, Modell und Firmware in einem 3-Spalten-Raster. Pin `@sha256:d905cc19…`. — SMS-Status reicht Netz, Modell und Firmware an die zweite Chip-Zeile durch. Slot, ICCID und PIN bleiben aus. Pin `@sha256:6ab43b3b…`.
- **unifi-sms 0.1.7** — ubus-Payload wird gequotet, `{"error": -1}` plus `logread` landen in `last_error`, `send-sms` wird nicht wiederholt. SSH-Timeout und Keepalive. Status zeigt Firmware, Board und SIM. SMS-Teile brechen an Wortgrenzen. Pin `@sha256:3f1063ca…`.
- **unifi-sms 0.1.8** — Firmware, Modell und SIM stehen unter der Statuszeile und brechen um, statt am Kartenrand abgeschnitten zu werden. Pin `@sha256:bef4c5e7…`.
- **unifi-sms 0.1.9** — Modem-Karte als Kacheln. Netz (SPN) eigene Kachel. PIN und PUK verlassen die API nicht. Pin `@sha256:7aaf2d95…`.
- **Python deps** — `python-multipart` **0.0.37**, `fastapi` **0.168.4**, `uvicorn` **0.58.0**.

## [1.3.0] - 2026-12-16

WUD-Welle vom 16.12. Patches bleiben auf der bisherigen Linie. Wo WUD einen Minor und einen Patch nennt, ist der Patch gepinnt. Begleit-Release Plattform: [Infra_LAB v2.3.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v2.3.0). Fun-Apps: [minilab_b v0.1.0](https://github.com/HenryHST/minilab_b/releases/tag/v0.1.0).

### Changed

- **Longhorn** — Chart **v1.13.0 → v1.13.1**. CSI-Attacher `v4.13.1-20261210`, Provisioner `v6.4.1-20261210` (Chart-Defaults).
- **kube-prometheus-stack** — Chart **92.22.0 → 96.3.0**. Grafana **13.4.0**, Prometheus **v3.17.0-distroless**, Alertmanager **v0.35.1-distroless**. Operator-Pin **v0.95.2** (CRDs dieses Charts). `v0.96.0` ist nicht das Chart-`appVersion`.
- **Loki** — Image **3.7.11**, Memcached **1.6.47-alpine**, Rules-Sidecar **2.14.3**, memcached-exporter **v0.18.0**, Gateway-Exporter **0.5.2**.
- **Alloy** **v1.23.0**. **OpenTelemetry Collector** **0.167.0**.
- **Apps** — Forgejo **17.0.3**, SearXNG **2026.12.12-782b59810**, Termix **26.12.1** (der Pin **26.12.0** aus diesem Zyklus ist damit überholt), Valkey **9.1.5-alpine**, ByteStash **1.5.14**, Excalidash **0.6.10**, Gotenberg **9.11.1**, draw.io **32.8.8**, Tika **4.3.0**, Stirling-PDF **3.6.1-fat**, Headlamp **v0.46.0**, system-upgrade-controller **v0.20.2**, curl **8.24.0**, Docker-in-Docker **29.10.2**, Forgejo Runner **6.4.0**, MariaDB **11.8.10**, Meilisearch **v1.60.1**.
- **Overlook 0.9.0**, **CloudNativePG Chart 0.30.0** (Operator **1.31.0**), **Trivy Operator Chart 0.39.0** (Operator **0.37.0**) sind in diesem Release mit enthalten.

### Added

- Release-Notes [`docs/releases/v1.3.0.md`](docs/releases/v1.3.0.md)

## [1.2.0] - 2026-12-10

Paperless schreibt das nächtliche ZIP weiter auf NFS und kopiert es alle 48 Stunden nach RustFS. Der CronJob läuft auf dem Talos-Cluster. Begleit-Release Plattform: [Infra_LAB v2.2.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v2.2.0).

### Added

- **Paperless RustFS** — `paperless-backup-cron` lädt ZIP und `.meta` nach `paperless-backups`, wenn das neueste ZIP im Bucket fehlt oder mindestens 48 Stunden alt ist. Versionierung, 100 GiB und Lifecycle 3294 Tage setzt die RustFS-Rolle, nicht der Job. [ADR-0042](docs/adr/0042-paperless-rustfs-backup.md). BookStack Paperless **1.13.0**.
- **Forgejo image-repo sync** — Forgejo Actions `sync-from-minilab` (LAN) pull `podcraft` / `unifi-sms` from public minilab; LAN script `scripts/forgejo-sync-image-repos.sh`. GitHub-hosted push sync removed (DNS `git.stadthagen.dev` → `192.168.0.215`).
- **podcraft UI** — Bencho liquid toggles (MIT) on Settings → Anzeige and Podinfo Controls (Ready/Fault); Bencho Label Input on SMS An/Nachricht; `node --test` helpers under `apps/dev/podcraft/tests/`.
- **unifi-sms UI** — same Label Input on send form; `apps/ops/unifi-sms/tests/ui-lbi.test.js`.
- **podcraft 0.5.1** — Image pin `git.stadthagen.dev/dev/podcraft:0.5.1@sha256:e61261f7…` (UI polish).
- **podcraft 0.5.2** — Compact liquid toggles (~52×28); fix SMS Label Input stacking (`label { display: grid }` override); pin `@sha256:0fda27b5…`.
- **unifi-sms 0.1.6** — Same SMS label horizontal fix; pin `@sha256:87501d5e…`.
- Release-Notes [`docs/releases/v1.2.0.md`](docs/releases/v1.2.0.md)

## [1.1.0] - 2026-11-29

Begleit-Release Plattform: [Infra_LAB v2.1.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v2.1.0).

### Changed

- **cert-manager** — Helm Pin **v1.21.3** (`applicationset-ops`); Values ohne entfernte Prometheus-`targetPort`/`path`-Keys (1.20→1.21).
- **Vaultwarden** — Image **1.37.5** (Security); Chart-README/Tests auf AppVersion 1.37.5 ausgerichtet.
- **Argo CD Kompat** — Server-Pin v3.6.3 / Chart 10.20.0 in Infra_LAB; Helm `releaseName` literal (Preflight Applications).

## [1.0.0] - 2026-11-06

**Major:** GitOps-Edge auf **Cilium Gateway API** (Traefik Hard-Cutover). Alle App-Routen als `HTTPRoute`; zentral `apps/infra/gateway` (VIP `.215`). Begleit-Release Plattform: [Infra_LAB v2.0.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v2.0.0). PRs #179–#184.

### Added

- **Gateway stack** — `apps/infra/gateway` (`gateway-system/nxk3`), `MIGRATION.md`, `EXTERNALAUTH.md` (Matrix der ExternalAuth-HTTPRoutes).
- **Gateway smoke CronJob** — `gateway-system/gateway-smoke` alle 15 min; PrometheusRules `GatewaySmokeJobFailed` / `GatewaySmokeStale` / `GatewayL2LeaseOnForbiddenNode`.
- **Vaultwarden** — vendored Helm (SMTP + Emergency Access); amd64 `nodeSelector` am Restore-Job; Buch-Updates ImagePull-Kaskade.
- **Monitoring** — HA Prometheus scrape + Home-Assistant-Dashboard; UniFi Poller DPI (`save_dpi` / `save_traffic`) + Grafana sidecar restore; Longhorn Grafana via sidecar.
- **Gatus** — UI-Branding an Authentik Stadthagen Home angeglichen.
- **CNPG** — Operator-Egress TCP 9090 zum Barman-Plugin; CloudNative-PG Buch 1.5.0.

### Changed

- **Edge: Traefik → Cilium Gateway API** — alle App-`IngressRoute`s → `HTTPRoute` + TLS `ReferenceGrant`; Authentik ForwardAuth → `ExternalAuth` (`/auth/envoy`); error-pages Catch-all/Middleware entfernt (CEC in Infra_LAB). Siehe [ADR-0038](docs/adr/0038-cilium-gateway-api.md), `apps/infra/gateway/MIGRATION.md`.
- **NetworkPolicy template** — Gateway open-port (nicht kube-system); Kommentare Traefik → Cilium Gateway / `reserved:ingress`.
- **k8s-toolbox 1.0.2** — Alpine 3.24, kubectl SHA256, full+slim (SBOM+provenance); Consumer-Pins; slim für GC/Theme/Permissions/kubeconfig/paperless-inbox; aws-cli im full-Image.
- **Forgejo Actions** — act job image + absolute action URLs (unblock Actions).
- Image/Chart bumps — u. a. Vaultwarden, WUD, unpoller, searxng, gotenberg, kromgo, k8s-sidecar, geoipupdate, ApplicationSet Helm.

### Fixed

- **Gateway cutover follow-ups** — NetworkPolicies öffnen App-Ports für Cilium Gateway; forgejo/wud ohne RE2 negative-lookahead paths; vaultwarden LAN redirect via nginx (PathPrefix + 302; RequestRedirect-only 404); Authentik `idp-tls` ReferenceGrant standalone; monitoring NP-Namespace.
- **Mosquitto** — LDAP bind password whitespace trim; Preflight-Debug entfernt.

### Removed

- **Traefik chart leftovers** — termix/vaultwarden IngressRoute templates; `traefik-manager` App + AppProject-Namespace; Authentik helm-manifest Traefik Middleware RBAC; error-pages Traefik-Middleware.

## [0.16.0] - 2026-11-01

**CNPG Day-2** (WAL/Backup-Alerts, Barman Cloud Plugin → RustFS), Authentik in-tree-barman-Fix (#170), Forgejo als Lab-Registry. Begleit-Release Plattform: [Infra_LAB v1.18.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.18.0).

### Added

- **CNPG Day-2** — PrometheusRules `cnpg-alerts` (WAL stall / failed archive / backup stale / PVC >80%, adapted from wrmilling/k3s-gitops); Barman Cloud Plugin (`apps/infra/plugin-barman-cloud` chart 0.8.1) + Authentik `ObjectStore authentik-pg-wal` → RustFS; ScheduledBackup `authentik-pg-plugin`.
- **Forgejo** — `apps/dev/forgejo` (Helm chart 17.3.1, app **16.0.6**): Git + Lab OCI registry, Traefik IngressRoute `git.stadthagen.dev`, backup CronJob → RustFS, Actions runner on `nxk3-w06`, Affinity w05/w06; AppSet `dev` wave 3.
- **Image repos (Forgejo)** — SoT builds: `dev/vw-restore`, `ops/k8s-toolbox`, `dev/podcraft` → `git.stadthagen.dev/{dev,ops}/…` via Actions (label `docker`).
- **pangolin-publish** — `git-ext` resource prepared with `enabled: false`.

### Changed

- **BookStack MariaDB** — interim image `mariadb:11.8.9` (Docker Hub); old `registry.stadthagen.dev/dev/mariadb:…` no longer pullable after Distribution cutover. Target later: Forgejo `git.stadthagen.dev/dev/mariadb:11.8.9-gosu1`.
- **BookStack oidc-relink hook** — default skip path uses public `alpine:3.22` so PostSync is not blocked when Forgejo `k8s-toolbox` pull auth fails.
- **Image refs** — consumers of `k8s-toolbox`, `vw-restore`, `podcraft` pull from `git.stadthagen.dev/…` (was `registry.stadthagen.dev/…`).
- **GHA image workflows** — `k8s-toolbox-image`, `vw-restore-image`, `podcraft-image` are `workflow_dispatch` only (lab SoT = Forgejo).

### Fixed

- **Authentik CNPG** — remove in-tree `barmanObjectStore` / barman ScheduledBackup on `standard-bookworm` (WAL fill → IdP 503); PVC **48 Gi** (#170).

### Removed

- **n8n** — removed from Dev: AppSet/AppProject, `apps/dev/n8n`, Day-0 Blueprint `day0-n8n`, Homepage/Gatus, BookStack-Buch; ADR-0028 superseded.
- **Distribution registry / registry-ui** — removed from AppSet `ops` (cutover to Forgejo; ADR-0027 / Infra_LAB).

## [0.15.0] - 2026-10-22

**k8s-toolbox**, Cluster-weite **CVE-Hygiene** (Helper/CNPG/MariaDB), **cert-manager v1.21.2**, Trivy **0.37.0**, Authentik/Gatus HA-Härte, Podcraft, Image-Bumps. Begleit-Release Plattform: [Infra_LAB v1.16.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.16.0).

### Added

- **k8s-toolbox** — `apps/ops/k8s-toolbox` (VERSION **1.0.0**, Dockerfile, GHA `k8s-toolbox-image.yml` → `ghcr.io/henryhst/k8s-toolbox`; lab mirror `git.stadthagen.dev/ops/k8s-toolbox`).
- **Podcraft** — k3s Workload-Control-Plane mit Pulse UI; HA-Beispielpaket; Authentik SSO für Browser-Workloads-API.
- **Mosquitto** — multi-arch Exporter, Lab-Registry-Pull, Broker Anti-Affinity.
- **Authentik** — dual NFS+S3 Backups; CNPG×2 / Redis STS / IM CPU; server HPA.

### Fixed

- **CVE hygiene (GHSA-6q48-6c7w-9gw2 / CVE-2025-68121)** — `alpine/k8s` → `k8s-toolbox:1.0.0`; CNPG dated Oct-19 tags; BookStack MariaDB / n8n Postgres gosu rebuilds; backup CronJobs CNPG `pg_dump`.
- CNPG/Authentik kritische CVEs; Gatus CNPG recover / PriorityClass; BookStack `AUTH_AUTO_INITIATE` OIDC-Race; Prometheus/Kromgo auf Proxmox-Workern.

### Changed

- **cert-manager** — Helm **v1.21.2** (grpc **1.83.2**, CVE-2026-84304).
- **Trivy Operator** — Chart **0.37.0** / Trivy-Server **0.76.0**.
- **Longhorn CSI** — provisioner **v6.3.0**, attacher **v4.13.0**.
- Image bumps — Newt, Gatus, Vaultwarden, Paperless, drawio, Homepage, Audiobookshelf, WUD **9.5.0**, BookStack **v26.09.2**, kube-prometheus-stack **92.0.0**, u. a.
- Vaultwarden Restore-UI `vw-restore` **1.0.5**/**1.0.6**.

## [0.14.0] - 2026-10-11

Authentik **HA / Pi-Fallback** (soft Proxmox-Affinity, Replicas 2, PDB), Gatus, WUD, Vaultwarden Restore-UI. Begleit-Release Plattform: [Infra_LAB v1.13.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.13.0).

### Added

- **Authentik Scheduling/HA** — soft `nodeAffinity` bevorzugt `worker=true` (Proxmox); **kein** hard `nodeSelector` / hostname-Pin; server/worker **replicas 2**, RollingUpdate, PDB `minAvailable: 1`; Kustomize-Patch `clear-nodeselector.yaml` gegen verwaiste Selectors.
- **Vaultwarden Restore-UI Image** — `ghcr.io/henryhst/vw-restore` aus `apps/dev/vaultwarden/restore-ui/` (SemVer via `VERSION`, Tags `X.Y.Z`/`latest`/`sha-*`, GHA → GHCR).
- **Vaultwarden Restore-UI** — `https://vw-restore.stadthagen.dev` (ForwardAuth, `vaultwarden_admins`), Dark-Vault-Look; wählt Archiv inkl. `latest` und startet Restore-Job. Day-0 Blueprint `day0-vw-restore`.
- **Gatus (#115)** — ersetzt Uptime Kuma. Helm-Chart `gatus` 1.5.0 (v5.34.0) in Namespace `status`, URL `status.stadthagen.dev`. CloudNativePG (PG 16), Authentik-OIDC (`gatus_admins`), Pushover, ServiceMonitor. ADR-0034. Buch `gatus`. Archify `gatus-architektur`.
- **WUD 9.3.0** — `apps/ops/wud` (ApplicationSet `ops`, Wave 3, Namespace `wud`, `wupd.stadthagen.dev`). Nur melden: Kubernetes-Watcher (ClusterRole `wud-reader`, nur get/list) und interne Registry `registry.stadthagen.dev`. Meldungen per Pushover (Trigger `NXK3`) und MQTT mit Home-Assistant-Discovery. Login per Authentik-OIDC (`wupd_admins`/`wupd_users`, `DEFAULTROLE=none`). Image digest-gepinnt, PVC `wud-store`, ServiceMonitor; `/metrics` nicht öffentlich geroutet. Secret `wud-env` aus Infra_LAB `k3s_secrets`.
- **WUD-Monitoring** — Grafana-Dashboard `grafana-dashboard-wud` (upstream `overview.json` 9.3.0), PrometheusRule `wud-alerts` (Scrape down, Trigger-Fehler, leerer Watcher) und Gatus-Endpoint `wud` (`/health`, Pushover).
- **Buch `wud`** (v1.0.0, 7 Kapitel) — Archify `wud-architektur` und `wud-update-flow` mit PNG-Exporten.
- **Buch `vaultwarden`** (v1.0.0, 9 Kapitel) — Deploy, DOMAIN/`vw-ext`, OIDC, Secrets, Pangolin, Backup/Restore, Betrieb.

### Changed

- **Vaultwarden Backup** — Cron `0 2,14 * * *`, Retention 14; Gatus-Wartung 02:00 und 14:00 UTC; Buch v1.1.0 (Argo Create Job + Restore-UI).
- **Anleitungen Zugang** — Vaultwarden-URL auf `vw-ext.stadthagen.dev`; Verweis auf Ops-Buch.
- **Backup** — der 01:00-UTC-Slot ist `pg_dump` von Gatus statt tar von Uptime Kuma (ADR-0015).
- **Homepage** — Link auf Gatus; das Uptime-Kuma-Widget entfällt (die Seite liegt hinter OIDC).
- **Pangolin publish** — Public-Hosts `bookstack-ext` → `book-ext`, `vaultwarden-ext` → `vw-ext` (BookStack `APP_URL`, Vaultwarden `DOMAIN`, `pangolin-publish` niceId/subdomain/DNS).

### Removed

- **Uptime Kuma** — App `status`, Namespace `uptimekuma`, SQLite-PVC. ADR-0012 ist abgelöst.

## [0.13.0] - 2026-10-07

Authentik auf CloudNativePG und gemeinsamem Redis, Trivy Operator, Termix-Postgres, Mosquitto-LDAP-Preflight, Kyverno-Audit (in den ApplicationSets aus). Begleit-Release Plattform: [Infra_LAB v1.12.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.12.0).

### Added

- **CloudNativePG (#70)** — Wave-1 Helm-App `apps/infra/cloudnative-pg`: Operator 1.28.0 (Chart 0.27.0) in `cnpg-system`, ServiceAccount `postgres-cloud-sa`, PodMonitor, NetworkPolicy; ADR-0030.
- **Termix auf CloudNativePG** — Cluster `termix` (1 Instanz, PG 16, 1 Gi Longhorn), Service `termix-rw`; Backup/Restore `PGHOST=termix-rw`.
- **Authentik auf CloudNativePG** — Postgres von Bitnami auf den Operator umgestellt.
- **Trivy Operator** — Wave-1 Helm-App `apps/ops/trivy-operator` (Chart 0.32.1) in `trivy-system`; `ignoreUnfixed`, Exclude `kube-system`/`trivy-system`, ServiceMonitor; ADR-0031; Archify `trivy-architektur`.
- **kubeconfig-user** — Chart in `apps/ops` mit cluster-admin Job; Image `alpine/k8s`.
- **Kyverno** — Audit-Admission mit BookStack-Doku.
- **BookStack** — Bücher `cheat-sheets` v1.0.0, `authentik` v1.1.0, `longhorn` v1.0.0, `termix` v1.0.0, `cloudnative-pg` v1.4.0, `trivy-operator` v1.1.0, `mosquitto` v1.2.0.
- **GitHub** — `CODEOWNERS`, Issue- und Pull-Request-Vorlagen.

### Changed

- **Authentik Redis** — `AUTHENTIK_REDIS__HOST=redis.redis.svc.cluster.local`, Namespace `authentik` in `redis-ingress`, Server-Speicher 1 Gi Request / 3 Gi Limit. Login-HTML p90 bei ~130 ms.
- **Trivy Operator (#91)** — eingebauter Trivy-Server, `service.headless: false`, Grafana-Dashboard gnetId 17813; höheres Memory-Limit.
- **Mosquitto** — Broker `ghcr.io/henryhst/mosquitto-custom:1.1.1` (glibc, amd64). Exporter auf den laufenden Digest `sha256:241570341cd144c27ca0952255a2726a4964b7397bfed93a98707b32eb06858c` (kein Semver-Tag). Init `ldap-preflight` wartet auf den LDAP-Outpost und meldet Bind-Fehler vor dem Broker-Start.
- **CloudNativePG Backup** — Volume-Snapshots für Termix alle 6 Stunden (Klasse `longhorn`). PodMonitor, Alerts `cnpg-alerts`, Grafana-Application `cnpg-grafana`. Kein WAL-Archiv.
- **Argo CD ApplicationSets** — `info` und UI-Prefs in den Templates. Kyverno in den Sets aus, damit die API entlastet wird.
- **BookStack Jobs** — Import und Theme-Sync wählen den laufenden App-Pod (`instance=bookstack`, `phase=Running`) und setzen Requests/Limits. Debug-Ausgaben entfernt.
- **k8tz** — Requests und Limits für das Kyverno-Init-Container.
- **Images** — n8n v2.43.0, code-server v4.140.0, Meilisearch v1.54.3, `alpine/k8s` v1.37.1.

### Fixed

- **Termix ServiceAccount** — `automountServiceAccountToken` wird nicht mehr ignoriert. PodMonitor heißt `termix-instances`.
- **Termix Argo-Diff** — `GUACD_TUNNEL_HOST` nur noch einmal (`127.0.0.1`).

## [0.12.0] - 2026-09-30

Mosquitto MQTT (#90) mit LDAP, Prometheus-$SYS-Exporter, Smoke-Probe und BookStack/Archify. Begleit-Release Plattform: [Infra_LAB v1.10.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.10.0).

### Added

- **Mosquitto (#90)** — Wave-1 App `apps/infra/mosquitto`: go-auth LDAP → Authentik Outpost, LB `192.168.0.218` (1883/8883/9001), Certificate `mqtt-pro.stadthagen.dev`, Grafana MQTT datasource/dashboard; ADR-0029; BookStack-Buch `mosquitto`
- **Mosquitto metrics & probe** — `sys_interval 10`, `sapcc/mosquitto-exporter` + ServiceMonitor, Grafana Prometheus-Dashboard **Mosquitto Broker ($SYS)**, `mqtt-tools` + CronJob `mqtt-smoke`; BookStack v1.1.0 + Archify `mosquitto-architektur`
- **n8n (#87)** — Wave-3 App `apps/dev/n8n`: 8gears Helm → `helm-manifest.yaml`, Postgres, Traefik ForwardAuth (`ak-outpost-n8n`), Webhook-Bypass, SMTP, NFS Backup/Restore; ADR-0028; Homepage Tools; BookStack-Buch `n8n`
- **Audiobookshelf E-Mail** — PostSync Job `audiobookshelf-email` (Wave 7) setzt BookStack-SMTP (`mail.henrystadthagen.de:465`) per `PATCH /api/emails/settings`; Secret `audiobookshelf-smtp` in Infra_LAB (#86)

### Changed

- BookStack-Buch `audiobookshelf` v1.1.0 — SMTP/OIDC/Init PostSync-Waves dokumentiert; ADR-0027 + App-README
- ADR-0015 — n8n Backup-Zeile (03:30 UTC)

## [0.11.0] - 2026-09-27

Apps-Buckets (#72), Authentik/ByteStash NFS Backup/Restore, Wave-3 Apps (ByteStash/SearXNG/Kromgo/k8tz). Begleit-Release Plattform: [Infra_LAB v1.9.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.9.0).

### Added

- **ADR-0022** — Workloads under `apps/{infra,monitoring,ops,dev}/`; four ApplicationSets + AppProjects; bootstrap Application `gitops-bootstrap` (#72)
- `apps/dev/bytestash` — Snippet-Store mit Authentik OIDC (#69); NFS backup 06:00 UTC + bootstrap restore
- `apps/ops/authentik` — NFS backup 05:00 UTC (`pg_dump` + `/media`) + bootstrap restore ([ADR-0015](docs/adr/0015-backup-restore-cronjobs.md))
- Wave-3: `searxng` (#65), `kromgo` (#67), `k8tz` (#68); Stirling-PDF locale/2GB upload/mail (#66)
- Archify workflows: `app-nfs-backup`, `app-bootstrap-restore`
- BookStack: ByteStash `04-backup-restore`; Auto-Import Workflow + `scripts/bookstack-import/`

### Fixed

- Grafana `grafana-data` PVC on Immediate Longhorn SC (post-#72 cutover)
- ByteStash Longhorn StorageClass / worker node pin

### Notes

- Restore bleibt bewusst getoggelt (`*-restore.enabled`); Secrets nicht im Archive
- Branding-Media-Sync ≠ Authentik-Backup

## [0.10.0] - 2026-09-26

Hubble UI Exposure + Authentik ForwardAuth (ADR-0018). Begleit-Release Plattform: [Infra_LAB v1.8.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.8.0).

### Added

- `apps/ops/hubble-ui` — Certificate, IngressRoute, NetworkPolicy, ForwardAuth-Middleware für `hubble.stadthagen.dev` (kein zweites UI-Helm-Release)
- Day-0 Blueprint `day0-hubble-ui` — Proxy Provider + Outpost `ak-outpost-hubble-ui`; App-Logo `branding/hubble-light-1.svg` (Authentik Media)

### Notes

- Workload (Relay/UI Deployments) bleibt Infra_LAB Ansible `cni_cilium` (`cilium_hubble_*`)
- Seit v0.9.0 mit enthalten: BookStack Offline-Export/PDF-Fonts/SMTP, Authentik media-sync PostSync, Termix 2.8.0, diverse Renovate-Bumps

## [0.9.0] - 2026-09-25

Authentik cluster IdP (`apps/ops/authentik`) inkl. Day-0 registry-ui Outpost-Blueprint; ForwardAuth wieder aktiv. Begleit-Release Plattform: [Infra_LAB v1.7.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.7.0).

### Added

- `apps/ops/authentik` — GitOps IdP auf `idp.stadthagen.dev` (Helm 2026.8, Longhorn PG, Media PVC + NFS sync CronJob, IngressRoute/TLS)
- Day-0 Blueprints — Proxy Provider + Outpost `ak-outpost-registry-ui` via ConfigMap `authentik-blueprints-day0` / Helm `blueprints.configMaps` ([`BLUEPRINTS.md`](apps/ops/authentik/BLUEPRINTS.md)); Ownership mit Infra_LAB ADR-0017

### Changed

- Application `authentik` — `targetRevision: main` (nicht mehr Feature-Branch)
- `registry-ui` — ForwardAuth Middleware wieder aktiv (#56), nachdem Day-0 Outpost bereitsteht

### Notes

- IdP-Config (OAuth-Flotte, LDAP, Brand) bleibt Infra_LAB OpenTofu / `--tags authentik-bootstrap`
- Renovate bumps seit v0.8.0 (actions/checkout v7, gluetun, code-server, netshoot, send-mail) sind in diesem Tag enthalten

## [0.8.0] - 2026-09-24

GitOps-Härtung (plain directory / ApplicationSet), BookStack-Wiki, Registry, Baseline Alerting, ADRs 0001–0017. Begleit-Release Plattform: [Infra_LAB v1.6.0](https://github.com/HenryHST/Infra_LAB/releases/tag/v1.6.0).

### Added

- `bookstack` — BookStack Wiki on `book.stadthagen.dev` (gabe565 Helm → committed `helm-manifest.yaml`, MariaDB, Authentik OIDC, SMTP prepared, NFS backup/restore); ADRs 0016/0017; Git content under `docs/bookstack/`
- Architecture Decision Records under [`docs/adr/`](docs/adr/) (GitOps, Plain Directory, ApplicationSet, TLS, Longhorn, Authentik, Pangolin, Alerting, Helm strategy, backups, BookStack, …)
- `registry` — full Distribution `registry:3` GitOps stack under `apps/ops/registry/` (Deployment, ClusterIP, PVC, config, weekly GC CronJob, Traefik `registry.stadthagen.dev`, NetworkPolicy); digest-pinned image
- `registry-ui` — Joxit docker-registry-ui (Helm 1.1.4 / image 2.6.0) via ApplicationSet `infra`; namespace `registry-ui`, host `registry-ui.stadthagen.dev`; proxies `kube-registry:5000`; Authentik ForwardAuth **enabled** (`middleware-authentik.yaml`)
- Baseline Alerting (V1+V2) — PrometheusRules (`homelab-alerts.yaml`: workload, platform, Proxmox pve-exporter, Cilium) + PodMonitors für Cilium/Hubble + Loki Ruler LogQL rules (Proxmox syslog) → Alertmanager; critical/warning E-Mail routes; `promtool` tests under `apps/monitoring/kube-prometheus-stack/tests/`; design/runbook in `ALERTING.md`
- `pangolin-publish` — registered via ApplicationSet `infra` (replaces standalone Application CR)
- `status` (Uptime Kuma) — Kubernetes startup, readiness, and liveness probes (`extra/healthcheck` + HTTP `/`)
- `status` — Pod Security: `enforce: baseline` (ICMP/`NET_RAW`), `audit/warn: restricted`; Local PV/PVC replaces hostPath in pod specs
- ApplicationSet `infra` — plain YAML for `registry`, `system-upgrade-controller`, `alloy` (no `kustomization.yaml`; avoids CMP `:8081`)
- All user apps under `apps/` — plain directory (no `kustomization.yaml`); Helm apps use committed `helm-manifest.yaml` (`headlamp`, `termix`, `unifipoller`); `web` uses static `configmap.yaml`
- ApplicationSet `infra` — auto-registers `apps/ops/cert-manager`, `apps/ops/newt`, `apps/monitoring/metrics-server`, `apps/ops/registry` (homelab-style; sync-wave 0)
- BookStack-Bücher **Home Assistant** (Zigbee/Matter/Homematic/Bluetooth) und erweiterte Minilab-Kapitel; E-Mail bei HA-Buch-Änderungen

### Changed

- `apps/ops/registry` Service `kube-registry` from LoadBalancer → ClusterIP (expose via Traefik only); PVC auf **2Gi** `longhorn-loki-local` + Worker-Pin (Disk-Headroom)
- Longhorn storage over-provisioning **200%**
- Renovate packageRules for `registry` / `alpine/k8s` (kube-registry) and Joxit chart/image (registry-ui)
- AppProject `infrastruktur` moved to `apps/argocd-apps/raw/` (managed by Application `infra-applicationset`); removed Application `infrastruktur-project` and `bootstrap/` — fixes missing project for Longhorn / ApplicationSet apps; destinations use `server: "*"`
- All Application manifests in `apps/argocd-apps/` use `targetRevision: main` instead of `HEAD` (fixes `revision HEAD must be resolved` on homelab / child apps)
- `stirling-pdf` — Worker-Pin + höhere Memory/Metaspace-Limits (OOM / Bad Gateway)
- `status` — Longhorn `longhorn-loki-local` (1 Replica) + Worker-Pin
- `grafana` — `grafana-data` PVC neu auf `longhorn-loki-local` 2Gi

### Fixed

- cert-manager — DNS01 nameservers via Helm controller config; CRD/webhook order; `extraObjects` as Helm tpl string
- ApplicationSet / homelab — CMP `:8081` vermeiden (kein Kustomize auf User-Apps; finalizer bei Migration standalone → infra)
- termix-postgres Service YAML document separator
- AppProject `infrastruktur` für Longhorn und infra-Apps

### Migration notes

- **registry**: Before first sync, remove any out-of-band `kube-registry` workload that shares `app: kube-registry` (see `apps/ops/registry/README.md`). Service is no longer LoadBalancer — use `registry.stadthagen.dev` or ClusterDNS. Create DNS for `registry.stadthagen.dev`. Create Authentik Outpost `ak-outpost-registry-ui` or registry-ui ForwardAuth will fail.
- After sync: old Applications `cert-manager`, `newt`, `metrics-server`, `pangolin-publish` are replaced by ApplicationSet-generated apps with the same names
- Requires Argo CD ApplicationSet controller (bundled with argo-cd Helm chart)
- If old `pangolin-publish` Application hangs in Terminating while ApplicationSet recreates it: `kubectl patch application pangolin-publish -n argocd --type merge -p '{"metadata":{"finalizers":null}}'` then refresh ApplicationSet `infra`
- After AppProject move: `argocd app sync infra-applicationset`; delete orphan `infrastruktur-project` if present (`argocd app delete infrastruktur-project --cascade=orphan`)

## [0.7.0] - 2026-08-26

Parallel ownership: `pangolin-publish` owns k3s Newt public resources **and** their Hetzner DNS A records.

### Added

- `pangolin-publish` — PostSync Job upserts Pangolin public resources (`termix-ext`, `idp`) on Newt site `k3s`; toggle via ConfigMap `resources.json`
- **Hetzner DNS** in reconcile — upsert A → `pangolinPublicIp` when `dns: true`; delete A when `enabled: false`
- ConfigMap: `dnsZone`, `pangolinPublicIp`; Secret `pangolin-api` keys `api-key` + `hetzner-token`
- Termix NetworkPolicy: allow ingress from `traefik` + `newt` (+ in-namespace)
- Authentik `idp.stadthagen.dev` target cutover to `authentik-server.authentik.svc:80`

### Changed

- Termix: dual access — internal `termix.stadthagen.dev` (Traefik) unchanged; public via Pangolin
- README: ownership table vs Terraform (no dual-write of the same hostname)

## [0.6.0] - 2026-08-25

### Added

- App-of-Apps under `apps/argocd-apps/` with sync waves; AppProject `infrastruktur` (parent Application `homelab` from Infra_LAB)
- `longhorn` — Longhorn v1.12.1, NFS backup target
- `grafana` — Helm chart; Authentik generic OAuth (local login + SSO); provisioned dashboards (UniFi Poller, Argo CD, Authentik, Home Assistant)
- `prometheus` — scrape jobs for Proxmox exporters, Pangolin, Home Assistant, Unpoller, Authentik, Argo CD metrics; configmap-reload sidecar
- `grafana-loki` — Loki + Grafana datasource wiring
- `alertmanager` — alert routing wired with Prometheus/Grafana
- `newt` — Pangolin tunnel agent
- `unifipoller` — Unpoller Helm + Grafana dashboards
- `termix` — Termix Helm + Postgres HA, Authentik OIDC
- `vaultwarden` — Vaultwarden 1.37.2 with Authentik SSO; daily NFS backup CronJob
- `headlamp` — Headlamp 0.45.0 in `kube-system` with cert-manager/Gatekeeper plugins; login SA + long-lived token Secret
- cert-manager — Hetzner DNS-01 webhook, ClusterIssuer, Certificates for IngressRoute apps
- `web` (Homepage) — image v2.1.2; Argo CD service widget (`HOMEPAGE_VAR_ARGOCD_KEY`)
- Uptime Kuma (`status`) — daily NFS backup CronJob

### Changed

- Grafana: `oauth_auto_login: false` so password and Authentik SSO both work; role mapping via `Grafana Admins` / `Grafana Editors`
- Loki storage: Longhorn PVC / node pinning and related disk-pressure fixes
- Termix: HA chart, OIDC admin group, hostPath/PVC sizing fixes
- AppProject destinations include `kube-system` for cert-manager RBAC

### Notes

- Traefik IngressRoutes use cert-manager Certificates (`*-tls`); Longhorn is the default StorageClass where applicable

## [0.5.0] - 2026-08-23

### Added

- GitOps layout under `apps/` with README documentation
- `cert-manager` — jetstack/cert-manager v1.19.0 (namespace `certmanager`)
- `omni-tools` — iib0011/omni-tools:0.6.0 (`omni-tools.stadthagen.dev`)
- `it-tools` — corentinth/it-tools:2024.10.22-7ca5933 (`it-tools.stadthagen.dev`)
- `pgweb` — sosedoff/pgweb:0.17.0 (`pgweb.stadthagen.dev`)
- `web` — gethomepage/homepage v1.13.2 (`web.stadthagen.dev`, namespace `homepage`)
- `drawio` — jgraph/drawio:28.2.5 (`drawio.stadthagen.dev`)
- `status` — louislam/uptime-kuma:2.0.0-beta.4 (`status.stadthagen.dev`, namespace `uptimekuma`)

### Notes

- Traefik IngressRoutes use TLS secret `stadthagen-tls` (copy from `traefik` ns)
- Uptime Kuma uses hostPath `/var/lib/uptimekuma` (no StorageClass on cluster)
