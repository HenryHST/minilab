# Architecture Decision Records (ADRs)

Kurzprotokolle der Architekturentscheidungen für **minilab** (GitOps auf dem nXk3-Cluster).

Format angelehnt an [Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions) / [MADR](https://adr.github.io/madr/). Sprache: Deutsch, wie die übrigen Homelab-Docs.

## Index

| ADR | Titel | Status |
|-----|--------|--------|
| [0001](0001-record-architecture-decisions.md) | Architekturentscheidungen als ADRs festhalten | Accepted |
| [0002](0002-gitops-argocd-app-of-apps.md) | GitOps mit Argo CD App-of-Apps | Accepted |
| [0003](0003-plain-directory-kein-kustomize.md) | Plain Directory statt Kustomize (kein CMP) | Accepted |
| [0004](0004-applicationset-infra.md) | ApplicationSet für Infrastruktur-Apps | Superseded by 0022 |
| [0005](0005-target-revision-main.md) | `targetRevision: main` statt `HEAD` | Accepted |
| [0006](0006-appproject-infrastruktur.md) | AppProject `infrastruktur` für Plattform-Apps | Superseded by 0022 |
| [0007](0007-sync-waves.md) | Sync Waves für Bootstrap-Reihenfolge | Accepted |
| [0008](0008-cert-manager-hetzner-dns01.md) | TLS via cert-manager und Hetzner DNS-01 | Accepted |
| [0009](0009-longhorn-nfs-backups.md) | Longhorn als Default-Storage und NFS-Backups | Accepted (BackupTarget superseded by 0036) |
| [0036](0036-longhorn-rustfs-backup-pi7cl.md) | Longhorn BackupTarget → RustFS auf pi7cl | Accepted |
| [0037](0037-defer-pod-client-certs-csi.md) | Pod-Client-Zertifikate (CSI / Step-CA) zurückstellen | Accepted |
| [0010](0010-authentik-idp.md) | Authentik als zentrales IdP | Accepted |
| [0011](0011-pangolin-public-exposure.md) | Selektive Public Exposure über Pangolin | Accepted |
| [0012](0012-uptime-kuma-sqlite-local-pv.md) | Uptime Kuma: SQLite und Local PV | Superseded by 0034 |
| [0013](0013-baseline-alerting.md) | Baseline Alerting (Prometheus + Loki) | Accepted |
| [0014](0014-helm-strategie.md) | Helm: Native Argo-Helm vs. committed `helm-manifest.yaml` | Accepted |
| [0015](0015-backup-restore-cronjobs.md) | App-Backups per CronJob auf NFS | Accepted |
| [0016](0016-bookstack-wissensdatenbank.md) | BookStack als zentrale Wissensdatenbank | Accepted |
| [0017](0017-bookstack-theme-modules.md) | BookStack Theme Modules statt Plugins | Accepted |
| [0018](0018-searxng.md) | SearXNG als LAN-Metasearch | Accepted |
| [0019](0019-kromgo.md) | Kromgo als LAN-Badge-Proxy | Accepted |
| [0020](0020-k8tz.md) | k8tz für Cluster-Timezone Europe/Berlin | Accepted |
| [0021](0021-bytestash.md) | ByteStash mit Authentik-OIDC | Accepted |
| [0022](0022-apps-bucket-applicationsets.md) | Fünf ApplicationSets nach App-Buckets | Accepted |
| [0023](0023-karakeep.md) | Karakeep mit Authentik-OIDC und Pangolin-Ext | Accepted |
| [0024](0024-error-pages.md) | Error-Pages (Maintenance; CEC after 0038) | Accepted |
| [0038](0038-cilium-gateway-api.md) | Cilium Gateway API edge (replaces Traefik) | Accepted |
| [0025](0025-nfd.md) | Node Feature Discovery (NFD) | Accepted |
| [0026](0026-paperless-ngx.md) | Paperless-ngx mit Redis in infra | Accepted |
| [0027](0027-audiobookshelf.md) | Audiobookshelf (LAN, NFS, Authentik OIDC) | Accepted |
| [0028](0028-n8n.md) | n8n (Community, ForwardAuth) | Superseded (removed) |
| [0029](0029-mosquitto.md) | Mosquitto (LDAP, LAN LoadBalancer) | Accepted |
| [0030](0030-cloudnative-pg.md) | CloudNativePG operator | Accepted |
| [0031](0031-trivy-operator.md) | Trivy Operator (Helm, Vulnerability/Config Audit) | Accepted |
| [0032](0032-kyverno-admission-audit.md) | Kyverno Admission (Audit ClusterPolicies) | Accepted |
| [0033](0033-authentik-cnpg.md) | Authentik Postgres auf CloudNativePG | Accepted |
| [0034](0034-gatus-cnpg.md) | Gatus statt Uptime Kuma, Postgres auf CloudNativePG | Accepted |
| [0035](0035-paperless-cnpg.md) | Paperless-ngx Postgres auf CloudNativePG | Accepted |
| [0039](0039-krr-report-only.md) | KRR — report-only, kein Auto-Apply | Accepted |
| [0040](0040-prometheus-operator-perun.md) | Prometheus Operator — Perun-Gates (Lab) | Accepted |
| [0041](0041-podcraft-unifi-sms-bff.md) | Podcraft BFF für UniFi-SMS neben unifi-sms Bridge | Accepted |
| [0042](0042-paperless-rustfs-backup.md) | Paperless-ZIP alle zwei Tage nach RustFS | Accepted |
| [0043](0043-bifrost.md) | Bifrost LLM-Gateway (LAN + Pangolin, Virtual Keys) | Accepted |
| [0044](0044-applicationset-ki.md) | ApplicationSet `ki` für Bifrost und MCP-Server | Accepted |
| [0045](0045-bifrost-skill-marketplace.md) | Bifrost Skill-Marketplace auf LAN | Accepted |
| [0046](0046-homepage-multiarch.md) | Homepage auf amd64- und Pi-Workern | Accepted |

## Neues ADR anlegen

1. Nächste freie Nummer `NNNN` wählen.
2. Datei `docs/adr/NNNN-kurz-titel.md` nach Vorlage unten anlegen.
3. Eintrag in dieser Index-Tabelle ergänzen.
4. Bei Bedarf Kurzverweis im Root-[README](../../README.md).

### Vorlage

```markdown
# ADR-NNNN: Titel

- **Status:** Proposed | Accepted | Deprecated | Superseded by ADR-XXXX
- **Datum:** YYYY-MM-DD
- **Kontext:** (optional Pfade / Apps)

## Kontext

Was ist das Problem? Welche Kräfte wirken?

## Entscheidung

Was wurde beschlossen?

## Konsequenzen

Positive und negative Folgen, Follow-ups.
```
