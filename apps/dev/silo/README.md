# Silo Server

Self-hosted media streaming ([Silo-Server/silo-server](https://github.com/Silo-Server/silo-server)) on nXk3.

| | |
|--|--|
| URL | https://silo.stadthagen.dev |
| Abs compat (Beta) | https://silo-abs.stadthagen.dev |
| Namespace | `silo` |
| Image | omnibus `ghcr.io/silo-server/silo-server:build-3157` (bundled PostgreSQL + Redis) |
| Auth | local admin only (Authentik OIDC later via `provisioning`) |
| PSA | no `NET_ADMIN`; `SILO_NET_TCP_CONGESTION=off` |

Argo ApplicationSet `dev` syncs this directory as plain YAML. The chart is rendered into committed [`helm-manifest.yaml`](helm-manifest.yaml) (same pattern as [`kubeconfig-user`](../../ops/kubeconfig-user)).

Upstream env reference: [`.env.example`](https://github.com/Silo-Server/silo-server/blob/main/.env.example).

## Regenerate manifest

```bash
cd apps/dev/silo
helm lint ./chart -f values.yaml
helm template silo ./chart -f values.yaml -n silo > helm-manifest.yaml
```

Commit `helm-manifest.yaml` after value changes.

## Storage

| Mount | Backend | Path / claim |
|-------|---------|--------------|
| `/config` | Longhorn RWO 20Gi | `silo-config` (DB, Redis data, artwork) |
| `/mnt/media` | NFS RO | `192.168.0.25:/Medien` (host export `/var/nfs/shared/Medien`) → PVC `silo-media` |
| `/tmp/silo-transcode` | emptyDir (20Gi limit) | scratch; not persisted |
| `/tmp/silo-download-artifacts` | emptyDir (5Gi limit) | ephemeral |

## Secrets (Infra_LAB)

Before first Argo sync (and after enabling SMTP):

```sh
openssl rand -base64 48   # back this up separately from DB dumps
secretspec set SILO_SECRET_KEY --profile cluster --provider cluster_age
# AUTHENTIK_EMAIL_PASSWORD already set for Lab mailer → maps to silo-smtp
# from ansible/playbooks/talos (or k3s_cluster):
ansible-playbook site.yaml --tags secrets
```

| Secret | Key | Source |
|--------|-----|--------|
| `silo-app` | `SECRET_KEY` | `SILO_SECRET_KEY` |
| `silo-smtp` | `password` | `AUTHENTIK_EMAIL_PASSWORD` (shared BookStack/Paperless mailer) |

**Losing `SECRET_KEY` makes the database unrecoverable** (encrypted settings cannot be decrypted).

## Lab features

- **Metrics**: `SILO_METRICS_LISTEN=0.0.0.0:9091`, Service port `metrics`, ServiceMonitor (`release: kube-prometheus-stack`). Not on the Gateway.
- **SMTP**: `mail.henrystadthagen.de:465` / `tls` / `auto@henrystadthagen.de` via Secret `silo-smtp`.
- **Audiobookshelf compat (Beta)**: `SILO_AUDIOBOOKSHELF_ENABLED=true`, hostname `silo-abs.stadthagen.dev` → Service `:13378`. This is **not** a replacement for [`audiobookshelf.stadthagen.dev`](../audiobookshelf). After deploy, set the public Abs address in **Admin → Integrations → Compatibility** to `https://silo-abs.stadthagen.dev`.

## Optional provisioning

Set `provisioning.enabled: true` in `values.yaml` to mount a deployment document as `SILO_CONFIG_FILE` (plugins / OIDC). Chart defaults leave it off. See [provision-plugins](https://siloserver.org/docs/provision-plugins).

## Onboarding

1. Open https://silo.stadthagen.dev and create the admin account.
2. Public URL is already `SILO_PUBLIC_URL=https://silo.stadthagen.dev`.
3. Add libraries under `/mnt/media/...` (e.g. `/mnt/media/Filme`).
4. If scans fail with permission errors, adjust `puid`/`pgid` (default `1000`) and re-render.
5. NFS export `/var/nfs/shared/Medien` on `192.168.0.25` must allow all Talos node IPs (`.41`–`.49`).
6. For Abs apps: set Compatibility address to `https://silo-abs.stadthagen.dev` (Silo credentials; profile PIN warning in upstream docs).

## Gateway / DNS

| Listener | Hostname | TLS secret | Backend |
|----------|----------|------------|---------|
| `https-silo` | `silo.stadthagen.dev` | `silo-tls` | `:8080` |
| `https-silo-abs` | `silo-abs.stadthagen.dev` | `silo-abs-tls` | `:13378` |

Listeners live in [`apps/infra/gateway/gateway.yaml`](../../infra/gateway/gateway.yaml). UniFi DNS: Infra_LAB `terraform/unifi` (`silo`, `silo-abs`).

## Smoke checklist (after Argo sync)

1. Pod `silo` Ready; `GET /api/v1/ready` → 200
2. HTTPS https://silo.stadthagen.dev reachable
3. Secret `silo-smtp` present; pod has `SILO_SMTP_*` env (optional invite mail)
4. Metrics: Service port 9091 / Prometheus target via ServiceMonitor
5. Abs: https://silo-abs.stadthagen.dev TLS ok; Admin Compatibility address set
6. PSA: no `NET_ADMIN` / no Restart-Loop

## Out of scope (for now)

- Authentik OIDC plugin (Chart hook via `provisioning` ready)
- Hardware transcoding (VA-API / NVIDIA)
- Jellyfin compatibility hostname
- Meilisearch / remote transcode nodes
- Replacing the Audiobookshelf app
