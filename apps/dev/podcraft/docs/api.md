# Podcraft API — SMS (BFF)

Deutsche Referenz für den SMS-Pfad des Podcraft-BFF. Upstream: [unifi-sms API](../../ops/unifi-sms/docs/api.md).  
OpenAPI/Swagger: `https://podcraft.stadthagen.dev/openapi.json` · UI `https://podcraft.stadthagen.dev/api/docs` (SPA-Hilfe bleibt `/docs`).

## Endpunkte und HTTP-Methoden

| Methode | Pfad | Zweck |
|---------|------|--------|
| `GET` | `/api/v1/sms/status` | Modem-/Bridge-Status (Proxy → unifi-sms) |
| `POST` | `/api/v1/sms/send` | Test-SMS senden |
| `GET` | `/api/v1/me` | Session inkl. `permissions.sms` (UI-Gating) |
| `GET` | `/metrics` | Prometheus (HTTP RED) |
| `GET` | `/openapi.json` | OpenAPI 3 Schema |
| `GET` | `/api/docs` | Swagger UI |

## Authentifizierung und Berechtigungen

| Bedingung | Ergebnis |
|-----------|----------|
| Authentik-OIDC-Session + Gruppe `podcraft_admins` | erlaubt |
| `PODCRAFT_SMS_ENABLED=false` | **404** `SMS is disabled` |
| nicht angemeldet | **401** |
| HTTP Basic (HA) | **403** — SMS nur SSO |
| OIDC ohne `podcraft_admins` | **403** |

Upstream zum Bridge-Service: Podcraft setzt `Authorization: Bearer $PODCRAFT_UNIFI_SMS_API_TOKEN` (Secret `podcraft-unifi-sms` / SecretSpec `UNIFI_SMS_API_TOKEN`).

## Parameter und Datenmodelle

### `POST /api/v1/sms/send` — `SendIn`

| Feld | Typ | Constraints |
|------|-----|-------------|
| `to` | string | Länge 8–20 (E.164, z. B. `+49170…`) |
| `message` | string | Länge 1–480 |

### Antwort — `SendOut`

```json
{ "ok": true, "parts": 1 }
```

### `GET /api/v1/sms/status` — `StatusOut`

| Feld | Typ | Hinweis |
|------|-----|---------|
| `configured` | bool | Modem auf der Bridge konfiguriert |
| `connected` | bool | aktive SSH-Session (lazy) |
| `dry_run` | bool | |
| `host` | string | U5G-Host |
| `last_error` | string\|null | |
| `sent_today` / `daily_cap` / `rate_per_minute` | int | von Bridge |
| `allow_prefixes` | string | z. B. `+49` |
| `ui_enabled` | bool | Bridge-UI |
| `bridge_configured` | bool | **Podcraft-only:** Base-URL + Token gesetzt |
| `operator` | string | Netz (SPN), leer wenn die Bridge noch nichts gelesen hat |
| `model` | string | Board-Name |
| `firmware` | string | `/etc/version` |

Ohne Bridge-Env: **200** mit `configured: false`, `bridge_configured: false` (kein Upstream-Call).

### UI-Mapping (Flaschenpost-Szene, SPA `/sms`)

| Status-Feld | Darstellung |
|-------------|-------------|
| `bridge_configured` / `last_error` / `dry_run` | Leuchtfeuer am Steg: grau (nicht konfiguriert), rot blinkend (`last_error`), gelb (`dry_run`), sonst grün |
| `sent_today` / `daily_cap` | Pegelstab am Steg (Ton ok &lt; 70 %, warn &lt; 90 %, bad ≥ 90 %) und Chip „Heute gesendet“ |
| `host` / `rate_per_minute` / `allow_prefixes` | Chips und Prefix-Hinweis unter der Szene |
| `operator` / `model` / `firmware` | Zweite Chip-Zeile: Netz, Modell, Firmware. Leere Werte erzeugen keinen Chip. Slot, ICCID und PIN kommen nicht an. |
| `SendOut.parts` | Anzahl Flaschen in der Drift-Animation und „Zugestellt · n×“ |

Die SPA pollt `GET /status` alle 15 s und aktualisiert Beacon/Pegel/Chips in-place (ohne Neuaufbau der Szene).

## Beispiele

```bash
# Status (Cookie-Session aus Browser / curl -b)
curl -sS -b 'podcraft_session=…' \
  https://podcraft.stadthagen.dev/api/v1/sms/status | jq .

# Senden
curl -sS -b 'podcraft_session=…' -H 'Content-Type: application/json' \
  -d '{"to":"+491701234567","message":"test"}' \
  https://podcraft.stadthagen.dev/api/v1/sms/send | jq .
```

Beispiel-Status:

```json
{
  "configured": true,
  "connected": false,
  "dry_run": false,
  "host": "192.168.0.92",
  "last_error": null,
  "sent_today": 0,
  "daily_cap": 50,
  "rate_per_minute": 10,
  "allow_prefixes": "+49",
  "ui_enabled": true,
  "bridge_configured": true,
  "operator": "O2",
  "model": "U5G-EU",
  "firmware": "U5G-Antenna.1.5.7"
}
```

## Fehlercodes und Grenzen

| Status | Wann |
|--------|------|
| 400 | Upstream-Validierung (E.164 / Prefix) |
| 401 / 403 / 404 | Auth / Feature-Flag |
| 429 | Rate- oder Tageslimit (Bridge, nach **Teilen**) |
| 502 | Bridge unerreichbar / Modemfehler |
| 503 | Bridge nicht konfiguriert (nur Send) |

Grenzen (enforced auf unifi-sms): Prefixe `UNIFI_SMS_ALLOW_PREFIXES` (Default `+49`), 64-UTF-8-Byte-Teile, Default 10 Teile/min und 50/Tag.

## Versionierung

- URL-Prefix **`/api/v1`** stabil; kein v2 geplant.
- SemVer Image/`APP_VERSION` (Datei `VERSION`); OpenAPI `info.version` folgt dem Image.
- Breaking Changes nur mit neuem Major oder explizitem ADR.

## Observability

- Metrics: `GET /metrics` — `podcraft_http_requests_total`, `podcraft_http_request_duration_seconds`.
- ServiceMonitor: `podcraft/podcraft`.
- Grafana: Folder **SMS**, Dashboard *SMS overview*.
