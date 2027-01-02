# helm-charts

Forgejo-Repo `ops/helm-charts`: publiziert vendored Lab-Charts und spiegelt gepinnte Upstream-Charts als OCI nach `git.stadthagen.dev`.

Argo-Quellen bleiben unverändert: User-Apps lesen committed `helm-manifest.yaml`, Infra/Monitoring die bisherigen `helmRepo`-Pins. Die Registry ist Katalog und Spiegel.

| Prefix | Inhalt |
|--------|--------|
| `oci://git.stadthagen.dev/dev/charts/<name>:<chartVersion>` | minilab + minilab_b User-Charts |
| `oci://git.stadthagen.dev/ops/charts/<name>:<chartVersion>` | Ops/Monitoring Lab-Charts |
| `oci://git.stadthagen.dev/ops/charts-mirror/<name>:<helmVersion>` | Upstream-Spiegel |

Workflow: `.forgejo/workflows/publish.yml` (LAN-Runner `docker`). LAN-Skript: Infra_LAB `scripts/forgejo-push-helm-charts.sh`. Clone von privatem `HenryHST/minilab_b` braucht Secret `MINILAB_B_GIT_TOKEN` (`contents:read`).

```bash
helm show chart oci://git.stadthagen.dev/dev/charts/paperless --version 0.1.0
```

Subcharts (`common`, `postgresql`, `meilisearch`, `authentik-remote-cluster`) werden nicht einzeln publiziert.

S3-Backup: CronJob `helm-charts-backup` in minilab `apps/dev/forgejo` → RustFS `s3://helm-charts-backups/` (Versionierung, 20 GiB, 14 Archive, Upload höchstens alle 48 Stunden).
