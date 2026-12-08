# Overlook

Homelab overview on `https://overlook.stadthagen.dev` (Argo app `overlook`, sync wave 3). LAN only.

## Deploy

- Image pin: `ghcr.io/bnlqn/overlook:0.8.1` (scratch, uid 65532, read-only root)
- ConfigMap `overlook-config` → `/etc/overlook/overlook.yaml` (image default path)
- `TZ=Europe/Berlin`
- `nodeSelector: worker=true`
- TLS: cert-manager → Secret `overlook-tls`, Gateway listener `https-overlook`
- DNS: A `overlook` → Gateway VIP `192.168.0.215` (same path as `silo`; not Pangolin)

The first config reads Gatus in-cluster (`gatus.status:80`) and links to `https://status.stadthagen.dev`. Gatus OIDC may answer 401 on that API; a read credential is a later Secret, not this app. Further sources stay out until they have one.

## NetworkPolicy

- Ingress: Gateway on :8080
- Egress: namespace `status` :8080 (Gatus pod port) and kube-system DNS

## Verify

```bash
kubectl -n overlook get pods,httproute,certificate
dig +short A overlook.stadthagen.dev
curl -kI https://overlook.stadthagen.dev/
```

After ConfigMap changes: `kubectl -n overlook rollout restart deploy/overlook` (subPath mount).

Upstream: [bnlqn/overlook](https://github.com/bnlqn/overlook).
