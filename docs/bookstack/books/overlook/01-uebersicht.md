---
title: Übersicht
book_version: "1.1.0"
---

# Übersicht

> **Buch** v1.1.0 · Stand: 2026-12-09

[Overlook](https://github.com/bnlqn/overlook) ist die LAN-Übersicht des Labs unter https://overlook.stadthagen.dev. Die Seite liest Prometheus, Alertmanager und Gatus im Cluster, Today und Aufgaben aus Proxmox, Home Assistant, Forgejo, Paperless und Audiobookshelf, und zeigt feste Links auf die übrigen Werkzeuge. GitOps: Argo Application `overlook` (ApplicationSet `monitoring`, Wave 3), Namespace `overlook`, Manifeste unter [`apps/monitoring/overlook/`](../../../../apps/monitoring/overlook/).

```mermaid
flowchart LR
  User[LAN] --> GW[Gateway_https_overlook]
  GW --> Svc[Service_8080]
  Svc --> Pod[overlook_0.8.1]
  CM[ConfigMap_overlook_config] --> Pod
  Sec[Secret_overlook_sources] --> Pod
  Pod --> Prom[Prometheus_9090]
  Pod --> AM[Alertmanager_9093]
  Pod --> Gatus[Gatus_80]
  Pod --> Pve[Proxmox_8006]
  Pod --> HA[Home_Assistant_8123]
  Pod --> Fg[Forgejo_3000]
  Pod --> Pl[Paperless_8000]
  Pod --> Abs[Audiobookshelf_80]
```

| | |
|--|--|
| URL | https://overlook.stadthagen.dev |
| Argo App | `overlook` (Project `monitoring`, Wave 3) |
| Pfad | `apps/monitoring/overlook/` |
| Namespace | `overlook` |
| Image | `ghcr.io/bnlqn/overlook:0.8.1` |
| Laufzeit | read-only Root, uid/gid 65532, `TZ=Europe/Berlin`, `nodeSelector worker=true` |
| Config | ConfigMap `overlook-config` → `/etc/overlook/overlook.yaml` (subPath) |
| TLS | cert-manager → Secret `overlook-tls`, Listener `https-overlook` |
| DNS | A `overlook` → Gateway-VIP `192.168.0.215` |
| Auth | keines (nur LAN, kein SSO) |
| Datenquellen | Prometheus, Alertmanager, Gatus, Proxmox, Home Assistant, Forgejo, Paperless, Audiobookshelf |

Ops-Kurzform: [`apps/monitoring/overlook/README.md`](../../../../apps/monitoring/overlook/README.md).

## Was das Buch abdeckt

| Kapitel | Inhalt |
|---------|--------|
| [Deploy & Verify](02-deploy-verify.md) | Argo, Gateway, DNS, NetworkPolicy, Checks |
| [Config](03-config.md) | Quellen, Check-Punkte, Secret, Restart nach ConfigMap |
| [Quellen](04-quellen.md) | Manifeste, Upstream, verwandte Bücher |

## Abgrenzung

- **Nur LAN.** Kein Pangolin-Publish, kein `-ext`-Host.
- **Kein SSO.** Kein Authentik-OIDC und kein ForwardAuth.
- **Tokens nur im Secret.** Die ConfigMap enthält `${VAR}`. Die Werte stehen in Secret `overlook-sources`, befüllt aus SecretSpec.
- **Watchdog bleibt.** Der Alert ist dauernd firing. Diese Ansicht ändert daran nichts.
- **Kein Ersatz für Grafana oder Gatus.** Overlook gruppiert bestehende Bereiche und verlinkt die UIs. Badges bleiben bei [Kromgo](../kromgo/01-uebersicht.md), Health-Checks bei [Gatus](../gatus/01-uebersicht.md).
