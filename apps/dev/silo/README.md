# Silo Server

Self-hosted media streaming ([Silo-Server/silo-server](https://github.com/Silo-Server/silo-server)) on nXk3.

- URL: https://silo.stadthagen.dev
- Image: omnibus (`ghcr.io/silo-server/silo-server`) — bundled PostgreSQL + Redis
- Auth: local admin only (Authentik OIDC later)
- PSA: no `NET_ADMIN` (baseline); `SILO_NET_TCP_CONGESTION=off` instead of Compose BBR

## Storage

| Mount | Backend | Path / claim |
|-------|---------|--------------|
| `/config` | Longhorn RWO 20Gi | `silo-config` (DB, Redis data, artwork) |
| `/mnt/media` | NFS RO | `192.168.0.25:/Medien` (host export `/var/nfs/shared/Medien`) → PVC `silo-media` |
| `/tmp/silo-transcode` | emptyDir (20Gi limit) | scratch; not persisted |
| `/tmp/silo-download-artifacts` | emptyDir (5Gi limit) | ephemeral |

## Secrets (Infra_LAB)

Before first Argo sync:

```sh
openssl rand -base64 48   # back this up separately from DB dumps
secretspec set SILO_SECRET_KEY --profile cluster --provider cluster_age
# from ansible/playbooks/k3s_cluster:
ansible-playbook site.yaml --tags secrets
```

Creates Secret `silo-app` / key `SECRET_KEY` in namespace `silo`.  
**Losing `SECRET_KEY` makes the database unrecoverable** (encrypted settings cannot be decrypted).

## Onboarding

1. Open https://silo.stadthagen.dev and create the admin account.
2. Set public URL if needed (already `SILO_PUBLIC_URL=https://silo.stadthagen.dev`).
3. Add libraries with container paths under `/mnt/media/...` (e.g. `/mnt/media/Filme`).
4. If scans fail with permission errors, adjust `PUID`/`PGID` (default `1000`) so the process can read the NFS share.
5. NFS export `/var/nfs/shared/Medien` on `192.168.0.25` must allow all Talos node IPs (`.41`–`.49`). Missing clients (e.g. `.44` talos-w01) cause `FailedMount`.

## Gateway / DNS

- Gateway listener: `https-silo` → Certificate `silo-tls`
- UniFi DNS: `silo.stadthagen.dev` → Gateway LB (Infra_LAB `terraform/unifi`)

## Out of scope (for now)

- Authentik OIDC plugin
- Hardware transcoding (VA-API / NVIDIA)
- Separate Gateway hostnames for Jellyfin/ABS compatibility ports
- Meilisearch / remote transcode nodes
