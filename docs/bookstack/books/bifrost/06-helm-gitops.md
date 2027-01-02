---
title: Helm und GitOps
book_version: "1.6.0"
chapter: helm-gitops
chapter_version: "1.0.0"
updated: "2027-01-02"
---

# Helm und GitOps

> **Buch** v1.6.0 · **Kapitel** v1.0.0 · Stand: 2027-01-02

Bifrost folgt ADR-0014: vendored Chart `charts/bifrost` `2.1.53`, committed `helm-manifest.yaml`.

```bash
cd apps/ki/bifrost
helm template bifrost ./charts/bifrost -f values.yaml --namespace bifrost --skip-tests > helm-manifest.yaml
```

OCI-Katalog (Argo liest das Chart nicht):

```bash
helm show chart oci://git.stadthagen.dev/dev/charts/bifrost --version 2.1.53
```

Git bleibt Edit-SoT.
