---
title: Helm und GitOps
book_version: "1.3.0"
chapter: helm-gitops
chapter_version: "1.0.0"
updated: "2027-01-02"
---

# Helm und GitOps

> **Buch** v1.3.0 · **Kapitel** v1.0.0 · Stand: 2027-01-02

Termix folgt ADR-0014: Lab-Chart `charts/termix` `0.1.0`, committed `helm-manifest.yaml`.

```bash
cd apps/dev/termix
helm template termix ./charts/termix -f values.yaml --namespace termix --skip-tests > helm-manifest.yaml
```

OCI-Katalog (Argo liest das Chart nicht):

```bash
helm show chart oci://git.stadthagen.dev/dev/charts/termix --version 0.1.0
```

Git bleibt Edit-SoT. Chart-README: `apps/dev/termix/charts/termix/README.md`.
