# podcraft

k3s workload control plane for minilab (Classic sidebar SPA) + Vaultwarden restore API/UI.

- Lab image (SoT): `git.stadthagen.dev/dev/podcraft:<semver>` (+ Dist mirror `registry.stadthagen.dev/dev/podcraft`)
- Forgejo repo: https://git.stadthagen.dev/dev/podcraft (`.forgejo/workflows/image.yml`, `sbom.yml`)
- SemVer: file [`VERSION`](VERSION) (current **0.5.10**)
- SBOM: BuildKit OCI attest on push; downloadable CycloneDX/SPDX via Actions workflow **`sbom`** (`workflow_dispatch` / tags `v*`)
- Runtime host: `https://podcraft.stadthagen.dev`
- OpenAPI: `/openapi.json`, Swagger `/api/docs` (SPA help remains `/docs`)
- API (SMS): [`docs/api.md`](docs/api.md)
- Auth: native Authentik OIDC (Termix-style) — **not** Gateway ExternalAuth; see `EXTERNALAUTH.md`
- Bookstack (Infra_LAB): Authentik Kap. 15 + 19 (SMS Bridge), K3s 25–29 + 33 (SMS); Integrations `docs/integrations/authentik/podcraft.md` / `unifi-sms.md`
- UI mockups: Infra_LAB `docs/mockups/podcraft/`

App sources + Dockerfile: Forgejo `dev/podcraft`. Auto-sync runs **on Forgejo** (LAN): workflow `sync-from-minilab` (hourly + manual) — GitHub-hosted Actions cannot reach `git.stadthagen.dev` (DNS → `192.168.0.215`). LAN fallback: [`scripts/forgejo-sync-image-repos.sh`](../../../scripts/forgejo-sync-image-repos.sh). K8s manifests stay here.

## Features

- Scale registered Deployments via OpenAPI / Dashboard
- Day/Night scheduler (default 06:30–23:45 `Europe/Berlin`)
- Sidebar SPA: Dashboard, Schedule, Vaultwarden Restore, Settings, Logs, **Podinfo**, **SMS**, **Dokumentation** (group-filtered; docs toggle under Settings → Anzeige)
- SMS (`/sms`, `podcraft_admins` SSO, `PODCRAFT_SMS_ENABLED`): message-in-a-bottle harbor scene — pier beacon = modem status, gauge = daily quota, live preview of the message as phone bubbles (one per 64-byte UTF-8 part), one bottle per part drifts to the phone on send, delivered/failed shown in-scene — plus send form (Bencho Label Input on An/Nachricht) via BFF → `unifi-sms` (`sms.stadthagen.dev` remains for logs/webhooks)
- Podinfo lab page (`/podinfo`, `podcraft_admins`): status tiles, runtime/endpoints, readiness/fault **liquid toggles**, parsed Metrics sample, delay/status probes, **echo call graph** + **traffic map**
- In-app docs (`/docs`): nautical chart hero (lighthouse = Dashboard, boat = Restore, buoy = Podinfo, pier = SMS; stations scroll to their card), harbor board with version + "new in this version", scroll-spy TOC, numbered how-to steps — `podcraft_admins` or `vaultwarden_admins`
- Logs: search + level filter (INFO/WARN/DEBUG/ERROR), pause/clear
- Settings: Profil / HA / Anzeige / Session tabs — Anzeige prefs use **liquid switches** (Bencho liq-toggle)
- UI unit tests: `npm test` (`node --test` on `tests/ui-*.test.js`)
- Echo API tests: `pip install -r requirements-dev.txt && pytest tests/test_echo.py`
- Restore: archive text filter, review strip, backup size as KB/MB
- Auth: native OIDC (`/auth/start` → callback → session cookie); HTTP Basic for HA workloads only (`PODCRAFT_AUTH_MODE=both`)
- Groups: `podcraft_admins` (full); `vaultwarden_admins` (restore + settings)
- Restore: `GET/POST /api/v1/restore/*` — Jobs remain in NS `vaultwarden`
- HA credentials: Settings → rotate (Secret `podcraft-ha-basic`)
- Self-hosted Inter fonts; no Google Fonts CDN
- Runs as UID/GID `10001`

### Observability / lab HTTP

| Path | Auth | Notes |
|------|------|-------|
| `GET /healthz` | public | Liveness |
| `GET /readyz` | public | Readiness (503 when drained) |
| `POST /readyz/enable\|disable` | admin | Drain toggle (also `/api/v1/lab/readyz/*`) |
| `GET /version` | public | SemVer + commit + build date |
| `GET /metrics` | public | Prometheus text |
| `POST /fault_injection/*` | admin | App routes → 500; probes/metrics/lab stay up |
| `GET /delay/{seconds}` | admin | 0–30s |
| `GET /status/{code}` | admin | Echo status code |
| `POST /echo` · `POST /api/echo` | public | Leaf `202` body echo, or `200` call graph when `PODCRAFT_BACKEND_URLS` is set |

### Echo call graph

podinfo-compatible HTTP fan-out. Configure full `/echo` URLs (comma-separated):

```bash
export PODCRAFT_BACKEND_URLS='http://echo-mid:8080/echo,http://echo-leaf:8080/echo'
curl -sS -d hello http://127.0.0.1:8080/echo | jq .
```

- No backends → `202` + raw body, `X-Hostname` set
- With backends → `200` + `{ hostname, body, backends: [...] }` (failed hops stay in the graph; root stays 200)
- `X-Echo-Depth` propagated; depth ≥ 10 stops fan-out (`max echo depth of 10 exceeded`)
- Opt-in multi-hop demo (same image): [`kustomize/echo-demo`](kustomize/echo-demo) — `kubectl apply -k …` (not in ApplicationSet)
- UI: Podinfo → **Traffic map** opens a live harbor scene: browser = lighthouse, pods = Podcraft sailboats, leaf endpoints = buoys floating on two water rows; lanes between them animate the flow and are coloured by latency (< 50 ms ok, < 100 ms warn, ≥ 100 ms / error bad). Hover, tap or focus a hop for a tooltip with URL, status, duration, network share and a sparkline of the last 24 pings. Polls `/echo` every 10s; Ping refreshes. Responses include `Server-Timing: app;dur=…` for network-time display.

## Env

| Variable | Pflicht | Beispiel / Hinweis |
|----------|---------|-------------------|
| `PODCRAFT_OIDC_CLIENT_ID` | ja | `podcraft` |
| `PODCRAFT_OIDC_CLIENT_SECRET` | ja | Secret `podcraft-oauth` / SecretSpec `PODCRAFT_OAUTH_CLIENT_SECRET` |
| `PODCRAFT_OIDC_ISSUER_URL` | ja | `https://idp.stadthagen.dev/application/o/podcraft/` |
| `PODCRAFT_OIDC_AUTHORIZATION_URL` | ja | `https://idp.stadthagen.dev/application/o/authorize/` |
| `PODCRAFT_OIDC_TOKEN_URL` | ja | `https://idp.stadthagen.dev/application/o/token/` |
| `PODCRAFT_OIDC_USERINFO_URL` | nein | `…/application/o/userinfo/` |
| `PODCRAFT_OIDC_END_SESSION_URL` | nein | IdP logout |
| `PODCRAFT_OIDC_REDIRECT_URI` | ja | `https://podcraft.stadthagen.dev/auth/oidc/callback` |
| `PODCRAFT_OIDC_SCOPES` | nein | Default `openid email profile` |
| `PODCRAFT_OIDC_GROUP_CLAIM` | nein | Default `groups` |
| `PODCRAFT_SESSION_SECRET` | ja | Secret `podcraft-session` / SecretSpec `PODCRAFT_SESSION_SECRET` |
| `PODCRAFT_AUTH_MODE` | nein | Lab: `both` (`oidc` \| `basic` \| `both` \| `none` — **never** `none` in cluster) |
| `PODCRAFT_BASIC_*` / `PODCRAFT_HA_BASIC_SECRET` | für HA | Secret `podcraft-ha-basic` |
| `PODCRAFT_WORKLOADS_FILE` | nein | `/config/workloads.json` |
| `PODCRAFT_SCHEDULE_*` | nein | Schedule window |
| `PODCRAFT_DRY_RUN` | nein | Local fake scale/restore |
| `BACKUP_DIR` / `VW_*` | Restore | NFS RO + Job namespace |
| `PODCRAFT_SMS_ENABLED` | nein | Default `true` — `false` blendet `/sms`, Nav und BFF-APIs aus |
| `PODCRAFT_UNIFI_SMS_BASE_URL` | nein | Default `http://unifi-sms.authentik.svc.cluster.local:8080` |
| `PODCRAFT_UNIFI_SMS_API_TOKEN` | für SMS | Secret `podcraft-unifi-sms` / SecretSpec `UNIFI_SMS_API_TOKEN` |
| `PODCRAFT_BACKEND_URLS` | nein | Comma-separated full echo URLs (e.g. `http://echo-mid:8080/echo`) |
| `PODCRAFT_HTTP_CLIENT_TIMEOUT` | nein | Default `120` (seconds; whole backend call) |
| `PODCRAFT_HTTP_CLIENT_DIAL_TIMEOUT` | nein | Default `2` (seconds; connect/DNS) |

## Local dry-run

```bash
cd apps/dev/podcraft
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
mkdir -p /tmp/vw-backup
PODCRAFT_AUTH_MODE=none PODCRAFT_DRY_RUN=true BACKUP_DIR=/tmp/vw-backup \
  uvicorn app.main:app --reload --port 8080
```

## Restore merge notes

Former `vw-restore` / `restore-ui` Deploy is removed. See `../vaultwarden/RESTORE-UI-MERGED.md`.
RBAC: `../vaultwarden/podcraft-restore-rbac.yaml`. PVC: `backups-pvc.yaml`.

## Home Assistant

1. Settings → **HA-Passwort rotieren**
2. Copy into HA `secrets.yaml`
3. Package: [`examples/homeassistant/`](examples/homeassistant/)

## Argo / replicas

Apps `drawio` and `it-tools` use `ignoreDifferences` on `Deployment.spec.replicas`.
