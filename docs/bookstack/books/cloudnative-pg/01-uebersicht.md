---
title: Übersicht
book_version: "1.7.0"
---

# Übersicht

CloudNativePG betreibt PostgreSQL auf nXk3. Der Operator steht einmalig in `cnpg-system`. Jede Datenbank ist ein `Cluster` im Namespace der App. Der erste Cluster ist Termix (`termix-rw`).

Ab v1.7.0: Chart **0.30.0** / Operator **1.31.0** (`helmVersion` in `applicationset-infra.yaml`). Der Sprung rollt jeden Cluster einmal neu. `authentik-pg`, `paperless-pg` und `termix` haben eine Instanz und fallen kurz aus; `gatus` hat zwei. `CONNECT` von `PUBLIC` gilt nur für Datenbanken, die der Operator nach dem Upgrade anlegt. Bestehende Cluster behalten ihre Rechte. Postgres-Images und `plugin-barman-cloud` bleiben.

![CloudNativePG Architektur](https://raw.githubusercontent.com/HenryHST/minilab/main/docs/diagrams/archify/exports/cnpg-architektur.png)

Explorer: [cnpg-architektur.html](https://github.com/HenryHST/minilab/blob/main/docs/diagrams/archify/cnpg-architektur.html)

```mermaid
flowchart LR
  Argo --> Operator
  API[API-Server] -->|Webhook :9443| Operator
  Prom[Prometheus] -->|PodMonitor :8080| Operator
  Operator -->|Status :8000| Cluster
  Longhorn --> Cluster
  Cluster -->|Snapshot 6h| Longhorn
  Cluster -->|5432 TLS| App
```

| | |
|--|--|
| Argo App | `cloudnative-pg` (ApplicationSet `infra`, Wave 1) |
| Namespace | `cnpg-system` nur für den Operator |
| Chart | `cloudnative-pg` **0.30.0** (Operator **1.31.0**) — Pin: `applicationset-infra.yaml` → `helmVersion` |
| ServiceAccount | `postgres-cloud-sa` |
| Erster Cluster | `termix` im Namespace `termix` |

ADR: [0030-cloudnative-pg](../../../adr/0030-cloudnative-pg.md). Nächste Datenbank: Kapitel **Onboarding**. Cutover einer bestehenden DB: Buch **Termix**, Kapitel **Migration**. Lab-Härtung aus Perun: Kapitel **Production Failure Patterns**.
