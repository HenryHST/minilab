# unifi-sms

UniFi U5G SMS bridge for Authentik (MFA OTP + `login_failed` notify) with a Podcraft-parity admin UI.

- Public UI: `https://sms.stadthagen.dev`
- Cluster webhooks: `http://unifi-sms.authentik.svc.cluster.local:8080/v1/{otp,notify}`
- Image: `git.stadthagen.dev/ops/unifi-sms:<semver>` (mirror `registry.stadthagen.dev/ops/unifi-sms`)
- API reference: [`docs/api.md`](docs/api.md) · OpenAPI `/api/docs` · Metrics `/metrics`

## Features

- Send-only SSH → `ubus call uiwwand call send-sms` (64-byte parts, word boundaries, quoted payload)
- Bearer machine API + optional UI (`UNIFI_SMS_UI_ENABLED`)
- Auth: OIDC / Basic / both (Podcraft pattern); UI login is OIDC-only
- **UI (Podcraft design parity):** login-shell + Authentik `btn-oidc`, Hero-A modem strip, nested radii, de/en i18n, Dashboard + Logs; send form **An** / **Nachricht** use Bencho Label Input (floating labels)
- UI unit tests: `npm test` (`node --test` on `tests/ui-lbi.test.js`)
- Rate limit + daily cap + `+49` prefix allowlist
- Prometheus HTTP RED + ServiceMonitor; Grafana folder **SMS**

## Secrets

Infra_LAB Ansible SecretSpec → Secret `unifi-sms` in namespace `authentik`:

| SecretSpec | K8s key |
|------------|---------|
| `UNIFI_SMS_HOST` | `U5G_HOST` |
| `UNIFI_SMS_SSH_USER` | `U5G_USER` |
| `UNIFI_SMS_SSH_PRIVATE_KEY` | `U5G_SSH_PRIVATE_KEY` |
| `UNIFI_SMS_HOST_KEY` | `U5G_HOST_KEY` |
| `UNIFI_SMS_WEBHOOK_TOKEN` | `WEBHOOK_TOKEN` |
| `UNIFI_SMS_OAUTH_CLIENT_SECRET` | `UNIFI_SMS_OIDC_CLIENT_SECRET` |
| `UNIFI_SMS_SESSION_SECRET` | `UNIFI_SMS_SESSION_SECRET` |

Also: `registry-pull` in `authentik`. Pin TF `sms_webhook_token` / `unifi_sms_oauth_client_secret` to the same values.

Manual: enable UniFi Device SSH, add the public key, set modem IP + pinned host key.

### SSH / Secret pitfalls

| Symptom | Cause | Fix |
|---------|--------|-----|
| `Missing PEM footer` | `U5G_SSH_PRIVATE_KEY` flattened to one line in the Secret/env | App calls `normalize_pem_key()`; prefer storing real newlines in SecretSpec |
| `Host key is not trusted` | `U5G_HOST_KEY` pin ≠ key the modem presents (e.g. ed25519 pin vs live `ssh-rsa`) | Re-pin with the live key: `ssh-keyscan -t rsa <U5G_HOST>` → SecretSpec `UNIFI_SMS_HOST_KEY` |
| Authentik `Client ID Error` | OIDC app `unifi-sms` missing in IdP | Apply Terraform `module.unifi_sms_oauth` (`Infra_LAB/terraform/authentik`) |
| Podcraft SMS 401 / empty `API_TOKEN` | Secret updated but pod not restarted | `kubectl -n authentik rollout restart deploy/unifi-sms` |

## Local dry-run

```bash
cd apps/ops/unifi-sms
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export UNIFI_SMS_UI_ENABLED=true UNIFI_SMS_AUTH_MODE=none UNIFI_SMS_DRY_RUN=true
export UNIFI_SMS_SESSION_SECRET=dev WEBHOOK_TOKEN=dev
uvicorn app.main:app --reload --port 8080
```

## Docker Compose

Same image as the cluster, bound to `127.0.0.1:8080`. No secrets in `compose.yaml`. `.env` is gitignored.

```bash
cd apps/ops/unifi-sms
cp .env.example .env
docker compose up --build
```

UI: `http://127.0.0.1:8080`. The example env is dry-run, so Send does not open SSH. For a real modem set `UNIFI_SMS_DRY_RUN=false` and fill `U5G_HOST`, `U5G_USER`, `U5G_SSH_PRIVATE_KEY`, and `U5G_HOST_KEY` in `.env`.

## API (Podcraft Phase 2)

```http
POST /api/v1/send
Authorization: Bearer <token>
{"to":"+491701234567","message":"hello"}
```

→ `{"ok":true,"parts":1}`

```http
GET /api/v1/status
Authorization: Bearer <token>
```

Machine Bearer (`WEBHOOK_TOKEN` or `API_TOKEN`) is accepted for both send and status (Podcraft BFF). OIDC readers still work for status when UI is enabled.

OTP/notify webhooks are **not** exposed on the public HTTPRoute.

## Argo

ApplicationSet `ops` → path `apps/ops/unifi-sms`, namespace `authentik`, sync wave `3`.
Gateway listener `https-sms` + Certificate `sms-tls`.

## Image CI

Forgejo workflow `sync-from-minilab` (hourly + manual) pulls this tree from GitHub into `ops/unifi-sms` (LAN runner). GitHub-hosted Actions cannot reach `git.stadthagen.dev`. LAN fallback: `./scripts/forgejo-sync-image-repos.sh unifi-sms`. After image build, pin digest in `deployment.yaml`.
