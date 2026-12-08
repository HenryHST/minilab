# Overlook

Homelab overview on `https://overlook.stadthagen.dev` (Argo app `overlook`, sync wave 3). LAN only.

BookStack: [`docs/bookstack/books/overlook/`](../../../docs/bookstack/books/overlook/).

## Deploy

- Image pin: `ghcr.io/bnlqn/overlook:0.8.1` (scratch, uid 65532, read-only root)
- ConfigMap `overlook-config` → `/etc/overlook/overlook.yaml` (image default path)
- `TZ=Europe/Berlin`
- `nodeSelector: worker=true`
- TLS: cert-manager → Secret `overlook-tls`, Gateway listener `https-overlook`
- DNS: A `overlook` → Gateway VIP `192.168.0.215` (same path as `silo`; not Pangolin)

The config reads Prometheus and Alertmanager in-cluster and links to `https://prometheus.stadthagen.dev`. Gatus is not a source while its pod has no ready endpoints. Further sources stay out until they have a Secret.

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
