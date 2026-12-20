---
title: Auth und Setup-Token
book_version: "1.0.1"
---

# Auth und Setup-Token

Zwei Tokens nicht vermischen: `BIFROST_SETUP_TOKEN` bootstrapped den ersten Bifrost-Admin. `PANGOLIN_API_KEY` published nur die öffentliche Resource.

## Vor dem Start

Secret `bifrost-auth` muss existieren, bevor Argo synct. Keys: `encryption-key`, `setup-token`, `admin-username`, `admin-password`. Helm setzt `authConfig.isEnabled` und liest Admin aus dem Secret. Der Setup-Token liegt als `env.BIFROST_SETUP_TOKEN` in `config.json` und als Env im Pod.

## Admin prüfen (nur LAN oder ClusterIP)

```bash
curl -sk https://bifrost.stadthagen.dev/api/session/is-auth-enabled
```

Soll: Auth an, `setup_required` falsch. Dashboard verlangt Login.

Falls Setup noch offen ist: `PUT /api/config` mit Header `X-Bifrost-Setup-Token` und dem Token aus dem Secret. Nicht über `bifrost-ext`.

## Pangolin danach

`resources.json` Eintrag `bifrost` erst auf `"enabled": true` setzen, wenn Auth steht. Sonst erreicht das Internet Dashboard und `/api/*` ohne Pangolin-Login.

Clients nutzen einen Virtual Key `sk-bf-*`, nicht den Admin-Account. Ohne Key antwortet `/v1` mit `401 virtual_key_required`. Dafür nach dem ersten Start einmal `POST /api/providers` mit `{"provider":"openai"}` ohne Keys: ohne Provider liefert Bifrost v2.4.0 zuerst `400 provider not found`. Helm kann keinen Provider ohne Key rendern.
