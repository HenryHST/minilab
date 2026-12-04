---
title: Übersicht
book_version: "1.0.0"
---

# Übersicht

> **Buch** v1.0.0 · Stand: 2026-12-05

Silo Server ([Silo-Server/silo-server](https://github.com/Silo-Server/silo-server)) streamt Medien auf nXk3 (Talos). Authentik-OIDC über das Plugin `silo.auth.oidc`, Abs-Client-Compat unter eigener Hostname.

```mermaid
flowchart LR
  User[LAN_User] --> GW[Cilium_Gateway]
  GW -->|"silo.stadthagen.dev :8080"| Pod[Silo]
  GW -->|"silo-abs.stadthagen.dev :13378"| Pod
  Pod -->|"OIDC"| IdP[Authentik_silo]
  NFSAbs[NFS_Abs_trees] --> Pod
  NFSMedien[NFS_Medien] --> Pod
```

| | |
|--|--|
| URL | https://silo.stadthagen.dev |
| Abs compat (Beta) | https://silo-abs.stadthagen.dev |
| Namespace | `silo` |
| Image | omnibus `ghcr.io/silo-server/silo-server` (bundled PostgreSQL + Redis) |
| Auth | local Owner (Break-Glass) + Authentik OIDC |
| Argo | ApplicationSet `dev` → plain YAML `helm-manifest.yaml` |
| Chart | `apps/dev/silo/chart` → committed Manifest |

Abs-compat ersetzt **nicht** [`audiobookshelf.stadthagen.dev`](../audiobookshelf/01-uebersicht.md); Abs-*Clients* können Silo ansprechen. SoT-Betrieb: [`apps/dev/silo/README.md`](../../../../apps/dev/silo/README.md).
