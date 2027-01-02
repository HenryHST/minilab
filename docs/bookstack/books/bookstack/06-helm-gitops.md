---
title: Helm und GitOps
book_version: "1.5.0"
chapter: helm-gitops
chapter_version: "1.0.0"
updated: "2027-01-02"
---

# Helm und GitOps

> **Buch** v1.5.0 · **Kapitel** v1.0.0 · Stand: 2027-01-02

BookStack folgt ADR-0014: vendored Chart, `helm template` → committed `helm-manifest.yaml`. Argo synct das Verzeichnis als Plain YAML.

```bash
cd apps/dev/bookstack
helm template bookstack ./charts/bookstack -f values.yaml --namespace bookstack > helm-manifest.yaml
```

OCI-Katalog (Argo liest das Chart nicht):

```bash
helm show chart oci://git.stadthagen.dev/dev/charts/bookstack --version 0.20.0
```

Git bleibt Edit-SoT. Extra-YAML (MariaDB, HTTPRoute, PostSync) bleibt neben dem Manifest.
