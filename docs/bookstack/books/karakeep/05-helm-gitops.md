# Helm und GitOps

Karakeep folgt ADR-0014: vendored Chart `charts/karakeep` `0.33.1`, committed `helm-manifest.yaml`.

```bash
cd apps/dev/karakeep
helm dependency build ./charts/karakeep
helm template karakeep ./charts/karakeep -f values.yaml --namespace karakeep > helm-manifest.yaml
```

OCI-Katalog (Argo liest das Chart nicht):

```bash
helm show chart oci://git.stadthagen.dev/dev/charts/karakeep --version 0.33.1
```

Git bleibt Edit-SoT.
