# Overlook

Homelab overview on `https://overlook.stadthagen.dev` (Argo app `overlook`, sync wave 3). LAN only.

BookStack: [`docs/bookstack/books/overlook/`](../../../docs/bookstack/books/overlook/).

Argo ApplicationSet `monitoring` syncs this directory as plain YAML. The chart is rendered into committed [`helm-manifest.yaml`](helm-manifest.yaml) (same pattern as Silo and kubeconfig-user). `chart/` is not applied (`directory.recurse` is off).

## Regenerate manifest

```bash
cd apps/monitoring/overlook
helm lint ./chart -f values.yaml
helm template overlook ./chart -f values.yaml -n overlook > helm-manifest.yaml
```

Commit `helm-manifest.yaml` after value changes. Page config (sources, apps, tools, `mcp`) lives in [`values.yaml`](values.yaml) under `config`.

## Deploy

- Image pin: `ghcr.io/bnlqn/overlook:0.8.1` (scratch, uid 65532, read-only root)
- ConfigMap `overlook-config` → `/etc/overlook/overlook.yaml` (image default path)
- `TZ=Europe/Berlin`
- `nodeSelector: worker=true`
- TLS: cert-manager → Secret `overlook-tls`, Gateway listener `https-overlook`
- DNS: A `overlook` → Gateway VIP `192.168.0.215` (same path as `silo`; not Pangolin)

The config reads Prometheus and Alertmanager in-cluster and links to `https://prometheus.stadthagen.dev`. Gatus is not a source while its pod has no ready endpoints. Further sources stay out until they have a Secret. A set `${VAR}` without that Secret stops Overlook at start.

`mcp: true` answers the Model Context Protocol at `https://overlook.stadthagen.dev/mcp` on the page's own port. The tools only read the snapshot (`problems`, `area`, `today`, `this_week`, `chores`, `apps_and_tools`). There is no login, same as the page, so this host stays on the LAN and off Pangolin and Authentik.

## NetworkPolicy

- Ingress: Gateway on :8080
- Egress: namespace `monitoring` :9090 and :9093, namespace `status` :8080 (Gatus pod port, unused until that source returns), and kube-system DNS

## Verify

```bash
kubectl -n overlook get pods,httproute,certificate
dig +short A overlook.stadthagen.dev
curl -kI https://overlook.stadthagen.dev/
```

After ConfigMap changes: `kubectl -n overlook rollout restart deploy/overlook` (subPath mount).

Upstream: [bnlqn/overlook](https://github.com/bnlqn/overlook).
