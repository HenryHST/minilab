# Silo Server

Self-hosted media streaming ([Silo-Server/silo-server](https://github.com/Silo-Server/silo-server)) on nXk3.

| | |
|--|--|
| URL | https://silo.stadthagen.dev |
| Abs compat (Beta) | https://silo-abs.stadthagen.dev |
| Namespace | `silo` |
| Image | omnibus `ghcr.io/silo-server/silo-server:build-3277` (bundled PostgreSQL + Redis) |
| Auth | local Owner (Break-Glass) + Authentik OIDC (`silo.auth.oidc`) |
| PSA | no `NET_ADMIN`; `SILO_NET_TCP_CONGESTION=off` |

Argo ApplicationSet `dev` syncs this directory as plain YAML. The chart is rendered into committed [`helm-manifest.yaml`](helm-manifest.yaml) (same pattern as [`kubeconfig-user`](../../ops/kubeconfig-user)).

Upstream env reference: [`.env.example`](https://github.com/Silo-Server/silo-server/blob/main/.env.example). Provisioning: [provision-plugins](https://siloserver.org/docs/provision-plugins).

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
| `/mnt/media` | NFS RO | `192.168.0.25:/Medien` → PVC `silo-media` (Filme: `/mnt/media/Movie`) |
| `/mnt/audiobooks` | NFS RO | `192.168.0.25:/infra01/audiobookshelf/audiobooks` → PVC `silo-audiobooks` (same tree as Abs) |
| `/mnt/podcast` | NFS RO | `192.168.0.25:/infra01/audiobookshelf/podcasts` → PVC `silo-podcasts` (same tree as Abs) |
| `/tmp/silo-transcode` | emptyDir (20Gi limit) | scratch; not persisted |
| `/tmp/silo-download-artifacts` | emptyDir (5Gi limit) | ephemeral |

**Medien NFS ACL:** the UniFi export currently allows `.41–.43`, `.45–.46`, `.48–.49` but not `.44`/`talos-w01` or `.47`/`talos-w04`. On those nodes `/Medien` mounts empty. Lab values pin Silo off those hostnames until the NAS client list includes all workers. Do **not** add a second PV for `/Medien/Movie` (nested export path fails / RO `subPath` breaks).

## Secrets (Infra_LAB)

Before first Argo sync (and after enabling SMTP/OIDC):

```sh
openssl rand -base64 48   # SILO_SECRET_KEY — back up separately from DB dumps
secretspec set SILO_SECRET_KEY --profile cluster --provider cluster_age
openssl rand -base64 32   # same value → SecretSpec + terraform/authentik/dev.secrets.tfvars
secretspec set SILO_OAUTH_CLIENT_SECRET --profile cluster --provider cluster_age
# AUTHENTIK_EMAIL_PASSWORD already set → silo-smtp
# from ansible/playbooks/talos (or k3s_cluster):
ansible-playbook site.yaml --tags secrets
```

| Secret | Key | Source |
|--------|-----|--------|
| `silo-app` | `SECRET_KEY` | `SILO_SECRET_KEY` |
| `silo-smtp` | `password` | `AUTHENTIK_EMAIL_PASSWORD` |
| `silo-oidc` | `oidc_client_secret` | `SILO_OAUTH_CLIENT_SECRET` (= `silo_oauth_client_secret` in Authentik tfvars) |

**Losing `SECRET_KEY` makes the database unrecoverable.**

## Provisioned plugins (Lab)

`provisioning.enabled: true` mounts ConfigMap `silo-deployment` as `SILO_CONFIG_FILE`:

| Plugin | Notes |
|--------|--------|
| `silo.audiobook-metadata` | Sources: Audnexus, **Apple Books** (`itunes`), AudiobookCovers |
| `silo.auth.oidc` | Authentik issuer `…/application/o/silo/`; groups `silo_users` / `silo_admins` |

In `SILO_CONFIG_FILE`, `auth_binding` must be a **sibling of `config`** (not nested under it); otherwise `/api/v2/auth/providers` stays `local` only.

### OIDC setup order

1. Pin `silo_oauth_client_secret` + SecretSpec `SILO_OAUTH_CLIENT_SECRET` → `--tags secrets`.
2. Authentik tofu apply (`silo_install_provider = true`) — Redirect `https://silo.stadthagen.dev/api/v2/auth/oauth/callback`.
3. Argo sync Silo (needs Secret `silo-oidc` present or pod stays CreateContainerConfigError).
4. Create **local Owner** in Silo UI first, then use Authentik sign-in.
5. After declaration changes: `kubectl -n silo rollout restart deploy/silo`.

### Audiobook / Podcast / Filme libraries

1. After sync, Admin → Libraries → Add → **Audiobooks**, path `/mnt/audiobooks`.
2. Add → **Podcasts**, path `/mnt/podcast`.
3. Add → **Filme** (or supported media type), path `/mnt/media/Movie` (already under the `/Medien` mount; nested NFS `/Medien/Movie` is not a valid separate export).
4. Add **Audiobook Metadata** to the audiobook library provider list; scan.
5. Abs keeps writing the same NFS trees; Silo mounts RO (no Abs DB import).

## Lab features

- **Metrics**: `SILO_METRICS_LISTEN=0.0.0.0:9091` + ServiceMonitor (`release: kube-prometheus-stack`).
- **SMTP**: `mail.henrystadthagen.de:465` / `tls` / `auto@henrystadthagen.de` via `silo-smtp`.
- **Abs compat (Beta)**: `silo-abs.stadthagen.dev` → `:13378` (Abs *clients* → Silo; not a replacement for [`audiobookshelf.stadthagen.dev`](../audiobookshelf)). Set Admin → Integrations → Compatibility address to `https://silo-abs.stadthagen.dev`.

## Gateway / DNS

| Listener | Hostname | TLS secret | Backend |
|----------|----------|------------|---------|
| `https-silo` | `silo.stadthagen.dev` | `silo-tls` | `:8080` |
| `https-silo-abs` | `silo-abs.stadthagen.dev` | `silo-abs-tls` | `:13378` |

Listeners: [`apps/infra/gateway/gateway.yaml`](../../infra/gateway/gateway.yaml). UniFi DNS: Infra_LAB `terraform/unifi`.

## Smoke checklist (after Argo sync)

1. Pod `silo` Ready; `GET /api/v1/ready` → 200
2. HTTPS https://silo.stadthagen.dev reachable
3. Secrets `silo-smtp` / `silo-oidc` present; ConfigMap `silo-deployment` mounted
4. PVCs `silo-audiobooks` / `silo-podcasts` Bound; `/mnt/audiobooks`, `/mnt/podcast`, `/mnt/media/Movie` readable in pod
5. Plugins installed (Admin → Integrations → Plugins)
6. Metrics / Abs-compat TLS as before

## Out of scope (for now)

- Hardware transcoding (VA-API / NVIDIA)
- Jellyfin compatibility hostname
- Meilisearch / remote transcode nodes
- Replacing the Audiobookshelf app
