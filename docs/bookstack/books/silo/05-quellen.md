---
title: Quellen
book_version: "1.0.0"
---

# Quellen

> **Buch** v1.0.0 · Stand: 2026-12-05

## Repo

- minilab [`apps/dev/silo/`](../../../../apps/dev/silo/) — Chart, `values.yaml`, `helm-manifest.yaml`, README
- Infra_LAB `terraform/authentik/modules/dev/authentik_silo.tf` — OAuth App + Gruppen
- Infra_LAB SecretSpec / Ansible `silo-oidc`, `silo-app`, `silo-smtp`
- Infra_LAB BookStack: [Integrate Silo (native OIDC)](https://github.com/HenryHST/Infra_LAB/blob/main/docs/bookstack/books/authentik/20-silo-native-oidc.md)

## Upstream

- [Silo Server](https://github.com/Silo-Server/silo-server)
- [Provision plugins](https://siloserver.org/docs/provision-plugins)
- [Provisioning schema v1](https://raw.githubusercontent.com/Silo-Server/silo-server/main/contracts/plugins/provisioning/v1/schema.json)
- Plugin [silo-plugin-auth-oidc](https://github.com/Silo-Server/silo-plugin-auth-oidc)

## Verwandte Bücher

- [Audiobookshelf](../audiobookshelf/01-uebersicht.md) — Abs NFS-Trees / OIDC-Vergleich
- minilab [Authentik](../authentik/01-uebersicht.md) — Runtime-Kurzform
