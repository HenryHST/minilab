# ADR-0043: Bifrost LLM-Gateway

- **Status:** Accepted
- **Datum:** 2026-12-19
- **Kontext:** `apps/ki/bifrost/`, Pangolin `bifrost-ext`

## Kontext

Das Lab braucht einen zentralen OpenAI-kompatiblen Einstieg für SDKs und später lokale Modelle (Ollama/vLLM). Cloud-Provider-Keys gehören nicht in die erste Version. Bifrost OSS liefert Dashboard, Virtual Keys und `/v1`. Authentik davor würde SDK-Pfade brechen. Bifrost-OIDC ist Enterprise.

## Entscheidung

- App in `apps/ki/bifrost`, Namespace `bifrost`, ApplicationSet `ki`, Wave 3.
- Offizielles Helm-Chart **2.1.53** / Image `maximhq/bifrost:v2.4.0`, vendored und per `helm template` committed ([ADR-0014](0014-helm-strategie.md)). Kein Chart-Ingress.
- LAN: Cilium Gateway `https://bifrost.stadthagen.dev`. Internet: Pangolin `bifrost-ext`, `sso: false`. Publish erst nach Dashboard-Auth.
- Auth: OSS-Dashboard-Passwort aus Secret `bifrost-auth`. Inference nur mit Virtual Key (`enforce_auth_on_inference`). Setup-Token vor dem ersten Start.
- SQLite auf Longhorn-PVC. Tägliches tar nach NFS ([ADR-0015](0015-backup-restore-cronjobs.md)), 08:00 UTC.
- CORS nur die zwei Bifrost-Hosts. Direct Keys aus. `/metrics` mit Basic Auth, nicht anonym. LAN-HTTPRoute leitet `/metrics` nicht weiter; Prometheus scrapt ClusterIP.
- Prometheus ServiceMonitor plus Grafana-Ordner Bifrost mit MCP-Panels. OTel-Plugin an den vorhandenen Collector; Traces v1 nach `nop`.
- Keine Cloud-Keys, kein Ollama/vLLM, kein Tempo in v1. Nach dem Start einmal ein OpenAI-Provider ohne Keys per API, damit anonyme Inference `401` liefert. Helm-Schema verlangt mindestens einen Key.
- MCP-Client `excalidraw`: HTTP auf `http://excalidraw-mcp.excalidraw-mcp.svc.cluster.local:3001/mcp`, `allowByDefault: true`. Gateway `/mcp` und `/mcp/excalidraw` verlangen weiter einen Virtual Key. Deklaration in Helm/`config.json`, nicht nur im Dashboard.
- MCP-Client `playwright`: HTTP auf `http://playwright-mcp.playwright-mcp.svc.cluster.local:8931/mcp`, `needsSessionStickiness: true`, `allowByDefault: true`. App `playwright-mcp` ohne LAN-HTTPRoute und ohne Pangolin. Gateway `/mcp/playwright` verlangt weiter einen Virtual Key.
- Weitere MCP-Clients `grafana`, `searxng`, `bookstack`, `kubernetes` siehe [ADR-0044](0044-applicationset-ki.md).

## Konsequenzen

- Secrets `bifrost-auth` und `registry-pull` müssen vor dem ersten Sync existieren (Talos `--tags secrets`). k3s-Playbooks bleiben Standby.
- `BIFROST_ENCRYPTION_KEY` ist Restore-kritisch.
- Pangolin spricht ClusterIP; LAN-HTTPRoute-Header gelten nicht automatisch für `-ext`.
- Ohne Provider bleiben LLM-Metriken leer; Health-, HTTP- und MCP-Metriken gelten trotzdem.
- PrometheusRule `bifrost-alerts` liegt in Namespace `monitoring`.
- Ein Dashboard-Delete der File-Clients `excalidraw` und `playwright` ist temporär; der nächste Restart legt sie aus `config.json` wieder an.
- Playwright MCP ist keine Sicherheitsgrenze. Der Browser im Namespace `playwright-mcp` darf Internet und LAN öffnen; Ingress nur von `bifrost` und Gatus (`status`).
