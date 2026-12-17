# unifi-sms API

Deutsche Referenz für Machine-, UI- und Webhook-Endpunkte. Podcraft-BFF: [podcraft/docs/api.md](../../dev/podcraft/docs/api.md).  
OpenAPI: `https://sms.stadthagen.dev/openapi.json` · Swagger `https://sms.stadthagen.dev/api/docs`.

## Endpunkte und HTTP-Methoden

| Methode | Pfad | Zweck |
|---------|------|--------|
| `POST` | `/api/v1/send` | Machine-Send (Podcraft / Automatisierung) |
| `GET` | `/api/v1/status` | Status (Machine oder UI-Reader) |
| `POST` | `/api/v1/ui/send` | UI-Send (`unifi_sms_admins`) |
| `GET` | `/api/v1/me` | Session + Permissions |
| `GET` | `/api/v1/logs` | Log-Ring (`limit` 1–500) |
| `DELETE` | `/api/v1/logs` | Logs leeren (Admin) |
| `GET` | `/api/v1/logs/stream` | SSE |
| `POST` | `/v1/otp` | Authentik MFA OTP (ClusterIP) |
| `POST` | `/v1/notify` | Event-Notify (ClusterIP) |
| `GET` | `/healthz` / `/readyz` | Probes |
| `GET` | `/metrics` | Prometheus |
| `GET` | `/openapi.json` / `/api/docs` | Schema / Swagger |

Webhooks **nicht** auf der öffentlichen HTTPRoute exposen.

## Authentifizierung und Berechtigungen

| Mechanismus | Verwendung |
|-------------|------------|
| Bearer `API_TOKEN` oder `WEBHOOK_TOKEN` | `/api/v1/send`, Status (Machine), `/v1/otp`, `/v1/notify` |
| OIDC-Session | UI; Gruppen `unifi_sms_admins` (send/clear), `unifi_sms_users` (read) |
| HTTP Basic | Break-Glass wenn `UNIFI_SMS_AUTH_MODE` basic/both |
| `UNIFI_SMS_UI_ENABLED=false` | UI-APIs **404** |

`GET /api/v1/status` akzeptiert Bearer **oder** UI-Reader (`require_reader_or_machine`).

## Parameter und Datenmodelle

### Send (`/api/v1/send`, `/api/v1/ui/send`)

| Feld | Constraints |
|------|-------------|
| `to` | 8–20 Zeichen, E.164 + Allowlist-Prefix |
| `message` | 1–480 Zeichen → Split in ≤64 UTF-8-Byte-Teile an Wortgrenzen |

Antwort: `{ "ok": true, "parts": N }`.

### Status

`configured`, `connected`, `dry_run`, `host`, `last_error`, `sent_today`, `daily_cap`, `rate_per_minute`, `allow_prefixes`, `ui_enabled` (kein `bridge_configured`). Zusätzlich `firmware`, `model`, `operator` (SPN), `sim_slot` und `iccid` (leer im Dry-Run). `sim` bleibt leer. PIN und PUK werden nicht ausgeliefert. `last_error` enthält bei einem ubus-`error` die letzte `uiwwand`-Zeile aus `logread`.

### OTP `POST /v1/otp`

`To` (min 8), `Body` und/oder `Message`; optional `From`. Text: `Message` oder `Body` (bei >64 Byte UTF-8 `Message` und gesetztem `Body` → `Body`).

### Notify `POST /v1/notify`

`to` (min 8), `message` (1–480).

## Beispiele

```bash
TOKEN=…  # API_TOKEN oder WEBHOOK_TOKEN
BASE=http://unifi-sms.authentik.svc.cluster.local:8080

curl -sS -H "Authorization: Bearer $TOKEN" "$BASE/api/v1/status" | jq .

curl -sS -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"to":"+491701234567","message":"hello"}' \
  "$BASE/api/v1/send" | jq .

curl -sS -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"To":"+491701234567","Message":"Authentik: 123456"}' \
  "$BASE/v1/otp" | jq .
```

## Fehlercodes und Grenzen

| Status | Ursache |
|--------|---------|
| 400 | E.164 / Prefix / fehlende OTP-Message |
| 401 | fehlender/ungültiger Bearer oder Session |
| 403 | Gruppe fehlt |
| 404 | UI disabled |
| 429 | Rate (`UNIFI_SMS_RATE_PER_MINUTE`, Default 10 Teile/min) oder Daily Cap (Default 50) |
| 502 | Modem/SSH/ubus (Detail gekürzt) |

Env: `UNIFI_SMS_ALLOW_PREFIXES` (Default `+49`), `UNIFI_SMS_DRY_RUN`.

## Versionierung

- Pfade `/api/v1` und `/v1` stabil.
- SemVer Image/`APP_VERSION` (`VERSION`-Datei).
- OpenAPI `info.version` = App-Version.

## Observability

- Metrics: `unifi_sms_http_requests_total`, `unifi_sms_http_request_duration_seconds`.
- ServiceMonitor: `authentik/unifi-sms`.
- Grafana: Folder **SMS**, Dashboard *SMS overview*.
