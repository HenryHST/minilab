---
title: Helm und GitOps
book_version: "1.14.0"
chapter: helm-gitops
chapter_version: "1.0.0"
updated: "2027-01-02"
---

# Helm und GitOps

> **Buch** v1.14.0 · **Kapitel** v1.0.0 · Stand: 2027-01-02

Paperless folgt [ADR-0014](../../../../adr/0014-helm-strategie.md): User-Apps rendern Charts lokal und committen `helm-manifest.yaml`. Argo synct ein Plain Directory, kein Live-`helmRepo`.

## Layout

```
apps/dev/paperless/
  charts/paperless/     # Lab-Chart 0.1.0
  values.yaml           # Site-Values nXk3 (Image-Tag)
  helm-manifest.yaml    # gerendert, committed
  cnpg-*.yaml           # Postgres
  media-pvc.yaml
  consume-nfs.yaml
  httproute.yaml
  certificate.yaml
  networkpolicy.yaml
  backup-cronjob.yaml
  restore-bootstrap.yaml
  inbox-tag-job.yaml
  mail-inbox-job.yaml
  gotenberg-tika-smoke.yaml
  podmonitor.yaml
```

ApplicationSet `dev`: Application `paperless`, Namespace `paperless`, Wave 3.

## Regenerieren

Nach Änderungen an Chart oder Site-Values:

```bash
cd apps/dev/paperless
helm template paperless ./charts/paperless \
  -f values.yaml --namespace paperless --skip-tests > helm-manifest.yaml
```

`--skip-tests` lässt Test-Hooks aus dem Manifest.

## Chart vs. Extra-YAML

Das Chart rendert Web, Worker+HPA, Gotenberg und Tika. CNPG, PVCs, HTTPRoute, NetworkPolicy, Backup, Restore, PostSync und Smoke bleiben Plain YAML.

Image-Pin für Web und Worker steht nur in `values.yaml` (`image.tag`). Der tägliche Forgejo-Workflow `update.yml` auf `dev/paperless-erechnung` hebt bei neuer Paperless- oder Plugin-Version den Tag an und rendert `helm-manifest.yaml` neu.

## OCI

Das Chart liegt zusätzlich als OCI-Paket:

```bash
helm show chart oci://git.stadthagen.dev/dev/charts/paperless --version 0.1.0
```

Git bleibt Edit-SoT. Die Registry ist das publizierte Artefakt. Argo liest weiter `helm-manifest.yaml`.

Weiter: [Deploy & Verify](02-deploy-verify.md) · [Quellen](03-quellen.md).
