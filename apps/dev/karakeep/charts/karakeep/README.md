# karakeep

Vendored Chart für Karakeep auf nXk3. ADR-0014: `helm template` → committed `helm-manifest.yaml`. Subcharts `common` und `meilisearch` werden nicht einzeln publiziert.

| | |
|--|--|
| Chart | `0.33.1` |
| OCI | `oci://git.stadthagen.dev/dev/charts/karakeep:0.33.1` |

```bash
cd apps/dev/karakeep
helm dependency build ./charts/karakeep
helm template karakeep ./charts/karakeep -f values.yaml --namespace karakeep > helm-manifest.yaml
helm show chart oci://git.stadthagen.dev/dev/charts/karakeep --version 0.33.1
```

Argo liest `helm-manifest.yaml`. Git bleibt Edit-SoT.
