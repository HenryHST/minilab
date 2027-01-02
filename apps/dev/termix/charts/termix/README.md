# termix

Lab-Chart für Termix auf nXk3. ADR-0014: `helm template` → committed `helm-manifest.yaml`.

| | |
|--|--|
| Chart | `0.1.0` |
| App | Termix `26.12.1` |
| OCI | `oci://git.stadthagen.dev/dev/charts/termix:0.1.0` |

```bash
cd apps/dev/termix
helm template termix ./charts/termix -f values.yaml --namespace termix --skip-tests > helm-manifest.yaml
helm show chart oci://git.stadthagen.dev/dev/charts/termix --version 0.1.0
```

Argo liest `helm-manifest.yaml`, nicht das OCI-Chart. Git bleibt Edit-SoT.
