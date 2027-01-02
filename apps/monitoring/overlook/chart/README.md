# overlook

Lab-Chart für die Homelab-Übersicht auf nXk3 (LAN only).

| | |
|--|--|
| Chart | `0.1.0` |
| App | `0.9.0` |
| OCI | `oci://git.stadthagen.dev/ops/charts/overlook:0.1.0` |

```bash
cd apps/monitoring/overlook
helm template overlook ./chart -f values.yaml -n overlook > helm-manifest.yaml
helm show chart oci://git.stadthagen.dev/ops/charts/overlook --version 0.1.0
```

App-README: [`../README.md`](../README.md). Argo liest `helm-manifest.yaml`.
