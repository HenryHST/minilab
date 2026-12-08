---
title: Übersicht
book_version: "1.5.0"
updated: "2026-12-04"
---

# Übersicht

Authentik ist das zentrale IdP auf nXk3. Öffentlicher Einstieg ist `https://idp.stadthagen.dev` über Pangolin. Apps melden sich per OIDC an oder lassen Traefik per ForwardAuth prüfen.

![Authentik Architektur](https://raw.githubusercontent.com/HenryHST/minilab/main/docs/diagrams/archify/exports/authentik-architektur.png)

Explorer: [authentik-architektur.html](https://github.com/HenryHST/minilab/blob/main/docs/diagrams/archify/authentik-architektur.html)

Die feste Viewer-Oberfläche bleibt Englisch. Der Diagramminhalt ist Deutsch.

```mermaid
flowchart LR
  Browser --> Pangolin
  Pangolin --> IdP[Authentik]
  OpenTofu --> IdP
  IdP -->|OIDC| Termix
  IdP -->|ForwardAuth| RegistryUi[registry-ui]
  Brand[Brand-Medien] --> IdP
```

| | |
|--|--|
| Argo App | `authentik` (ApplicationSet `ops`, Wave 2) |
| Namespace | `authentik` |
| Host | `idp.stadthagen.dev` |
| Chart | authentik **2026.11.0**, gerendert nach `helm-manifest.yaml` |
| Server / Worker | `ghcr.io/goauthentik/server:2026.11.0-distroless` |
| Outposts | `proxy` und `ldap` auf **2026.11.0**, ohne `-distroless` |
| GeoIP | DB-IP Lite im Image. MaxMind-Sidecar aus |
| Valkey | STS `authentik-redis` (`valkey/valkey:9.1.2-alpine`, Redis-Protokoll) |
| Brand | Stadthagen Home |
| Konfiguration | OpenTofu in Infra_LAB `terraform/authentik` |
| Öffentlichkeit | `pangolin-publish`, Ressource `idp` |

ADR: [0010-authentik-idp](../../../adr/0010-authentik-idp.md). Nächste App: Kapitel **Onboarding**. Erscheinungsbild: Kapitel **Brand**. Applications und Gruppen: Kapitel **OpenTofu**. Internet über Pangolin: Kapitel **Externe Ressourcen mit Pangolin**. Cutover Redis→Valkey (RDB v15): Kapitel **Incident 2026-10-26 Redis→Valkey**.
