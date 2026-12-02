# ADR-0041: Podcraft BFF für UniFi-SMS (Test-UI) neben unifi-sms Bridge

- **Status:** Accepted
- **Datum:** 2026-12-02
- **Kontext:** `apps/ops/unifi-sms`, `apps/dev/podcraft` (SMS), SecretSpec `UNIFI_SMS_*`, Authentik OTP/Notify

## Kontext

Authentik braucht SMS über das UniFi-U5G-Modem (MFA-OTP + Event-Notify). Operatoren brauchen eine Test-Oberfläche. Modem-SSH, Webhooks und Ops-Logs gehören in den Namespace `authentik` und unter `sms.stadthagen.dev`. Podcraft ist die bestehende Homelab-Kontroll-UI mit Authentik-SSO und `podcraft_admins`.

## Entscheidung

1. **unifi-sms** bleibt die Bridge: SSH/`ubus send-sms`, Webhooks `/v1/otp` + `/v1/notify`, eigene UI/Logs, Machine-API `/api/v1/send` + `/api/v1/status`.
2. **Podcraft** bietet einen BFF `/api/v1/sms/*` und die SPA-Route `/sms` (Hero-A-UI), gated durch `PODCRAFT_SMS_ENABLED` und Authentik-Gruppe `podcraft_admins` (kein Basic-HA).
3. Podcraft ruft die Bridge mit Bearer `PODCRAFT_UNIFI_SMS_API_TOKEN` (= SecretSpec `UNIFI_SMS_API_TOKEN` / K8s `API_TOKEN`) auf; Egress nur zu `unifi-sms:8080` (NetworkPolicy/CNP).
4. Host-Key des Modems wird gepinnt (`UNIFI_SMS_HOST_KEY`); SSH ist lazy beim ersten Send.
5. Dokumentation: In-App `/docs#docs-sms`, API-MDs neben den Apps, OpenAPI unter `/api/docs`, Prometheus `/metrics` + Grafana-Folder SMS, BookStack k3s/33 + authentik/19.

## Konsequenzen

- Zwei UIs: Podcraft = Test-Send für Admins; `sms.stadthagen.dev` = Ops/Logs/Webhooks.
- SecretSpec spiegelt den API-Token nach `podcraft/podcraft-unifi-sms`; Drift (Token/Host-Key) erfordert Restart der Bridge.
- Observability bewusst leichtgewichtig (HTTP RED, keine Business-Counters im Prometheus); Limits der Pods unverändert.
- Follow-ups: Image-Pins nach UI/Metrics-Releases; BookStack-Import.
