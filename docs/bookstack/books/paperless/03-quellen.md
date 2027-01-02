---
title: Quellen
book_version: "1.14.0"
---

# Quellen

> **Buch** v1.14.0 · Stand: 2027-01-02

- App-README: [`apps/dev/paperless/README.md`](../../../../apps/dev/paperless/README.md)
- Helm-Chart: [`apps/dev/paperless/charts/paperless/`](../../../../apps/dev/paperless/charts/paperless/) · OCI `oci://git.stadthagen.dev/dev/charts/paperless`
- Helm & GitOps: [09-helm-gitops](09-helm-gitops.md)
- Valkey (shared): [`apps/infra/redis/README.md`](../../../../apps/infra/redis/README.md)
- Incident Redis→Valkey: [08-incident-2026-10-26-redis-valkey](08-incident-2026-10-26-redis-valkey.md) · Archify `docs/diagrams/archify/redis-valkey-cutover-*`
- ADR-0015: [`docs/adr/0015-backup-restore-cronjobs.md`](../../../adr/0015-backup-restore-cronjobs.md) (Paperless 05:00 UTC Exporter)
- ADR-0026: [`docs/adr/0026-paperless-ngx.md`](../../../adr/0026-paperless-ngx.md)
- ADR-0035: [`docs/adr/0035-paperless-cnpg.md`](../../../adr/0035-paperless-cnpg.md)
- Infra_LAB prereq hostPaths: Role `henryhst.k3s.prereq` → `tasks/app_hostpaths.yaml`
- Archify OIDC-Gruppen: [`docs/diagrams/archify/paperless-oidc-groups.html`](../../../diagrams/archify/paperless-oidc-groups.html)
- Archify Provisionierung: [`docs/diagrams/archify/paperless-groups-provision.html`](../../../diagrams/archify/paperless-groups-provision.html)
- Archify Backup / Restore: [`paperless-backup.html`](../../../diagrams/archify/paperless-backup.html) · [`paperless-restore-workflow.html`](../../../diagrams/archify/paperless-restore-workflow.html)
- Infra_LAB Authentik: `terraform/authentik/modules/dev/authentik_paperless.tf`, `access_control_users.tf`
- Upstream: [paperless-ngx](https://docs.paperless-ngx.com/) · [Exporter](https://docs.paperless-ngx.com/administration/#exporter) · [Importer](https://docs.paperless-ngx.com/administration/#importer) · Config [`PAPERLESS_SOCIAL_ACCOUNT_SYNC_GROUPS`](https://docs.paperless-ngx.com/configuration/#PAPERLESS_SOCIAL_ACCOUNT_SYNC_GROUPS) · [`PAPERLESS_FILENAME_FORMAT`](https://docs.paperless-ngx.com/configuration/#PAPERLESS_FILENAME_FORMAT) · [`PAPERLESS_OCR_DESKEW`](https://docs.paperless-ngx.com/configuration/#PAPERLESS_OCR_DESKEW) · Management [`document_renamer`](https://docs.paperless-ngx.com/administration/#renamer) · [Workflows](https://docs.paperless-ngx.com/usage/#workflows)
- Helper-Image: [`apps/ops/k8s-toolbox/`](../../../../apps/ops/k8s-toolbox/) · Tag **1.0.2** / **1.0.2-slim** (Forgejo SoT)
- Backup & Restore: [Backup & Restore](07-backup-restore.md)
- CVE-Hygiene: [Trivy & CVE-Hygiene](06-trivy-cve-hygiene.md)
- Issue: [HenryHST/minilab#64](https://github.com/HenryHST/minilab/issues/64)
