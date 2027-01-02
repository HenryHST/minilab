# kubeconfig-user

Lab-Chart: ServiceAccount mit cluster-admin plus Job, der ein downloadbares kubeconfig-Secret schreibt.

| | |
|--|--|
| Chart | `0.1.0` |
| OCI | `oci://git.stadthagen.dev/ops/charts/kubeconfig-user:0.1.0` |

```bash
cd apps/ops/kubeconfig-user
helm template kubeconfig-user ./chart -f values.yaml --namespace kubeconfig-user > helm-manifest.yaml
helm show chart oci://git.stadthagen.dev/ops/charts/kubeconfig-user --version 0.1.0
```

App-README: [`../README.md`](../README.md). Argo liest `helm-manifest.yaml`.
