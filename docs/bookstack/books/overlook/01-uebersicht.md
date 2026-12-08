---
title: Übersicht
book_version: "1.0.0"
---

# Übersicht

> **Buch** v1.0.0 · Stand: 2026-12-08

[Overlook](https://github.com/bnlqn/overlook) ist die LAN-Übersicht des Labs unter https://overlook.stadthagen.dev. Die Seite liest Prometheus und Alertmanager im Cluster und zeigt feste Links auf die übrigen Werkzeuge. GitOps: Argo Application `overlook` (ApplicationSet `monitoring`, Wave 3), Namespace `overlook`, Manifeste unter [`apps/monitoring/overlook/`](../../../../apps/monitoring/overlook/).

```mermaid
flowchart LR
  User[LAN] --> GW[Gateway_https_overlook]
  GW --> Svc[Service_8080]
  Svc --> Pod[overlook_0.8.1]
  CM[ConfigMap_overlook_config] --> Pod
  Pod --> Prom[Prometheus_9090]
  Pod --> AM[Alertmanager_9093]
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
| Datenquellen | Prometheus `:9090`, Alertmanager `:9093` |

Ops-Kurzform: [`apps/monitoring/overlook/README.md`](../../../../apps/monitoring/overlook/README.md).

## Was das Buch abdeckt

| Kapitel | Inhalt |
|---------|--------|
| [Deploy & Verify](02-deploy-verify.md) | Argo, Gateway, DNS, NetworkPolicy, Checks |
| [Config](03-config.md) | Prometheus-Bereiche, Tool-Links, Restart nach ConfigMap |
| [Quellen](04-quellen.md) | Manifeste, Upstream, verwandte Bücher |

## Abgrenzung

- **Nur LAN.** Kein Pangolin-Publish, kein `-ext`-Host.
- **Kein SSO.** Kein Authentik-OIDC und kein ForwardAuth.
- **Keine Secrets.** Die ConfigMap enthält nur Cluster-URLs und öffentliche Links.
- **Gatus ist keine Quelle.** Egress nach Namespace `status` Port 8080 ist reserviert; in `overlook.yaml` steht kein Gatus-Eintrag, solange der Pod keine fertigen Endpoints hat.
- **Kein Ersatz für Grafana oder Gatus.** Overlook gruppiert bestehende Prometheus-Bereiche und verlinkt die UIs. Badges bleiben bei [Kromgo](../kromgo/01-uebersicht.md), Health-Checks bei [Gatus](../gatus/01-uebersicht.md).
